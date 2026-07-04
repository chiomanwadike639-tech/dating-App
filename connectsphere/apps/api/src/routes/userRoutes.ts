// ============================================================================
// ConnectSphere - User Routes
// ============================================================================

import { Router } from 'express';
import { userController } from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { uploadAvatar, uploadCover } from '../middleware/upload';

const router = Router();

router.get('/search', authenticate, userController.search);
router.get('/:username', userController.getByUsername);
router.put('/profile', authenticate, userController.updateProfile);
router.post('/photo', authenticate, uploadAvatar, userController.uploadProfilePhoto);
router.post('/cover', authenticate, uploadCover, userController.uploadCoverPhoto);

export default router;