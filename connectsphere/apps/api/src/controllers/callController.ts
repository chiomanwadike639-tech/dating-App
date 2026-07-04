// ============================================================================
// ConnectSphere - Call Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export class CallController {
  async initiate(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { conversationId, type } = req.body;
      const participant = await prisma.conversationParticipant.findFirst({
        where: { conversationId, userId: { not: req.user!.userId } },
      });
      if (!participant) throw new AppError('Conversation not found', 404);
      const call = await prisma.call.create({
        data: {
          conversationId,
          callerId: req.user!.userId,
          type,
          participants: {
            create: [
              { userId: req.user!.userId },
              { userId: participant.userId },
            ],
          },
        },
        include: {
          caller: { select: { id: true, username: true, displayName: true, profilePhoto: true } },
          participants: { include: { user: { select: { id: true, username: true } } } },
        },
      });
      res.status(201).json({ success: true, data: call });
    } catch (error) { next(error); }
  }

  async end(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const call = await prisma.call.findUnique({ where: { id: req.params.id } });
      if (!call || call.callerId !== req.user!.userId) throw new AppError('Call not found', 404);
      const duration = Math.floor((Date.now() - call.startedAt.getTime()) / 1000);
      const ended = await prisma.call.update({
        where: { id: req.params.id },
        data: { status: 'ENDED', endedAt: new Date(), duration },
      });
      res.json({ success: true, data: ended });
    } catch (error) { next(error); }
  }
}

export const callController = new CallController();