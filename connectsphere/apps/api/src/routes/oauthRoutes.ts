// ============================================================================
// ConnectSphere - OAuth Routes (Google & Facebook)
// ============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import passport from 'passport';

const router = Router();

// --- Google OAuth ---
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/login?error=oauth_failed` }),
  (req: Request, res: Response) => {
    const data = (req.user as any);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/oauth-callback?accessToken=${data.tokens.accessToken}&refreshToken=${data.tokens.refreshToken}&user=${encodeURIComponent(JSON.stringify(data.user))}`);
  }
);

// --- Facebook OAuth ---
router.get('/facebook', passport.authenticate('facebook', { scope: ['email', 'public_profile'], session: false }));

router.get(
  '/facebook/callback',
  passport.authenticate('facebook', { session: false, failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/login?error=oauth_failed` }),
  (req: Request, res: Response) => {
    const data = (req.user as any);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/oauth-callback?accessToken=${data.tokens.accessToken}&refreshToken=${data.tokens.refreshToken}&user=${encodeURIComponent(JSON.stringify(data.user))}`);
  }
);

export default router;