// ============================================================================
// ConnectSphere - Referral Routes
// ============================================================================

import { Router } from 'express';
import { referralController } from '../controllers/referralController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/stats', authenticate, referralController.getStats);
router.post('/apply', authenticate, referralController.apply);

export default router;