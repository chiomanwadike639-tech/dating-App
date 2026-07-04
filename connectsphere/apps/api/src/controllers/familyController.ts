// ============================================================================
// ConnectSphere - Family Network Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { familyService } from '../services/familyService';

export class FamilyController {
  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const family = await familyService.createFamily(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: family });
    } catch (error) { next(error); }
  }

  async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const family = await familyService.getFamily(req.params.id, req.user!.userId);
      res.json({ success: true, data: family });
    } catch (error) { next(error); }
  }

  async list(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const families = await familyService.getUserFamilies(req.user!.userId);
      res.json({ success: true, data: families });
    } catch (error) { next(error); }
  }

  async inviteMember(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const member = await familyService.inviteMember(req.params.id, req.user!.userId, req.body.userId);
      res.json({ success: true, data: member });
    } catch (error) { next(error); }
  }

  async removeMember(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await familyService.removeMember(req.params.id, req.user!.userId, req.params.memberId);
      res.json({ success: true, message: 'Member removed' });
    } catch (error) { next(error); }
  }

  async createEvent(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const event = await familyService.createEvent(req.params.id, req.user!.userId, req.body);
      res.status(201).json({ success: true, data: event });
    } catch (error) { next(error); }
  }

  async createPost(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const post = await familyService.createPost(req.params.id, req.user!.userId, req.body);
      res.status(201).json({ success: true, data: post });
    } catch (error) { next(error); }
  }

  async addTreeNode(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const node = await familyService.addTreeNode(req.params.id, req.user!.userId, req.body);
      res.status(201).json({ success: true, data: node });
    } catch (error) { next(error); }
  }
}

export const familyController = new FamilyController();