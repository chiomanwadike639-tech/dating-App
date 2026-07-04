// ============================================================================
// ConnectSphere - Match Routes
// ============================================================================

import { Router } from 'express';
import { matchController } from '../controllers/matchController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, matchController.getMatches);
router.delete('/:id', authenticate, matchController.unmatch);

export default router;