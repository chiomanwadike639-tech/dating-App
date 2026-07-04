// ============================================================================
// ConnectSphere - Match Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export class MatchController {
  // --- Get user's matches ---
  async getMatches(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const matches = await prisma.match.findMany({
        where: {
          OR: [{ user1Id: userId }, { user2Id: userId }],
          isActive: true,
        },
        include: {
          user1: {
            select: { id: true, username: true, displayName: true, profilePhoto: true,
              datingProfile: { select: { age: true, city: true } } },
          },
          user2: {
            select: { id: true, username: true, displayName: true, profilePhoto: true,
              datingProfile: { select: { age: true, city: true } } },
          },
          conversation: {
            select: { id: true },
          },
        },
        orderBy: { matchedAt: 'desc' },
      });

      const formatted = matches.map((m) => {
        const otherUser = m.user1Id === userId ? m.user2 : m.user1;
        return {
          id: m.id,
          matchedAt: m.matchedAt,
          matchedBy: m.matchedBy,
          user: otherUser,
          conversationId: m.conversation?.id,
        };
      });

      res.json({ success: true, data: formatted });
    } catch (error) {
      next(error);
    }
  }

  // --- Unmatch ---
  async unmatch(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { id } = req.params;
      const match = await prisma.match.findUnique({ where: { id } });
      if (!match || (match.user1Id !== userId && match.user2Id !== userId)) {
        throw new AppError('Match not found', 404);
      }
      await prisma.match.update({ where: { id }, data: { isActive: false } });
      res.json({ success: true, message: 'Unmatched' });
    } catch (error) {
      next(error);
    }
  }
}

export const matchController = new MatchController();