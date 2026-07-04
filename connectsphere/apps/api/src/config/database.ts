// ============================================================================
// ConnectSphere - Database Configuration (Prisma + Redis)
// ============================================================================

import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

// --- Prisma Client ---
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// --- Redis Client ---
let redis: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: false,
    });

    redis.on('connect', () => {
      console.log('[Redis] Connected successfully');
    });

    redis.on('error', (err: Error) => {
      console.error('[Redis] Connection error:', err.message);
    });
  }
  return redis;
}

// --- Graceful Shutdown ---
export async function disconnectDatabases(): Promise<void> {
  await prisma.$disconnect();
  if (redis) {
    redis.disconnect();
    redis = null;
  }
  console.log('[Database] Connections closed');
}