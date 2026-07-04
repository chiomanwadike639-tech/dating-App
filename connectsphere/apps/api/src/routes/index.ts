// ============================================================================
// ConnectSphere - Route Aggregator
// ============================================================================

import { Router } from 'express';
import authRoutes from './authRoutes';
import oauthRoutes from './oauthRoutes';
import userRoutes from './userRoutes';
import swipeRoutes from './swipeRoutes';
import matchRoutes from './matchRoutes';
import datingProfileRoutes from './datingProfileRoutes';
import conversationRoutes from './conversationRoutes';
import messageRoutes from './messageRoutes';
import callRoutes from './callRoutes';
import familyRoutes from './familyRoutes';
import creatorRoutes from './creatorRoutes';
import referralRoutes from './referralRoutes';
import notificationRoutes from './notificationRoutes';
import adminRoutes from './adminRoutes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'ConnectSphere API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Auth routes
router.use('/auth', authRoutes);
router.use('/auth/oauth', oauthRoutes);

// User routes
router.use('/users', userRoutes);

// Dating routes
router.use('/dating-profiles', datingProfileRoutes);
router.use('/swipes', swipeRoutes);
router.use('/matches', matchRoutes);

// Messaging routes
router.use('/conversations', conversationRoutes);
router.use('/messages', messageRoutes);

// Call routes
router.use('/calls', callRoutes);

// Family routes
router.use('/families', familyRoutes);

// Creator routes
router.use('/creators', creatorRoutes);

// Referral routes
router.use('/referrals', referralRoutes);

// Notification routes
router.use('/notifications', notificationRoutes);

// Admin routes
router.use('/admin', adminRoutes);

export default router;