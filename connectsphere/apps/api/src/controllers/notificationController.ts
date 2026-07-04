// ============================================================================
// ConnectSphere - Notification Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { notificationService } from '../services/notificationService';

export class NotificationController {
  async list(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const result = await notificationService.getUserNotifications(req.user!.userId, page);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async markAsRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await notificationService.markAsRead(req.params.id, req.user!.userId);
      res.json({ success: true, message: 'Marked as read' });
    } catch (error) { next(error); }
  }

  async markAllAsRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await notificationService.markAllAsRead(req.user!.userId);
      res.json({ success: true, message: 'All notifications marked as read' });
    } catch (error) { next(error); }
  }

  async getUnreadCount(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const count = await notificationService.getUnreadCount(req.user!.userId);
      res.json({ success: true, data: { unreadCount: count } });
    } catch (error) { next(error); }
  }
}

export const notificationController = new NotificationController();