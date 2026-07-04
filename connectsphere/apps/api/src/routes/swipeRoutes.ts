// ============================================================================
// ConnectSphere - Swipe Routes
// ============================================================================

import { Router } from 'express';
import { swipeController } from '../controllers/swipeController';
import { authenticate } from '../middleware/auth';
import { swipeRateLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/candidates', authenticate, swipeController.getCandidates);
router.post('/swipe', authenticate, swipeRateLimiter, swipeController.swipe);
router.get('/daily-limit', authenticate, swipeController.getDailyLimit);

export default router;