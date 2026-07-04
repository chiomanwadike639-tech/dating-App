// ============================================================================
// ConnectSphere - Message Routes
// ============================================================================

import { Router } from 'express';
import { messageController } from '../controllers/messageController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, messageController.send);
router.post('/read', authenticate, messageController.markAsRead);
router.get('/:conversationId', authenticate, messageController.getMessages);
router.delete('/:id', authenticate, messageController.delete);

export default router;