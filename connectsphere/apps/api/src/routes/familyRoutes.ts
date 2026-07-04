// ============================================================================
// ConnectSphere - Family Routes
// ============================================================================

import { Router } from 'express';
import { familyController } from '../controllers/familyController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, familyController.create);
router.get('/', authenticate, familyController.list);
router.get('/:id', authenticate, familyController.getById);
router.post('/:id/invite', authenticate, familyController.inviteMember);
router.delete('/:id/members/:memberId', authenticate, familyController.removeMember);
router.post('/:id/events', authenticate, familyController.createEvent);
router.post('/:id/posts', authenticate, familyController.createPost);
router.post('/:id/tree', authenticate, familyController.addTreeNode);

export default router;