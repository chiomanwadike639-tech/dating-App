// ============================================================================
// ConnectSphere - Creator Routes
// ============================================================================

import { Router } from 'express';
import { creatorController } from '../controllers/creatorController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/apply', authenticate, creatorController.apply);
router.post('/content', authenticate, creatorController.uploadContent);
router.get('/feed', creatorController.getFeed);
router.get('/trending', creatorController.getTrending);
router.get('/dashboard', authenticate, creatorController.getDashboard);
router.post('/:id/follow', authenticate, creatorController.toggleFollow);
router.post('/content/:contentId/like', authenticate, creatorController.toggleLike);
router.post('/content/:contentId/comment', authenticate, creatorController.addComment);
router.post('/content/:contentId/save', authenticate, creatorController.toggleSave);

export default router;