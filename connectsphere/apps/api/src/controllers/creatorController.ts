// ============================================================================
// ConnectSphere - Creator Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { creatorService } from '../services/creatorService';

export class CreatorController {
  async apply(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await creatorService.applyForCreator(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: profile });
    } catch (error) { next(error); }
  }

  async uploadContent(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const content = await creatorService.uploadContent(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: content });
    } catch (error) { next(error); }
  }

  async getFeed(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { category, page = 1, limit = 20 } = req.query;
      const feed = await creatorService.getFeed(category as string, Number(page), Number(limit));
      res.json({ success: true, data: feed });
    } catch (error) { next(error); }
  }

  async getTrending(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const trending = await creatorService.getTrending();
      res.json({ success: true, data: trending });
    } catch (error) { next(error); }
  }

  async getDashboard(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const dashboard = await creatorService.getDashboard(req.user!.userId);
      res.json({ success: true, data: dashboard });
    } catch (error) { next(error); }
  }

  async toggleFollow(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await creatorService.toggleFollow(req.user!.userId, req.params.id);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async toggleLike(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await creatorService.toggleLike(req.params.contentId, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async addComment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const comment = await creatorService.addComment(req.params.contentId, req.user!.userId, req.body.text, req.body.parentId);
      res.status(201).json({ success: true, data: comment });
    } catch (error) { next(error); }
  }

  async toggleSave(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await creatorService.toggleSave(req.params.contentId, req.user!.userId);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }
}

export const creatorController = new CreatorController();