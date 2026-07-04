// ============================================================================
// ConnectSphere - Conversation Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { messageService } from '../services/messageService';

export class ConversationController {
  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const conversation = await messageService.createConversation(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: conversation });
    } catch (error) { next(error); }
  }

  async list(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const conversations = await messageService.getConversations(req.user!.userId);
      res.json({ success: true, data: conversations });
    } catch (error) { next(error); }
  }
}

export const conversationController = new ConversationController();