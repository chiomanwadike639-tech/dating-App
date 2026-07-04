// ============================================================================
// ConnectSphere - Call Routes
// ============================================================================

import { Router } from 'express';
import { callController } from '../controllers/callController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, callController.initiate);
router.post('/:id/end', authenticate, callController.end);

export default router;