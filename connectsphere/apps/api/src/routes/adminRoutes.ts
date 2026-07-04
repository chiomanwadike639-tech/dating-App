// ============================================================================
// ConnectSphere - Admin Routes
// ============================================================================

import { Router } from 'express';
import { adminController } from '../controllers/adminController';
import { authenticate, adminAuth } from '../middleware/auth';

const router = Router();

// All admin routes require authentication + admin role
router.use(authenticate);
router.use(adminAuth);

router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.post('/users/:id/ban', adminController.banUser);
router.post('/users/:id/unban', adminController.unbanUser);
router.get('/reports', adminController.getReports);
router.post('/reports/:id/resolve', adminController.resolveReport);
router.get('/analytics', adminController.getAnalytics);
router.post('/creators/:id/approve', adminController.approveCreator);

export default router;