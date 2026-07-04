// ============================================================================
// ConnectSphere - Authentication Routes
// ============================================================================

import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../validators/auth';
import {
  registerEmailSchema,
  registerPhoneSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  verifyPhoneSchema,
  resendVerificationSchema,
  twoFactorSchema,
  enableTwoFactorSchema,
  changePasswordSchema,
  refreshTokenSchema,
} from '../validators/auth';

const router = Router();

// --- Public Routes (with rate limiting) ---
router.post('/register/email', authRateLimiter, validate(registerEmailSchema), authController.registerEmail);
router.post('/register/phone', authRateLimiter, validate(registerPhoneSchema), authController.registerPhone);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authRateLimiter, validate(resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.post('/verify-phone', validate(verifyPhoneSchema), authController.verifyPhone);
router.post('/resend-verification', authRateLimiter, validate(resendVerificationSchema), authController.resendVerification);
router.post('/two-factor/verify', authRateLimiter, validate(twoFactorSchema), authController.verifyTwoFactor);
router.post('/refresh', validate(refreshTokenSchema), authController.refreshToken);

// --- Protected Routes ---
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.post('/two-factor/enable', authenticate, validate(enableTwoFactorSchema), authController.enableTwoFactor);
router.post('/two-factor/confirm', authenticate, validate(twoFactorSchema), authController.confirmTwoFactor);
router.post('/two-factor/disable', authenticate, validate(enableTwoFactorSchema), authController.disableTwoFactor);
router.post('/change-password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.get('/me', authenticate, authController.getMe);

export default router;