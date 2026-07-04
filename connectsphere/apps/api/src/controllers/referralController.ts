// ============================================================================
// ConnectSphere - Referral Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { referralService } from '../services/referralService';

export class ReferralController {
  async getStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const stats = await referralService.getReferralStats(req.user!.userId);
      res.json({ success: true, data: stats });
    } catch (error) { next(error); }
  }

  async apply(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await referralService.applyReferral(req.user!.userId, req.body.code);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }
}

export const referralController = new ReferralController();