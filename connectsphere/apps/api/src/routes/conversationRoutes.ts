// ============================================================================
// ConnectSphere - Conversation Routes
// ============================================================================

import { Router } from 'express';
import { conversationController } from '../controllers/conversationController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, conversationController.create);
router.get('/', authenticate, conversationController.list);

export default router;