// ============================================================================
// ConnectSphere - Authentication Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import * as authService from '../services/authService';
import { AuthRequest } from '../types';

export class AuthController {
  // --- Email Registration ---
  async registerEmail(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.registerWithEmail(req.body);
      res.status(201).json({
        success: true,
        message: 'Registration successful. Please verify your email.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Phone Registration ---
  async registerPhone(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.registerWithPhone(req.body);
      res.status(201).json({
        success: true,
        message: 'Registration successful. Please verify your phone.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Login ---
  async login(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { emailOrPhone, password } = req.body;
      const result = await authService.login(emailOrPhone, password);
      
      if (result.requiresTwoFactor) {
        res.json({
          success: true,
          message: '2FA code required',
          data: { requiresTwoFactor: true, userId: result.userId },
        });
        return;
      }

      res.json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Logout ---
  async logout(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.body.refreshToken;
      await authService.logout(refreshToken);
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  }

  // --- Logout All Sessions ---
  async logoutAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await authService.logoutAllSessions(req.user!.userId);
      res.json({ success: true, message: 'Logged out from all sessions' });
    } catch (error) {
      next(error);
    }
  }

  // --- Refresh Token ---
  async refreshToken(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      const tokens = await authService.refreshTokens(refreshToken);
      res.json({ success: true, data: tokens });
    } catch (error) {
      next(error);
    }
  }

  // --- Forgot Password ---
  async forgotPassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.forgotPassword(req.body.email);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Reset Password ---
  async resetPassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { token, password } = req.body;
      const result = await authService.resetPassword(token, password);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Verify Email ---
  async verifyEmail(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.verifyEmail(req.body.token);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Verify Phone ---
  async verifyPhone(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { phone, code } = req.body;
      const result = await authService.verifyPhone(phone, code);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Resend Verification ---
  async resendVerification(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { email, phone } = req.body;
      const result = await authService.resendVerification(email, phone);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Enable 2FA ---
  async enableTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.enableTwoFactor(req.user!.userId, req.body.password);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // --- Confirm 2FA ---
  async confirmTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.confirmTwoFactor(req.user!.userId, req.body.token);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Disable 2FA ---
  async disableTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await authService.disableTwoFactor(req.user!.userId, req.body.password);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Verify 2FA Login ---
  async verifyTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { userId, token } = req.body;
      const result = await authService.verifyTwoFactor(userId, token);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // --- Change Password ---
  async changePassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(req.user!.userId, currentPassword, newPassword);
      res.json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }

  // --- Get Current User ---
  async getMe(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true, email: true, phone: true, username: true, displayName: true,
          profilePhoto: true, coverPhoto: true, bio: true, gender: true,
          dateOfBirth: true, relationshipStatus: true, country: true, state: true,
          city: true, occupation: true, education: true, interests: true,
          religion: true, emailVerified: true, phoneVerified: true,
          twoFactorEnabled: true, role: true, referralCode: true,
          referralCount: true, referralEarnings: true, createdAt: true,
        },
      });
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();