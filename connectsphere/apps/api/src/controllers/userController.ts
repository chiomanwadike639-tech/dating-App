// ============================================================================
// ConnectSphere - User Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../types';
import { uploadService } from '../services/uploadService';
import { AppError } from '../middleware/errorHandler';

export class UserController {
  // --- Get user by username ---
  async getByUsername(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;
      const user = await prisma.user.findUnique({
        where: { username },
        select: {
          id: true, username: true, displayName: true, profilePhoto: true,
          coverPhoto: true, bio: true, gender: true, country: true, state: true,
          city: true, occupation: true, education: true, interests: true,
          createdAt: true,
        },
      });
      if (!user) throw new AppError('User not found', 404);
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }

  // --- Update profile ---
  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const allowedFields = [
        'displayName', 'bio', 'dateOfBirth', 'gender', 'relationshipStatus',
        'country', 'state', 'city', 'occupation', 'education', 'interests', 'religion',
      ];
      const updateData: Record<string, any> = {};
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field];
        }
      }
      if (updateData.dateOfBirth) {
        updateData.dateOfBirth = new Date(updateData.dateOfBirth);
      }
      const user = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true, email: true, phone: true, username: true, displayName: true,
          profilePhoto: true, coverPhoto: true, bio: true, gender: true,
          dateOfBirth: true, relationshipStatus: true, country: true, state: true,
          city: true, occupation: true, education: true, interests: true,
          religion: true, emailVerified: true, phoneVerified: true,
          twoFactorEnabled: true, role: true, updatedAt: true,
        },
      });
      res.json({ success: true, message: 'Profile updated', data: user });
    } catch (error) {
      next(error);
    }
  }

  // --- Upload profile photo ---
  async uploadProfilePhoto(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError('No file uploaded', 400);
      const { url, thumbnailUrl } = await uploadService.processImage(req.file.path, { width: 400, height: 400 });
      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { profilePhoto: url },
        select: { id: true, profilePhoto: true },
      });
      res.json({ success: true, data: { ...user, thumbnailUrl } });
    } catch (error) {
      next(error);
    }
  }

  // --- Upload cover photo ---
  async uploadCoverPhoto(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError('No file uploaded', 400);
      const { url } = await uploadService.processImage(req.file.path, { width: 1200, height: 400 });
      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { coverPhoto: url },
        select: { id: true, coverPhoto: true },
      });
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }

  // --- Search users ---
  async search(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q, page = 1, limit = 20 } = req.query;
      const searchQuery = (q as string) || '';
      if (searchQuery.length < 2) {
        res.json({ success: true, data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } });
        return;
      }
      const where = {
        OR: [
          { username: { contains: searchQuery, mode: 'insensitive' as const } },
          { displayName: { contains: searchQuery, mode: 'insensitive' as const } },
        ],
      };
      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: { id: true, username: true, displayName: true, profilePhoto: true, bio: true, city: true },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
        }),
        prisma.user.count({ where }),
      ]);
      res.json({
        success: true,
        data: users,
        meta: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
          hasNextPage: Number(page) * Number(limit) < total,
          hasPrevPage: Number(page) > 1,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();