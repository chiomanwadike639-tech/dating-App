// ============================================================================
// ConnectSphere - Swipe Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { matchingEngine } from '../services/matchingEngine';
import { datingService } from '../services/datingService';
import { notificationService } from '../services/notificationService';

export class SwipeController {
  // --- Record a swipe ---
  async swipe(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { swipedUserId, direction } = req.body;
      const result = await matchingEngine.processSwipe(userId, swipedUserId, direction);
      if (result.matched) {
        await notificationService.notifyMatch(userId, swipedUserId);
        await notificationService.notifyMatch(swipedUserId, userId);
      }
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // --- Get candidates ---
  async getCandidates(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const filters = {
        minAge: req.query.minAge ? Number(req.query.minAge) : undefined,
        maxAge: req.query.maxAge ? Number(req.query.maxAge) : undefined,
        gender: req.query.gender as string | undefined,
        country: req.query.country as string | undefined,
        state: req.query.state as string | undefined,
        city: req.query.city as string | undefined,
        interests: req.query.interests ? (req.query.interests as string).split(',') : undefined,
        occupation: req.query.occupation as string | undefined,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      };
      const candidates = await matchingEngine.getCandidates(userId, filters);
      res.json({ success: true, data: candidates });
    } catch (error) {
      next(error);
    }
  }

  // --- Get daily limit stats ---
  async getDailyLimit(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const stats = await datingService.getDailyStats(req.user!.userId);
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }
}

export const swipeController = new SwipeController();