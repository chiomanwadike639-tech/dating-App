// ============================================================================
// ConnectSphere - Message Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { messageService } from '../services/messageService';

export class MessageController {
  async send(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const message = await messageService.sendMessage(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: message });
    } catch (error) { next(error); }
  }

  async getMessages(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { conversationId } = req.params;
      const page = Number(req.query.page) || 1;
      const result = await messageService.getMessages(conversationId, req.user!.userId, page);
      res.json({ success: true, data: result });
    } catch (error) { next(error); }
  }

  async markAsRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { conversationId, messageIds } = req.body;
      await messageService.markAsRead(conversationId, req.user!.userId, messageIds);
      res.json({ success: true, message: 'Marked as read' });
    } catch (error) { next(error); }
  }

  async delete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await messageService.deleteMessage(req.params.id, req.user!.userId);
      res.json({ success: true, message: 'Message deleted' });
    } catch (error) { next(error); }
  }
}

export const messageController = new MessageController();