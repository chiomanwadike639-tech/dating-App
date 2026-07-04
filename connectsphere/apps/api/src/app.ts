// ============================================================================
// ConnectSphere - Express Application Entry Point
// ============================================================================

import dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import http from 'http';
import path from 'path';
import { Server as SocketServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'ioredis';

import { globalRateLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { xssProtection } from './middleware/xssProtection';
import { disconnectDatabases } from './config/database';
import passport from './config/passport';
import routes from './routes';

const app = express();
const server = http.createServer(app);

// ============================================================================
// Middleware Stack
// ============================================================================

// Security headers
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  crossOriginEmbedderPolicy: false,
}));

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// XSS Protection
app.use(xssProtection);

// Passport initialization
app.use(passport.initialize());

// Global rate limiting
if (process.env.NODE_ENV === 'production') {
  app.use(globalRateLimiter);
}

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// ============================================================================
// API Routes
// ============================================================================

app.use('/api', routes);

// ============================================================================
// Error Handling
// ============================================================================

app.use(notFoundHandler);
app.use(errorHandler);

// ============================================================================
// Socket.io Setup
// ============================================================================

const io = new SocketServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  pingInterval: 25000,
  pingTimeout: 20000,
});

// Redis adapter for horizontal scaling (if Redis is available)
(async () => {
  try {
    const pubClient = createClient(process.env.REDIS_URL || 'redis://localhost:6379');
    const subClient = pubClient.duplicate();
    io.adapter(createAdapter(pubClient, subClient));
    console.log('[Socket.io] Redis adapter connected');
  } catch {
    console.log('[Socket.io] Running without Redis adapter (single instance mode)');
  }
})();

// Socket middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication required'));
  }
  try {
    const { verifyAccessToken } = require('./utils/jwt');
    const decoded = verifyAccessToken(token);
    (socket as any).user = decoded;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

// Socket namespaces
const chatNamespace = io.of('/chat');
const presenceNamespace = io.of('/presence');
const callsNamespace = io.of('/calls');

// --- Presence Namespace ---
presenceNamespace.on('connection', (socket) => {
  const userId = (socket as any).user.userId;
  socket.join(`user:${userId}`);
  socket.broadcast.emit('user:online', { userId });

  socket.on('typing:start', ({ conversationId }) => {
    socket.to(`conversation:${conversationId}`).emit('typing:update', {
      userId,
      conversationId,
      isTyping: true,
    });
  });

  socket.on('typing:stop', ({ conversationId }) => {
    socket.to(`conversation:${conversationId}`).emit('typing:update', {
      userId,
      conversationId,
      isTyping: false,
    });
  });

  socket.on('disconnect', () => {
    socket.broadcast.emit('user:offline', {
      userId,
      lastSeen: new Date().toISOString(),
    });
  });
});

// --- Chat Namespace ---
chatNamespace.on('connection', (socket) => {
  const userId = (socket as any).user.userId;
  socket.join(`user:${userId}`);

  socket.on('conversation:join', ({ conversationId }) => {
    socket.join(`conversation:${conversationId}`);
  });

  socket.on('conversation:leave', ({ conversationId }) => {
    socket.leave(`conversation:${conversationId}`);
  });

  socket.on('message:send', async (data) => {
    try {
      const { sendMessage } = require('./services/messageService');
      const message = await sendMessage(userId, data);
      chatNamespace.to(`conversation:${data.conversationId}`).emit('message:new', message);
    } catch (error: any) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('message:read', ({ conversationId, messageIds }) => {
    chatNamespace.to(`conversation:${conversationId}`).emit('message:read-receipt', {
      userId,
      messageIds,
      readAt: new Date().toISOString(),
    });
  });
});

// --- Calls Namespace ---
callsNamespace.on('connection', (socket) => {
  const userId = (socket as any).user.userId;
  socket.join(`user:${userId}`);

  socket.on('call:offer', (data) => {
    socket.to(`user:${data.targetUserId}`).emit('call:incoming', {
      callId: data.callId,
      callerId: userId,
      type: data.type,
      sdp: data.sdp,
    });
  });

  socket.on('call:answer', (data) => {
    socket.to(`user:${data.targetUserId}`).emit('call:answered', {
      callId: data.callId,
      sdp: data.sdp,
    });
  });

  socket.on('call:ice-candidate', (data) => {
    socket.to(`user:${data.targetUserId}`).emit('call:ice-candidate', {
      callId: data.callId,
      candidate: data.candidate,
    });
  });

  socket.on('call:end', (data) => {
    socket.to(`user:${data.targetUserId}`).emit('call:ended', {
      callId: data.callId,
    });
  });

  socket.on('call:reject', (data) => {
    socket.to(`user:${data.targetUserId}`).emit('call:rejected', {
      callId: data.callId,
    });
  });
});

// ============================================================================
// Server Start
// ============================================================================

const PORT = parseInt(process.env.PORT || '5000', 10);

server.listen(PORT, () => {
  console.log(`\n======================================`);
  console.log(`  ConnectSphere API Server`);
  console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  Port: ${PORT}`);
  console.log(`  Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`========================================\n`);
});

// ============================================================================
// Graceful Shutdown
// ============================================================================

const shutdown = async (signal: string) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  io.close();
  server.close(async () => {
    await disconnectDatabases();
    console.log('[Server] Closed');
    process.exit(0);
  });
  // Force close after 10s
  setTimeout(() => {
    console.error('[Server] Forced shutdown');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { app, server, io };