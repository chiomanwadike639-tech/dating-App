// ============================================================================
// ConnectSphere - Dating Profile Routes
// ============================================================================

import { Router } from 'express';
import { datingProfileController } from '../controllers/datingProfileController';
import { authenticate } from '../middleware/auth';
import { uploadPhotos } from '../middleware/upload';

const router = Router();

router.post('/', authenticate, datingProfileController.create);
router.get('/me', authenticate, datingProfileController.getMine);
router.put('/me', authenticate, datingProfileController.update);
router.post('/me/photos', authenticate, uploadPhotos, datingProfileController.uploadPhotos);
router.delete('/me/photos/:photoId', authenticate, datingProfileController.deletePhoto);
router.put('/me/photos/:photoId/primary', authenticate, datingProfileController.setPrimaryPhoto);
router.patch('/me/toggle-hidden', authenticate, datingProfileController.toggleHidden);
router.get('/:username', authenticate, datingProfileController.getByUsername);
router.post('/report', authenticate, datingProfileController.report);
router.post('/block/:userId', authenticate, datingProfileController.block);
router.post('/unblock/:userId', authenticate, datingProfileController.unblock);

export default router;