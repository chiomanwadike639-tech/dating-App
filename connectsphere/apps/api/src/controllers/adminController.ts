// ============================================================================
// ConnectSphere - Admin Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export class AdminController {
  async getUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const [users, total] = await Promise.all([
        prisma.user.findMany({
          skip: (page - 1) * limit, take: limit,
          orderBy: { createdAt: 'desc' },
          select: { id: true, email: true, username: true, displayName: true, role: true, isActive: true, isBanned: true, emailVerified: true, createdAt: true },
        }),
        prisma.user.count(),
      ]);
      res.json({ success: true, data: { users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
    } catch (error) { next(error); }
  }

  async getUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        include: { accounts: true, _count: { select: { referrals: true, matchesAsUser1: true, matchesAsUser2: true } } },
      });
      if (!user) throw new AppError('User not found', 404);
      res.json({ success: true, data: user });
    } catch (error) { next(error); }
  }

  async banUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { reason } = req.body;
      await prisma.user.update({
        where: { id: req.params.id },
        data: { isBanned: true, banReason: reason, bannedAt: new Date(), isActive: false },
      });
      await prisma.adminLog.create({ data: { adminId: req.user!.userId, action: 'BAN_USER', targetId: req.params.id, targetType: 'USER', description: reason } });
      res.json({ success: true, message: 'User banned' });
    } catch (error) { next(error); }
  }

  async unbanUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await prisma.user.update({
        where: { id: req.params.id },
        data: { isBanned: false, banReason: null, bannedAt: null, isActive: true },
      });
      await prisma.adminLog.create({ data: { adminId: req.user!.userId, action: 'UNBAN_USER', targetId: req.params.id, targetType: 'USER' } });
      res.json({ success: true, message: 'User unbanned' });
    } catch (error) { next(error); }
  }

  async getReports(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const where = req.query.status ? { status: req.query.status as string } : {};
      const reports = await prisma.report.findMany({
        where, orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { id: true, username: true } },
          reported: { select: { id: true, username: true } },
        },
      });
      res.json({ success: true, data: reports });
    } catch (error) { next(error); }
  }

  async resolveReport(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await prisma.report.update({
        where: { id: req.params.id },
        data: { status: 'RESOLVED', resolvedAt: new Date(), resolvedBy: req.user!.userId },
      });
      await prisma.adminLog.create({ data: { adminId: req.user!.userId, action: 'RESOLVE_REPORT', targetId: req.params.id, targetType: 'REPORT', description: req.body.action } });
      res.json({ success: true, message: 'Report resolved' });
    } catch (error) { next(error); }
  }

  async getAnalytics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const [userCount, activeUsers, matchCount, swipeCount, creatorCount] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { lastActiveAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
        prisma.match.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
        prisma.swipe.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
        prisma.creatorProfile.count(),
      ]);
      res.json({ success: true, data: { userCount, activeUsers, matchCount, swipeCount, creatorCount } });
    } catch (error) { next(error); }
  }

  async approveCreator(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await prisma.creatorProfile.update({
        where: { userId: req.params.id },
        data: { isApproved: true, approvedAt: new Date() },
      });
      await prisma.user.update({ where: { id: req.params.id }, data: { role: 'CREATOR' } });
      await prisma.adminLog.create({ data: { adminId: req.user!.userId, action: 'APPROVE_CREATOR', targetId: req.params.id, targetType: 'CREATOR' } });
      res.json({ success: true, data: profile });
    } catch (error) { next(error); }
  }
}

export const adminController = new AdminController();