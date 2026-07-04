// ============================================================================
// ConnectSphere - Dating Profile Service
// ============================================================================

import { prisma } from '../config/database';
import { matchingEngine } from './matchingEngine';
import { AppError } from '../middleware/errorHandler';

export class DatingService {
  // --- Create dating profile ---
  async createProfile(userId: string, data: any) {
    const existing = await prisma.datingProfile.findUnique({ where: { userId } });
    if (existing) {
      throw new AppError('Dating profile already exists', 409, 'PROFILE_EXISTS');
    }

    // Calculate age from date of birth
    const user = await prisma.user.findUnique({ where: { id: userId } });
    let age: number | undefined;
    if (user?.dateOfBirth) {
      age = new Date().getFullYear() - user.dateOfBirth.getFullYear();
    }

    const profile = await prisma.datingProfile.create({
      data: {
        userId,
        ...data,
        age,
      },
    });

    // Calculate initial completion score
    const score = matchingEngine.calculateCompletionScore(profile);
    await prisma.datingProfile.update({
      where: { id: profile.id },
      data: { completionScore: score },
    });

    return { ...profile, completionScore: score };
  }

  // --- Update dating profile ---
  async updateProfile(userId: string, data: any) {
    const profile = await prisma.datingProfile.findUnique({ where: { userId } });
    if (!profile) {
      throw new AppError('Dating profile not found', 404, 'PROFILE_NOT_FOUND');
    }

    const updated = await prisma.datingProfile.update({
      where: { userId },
      data,
    });

    const score = matchingEngine.calculateCompletionScore(updated);
    await prisma.datingProfile.update({
      where: { id: updated.id },
      data: { completionScore: score },
    });

    return { ...updated, completionScore: score };
  }

  // --- Upload photo ---
  async uploadPhoto(userId: string, url: string, isPrimary?: boolean) {
    const profile = await prisma.datingProfile.findUnique({ where: { userId } });
    if (!profile) throw new AppError('Dating profile not found', 404);

    const photoCount = await prisma.datingPhoto.count({
      where: { datingProfileId: profile.id },
    });
    if (photoCount >= 6) {
      throw new AppError('Maximum 6 photos allowed', 400, 'MAX_PHOTOS');
    }

    const photo = await prisma.datingPhoto.create({
      data: {
        datingProfileId: profile.id,
        url,
        isPrimary: isPrimary || photoCount === 0,
        orderIndex: photoCount,
      },
    });

    return photo;
  }

  // --- Delete photo ---
  async deletePhoto(photoId: string, userId: string) {
    const photo = await prisma.datingPhoto.findUnique({
      where: { id: photoId },
      include: { datingProfile: true },
    });
    if (!photo || photo.datingProfile.userId !== userId) {
      throw new AppError('Photo not found', 404);
    }
    await prisma.datingPhoto.delete({ where: { id: photoId } });
  }

  // --- Set primary photo ---
  async setPrimaryPhoto(photoId: string, userId: string) {
    const photo = await prisma.datingPhoto.findUnique({
      where: { id: photoId },
      include: { datingProfile: true },
    });
    if (!photo || photo.datingProfile.userId !== userId) {
      throw new AppError('Photo not found', 404);
    }

    await prisma.$transaction([
      prisma.datingPhoto.updateMany({
        where: { datingProfileId: photo.datingProfileId, isPrimary: true },
        data: { isPrimary: false },
      }),
      prisma.datingPhoto.update({
        where: { id: photoId },
        data: { isPrimary: true },
      }),
    ]);
  }

  // --- Get dating profile ---
  async getProfile(userId: string) {
    const profile = await prisma.datingProfile.findUnique({
      where: { userId },
      include: {
        photos: { orderBy: { orderIndex: 'asc' } },
        user: {
          select: {
            id: true, username: true, displayName: true, profilePhoto: true,
            coverPhoto: true, bio: true,
          },
        },
      },
    });
    return profile;
  }

  // --- Get public dating profile ---
  async getPublicProfile(username: string, viewerId?: string) {
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (!user) throw new AppError('User not found', 404);

    // Check if blocked
    if (viewerId) {
      const blocked = await prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: viewerId, blockedId: user.id },
            { blockerId: user.id, blockedId: viewerId },
          ],
        },
      });
      if (blocked) throw new AppError('Profile not available', 403);
    }

    const profile = await prisma.datingProfile.findUnique({
      where: { userId: user.id },
      include: {
        photos: { where: { isPrimary: true }, take: 1 },
        user: {
          select: {
            id: true, username: true, displayName: true, profilePhoto: true,
            bio: true, age: true,
          },
        },
      },
    });

    return profile;
  }

  // --- Get matches for user ---
  async getMatches(userId: string) {
    const matches = await prisma.match.findMany({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }],
        isActive: true,
      },
      include: {
        user1: {
          select: {
            id: true, username: true, displayName: true, profilePhoto: true,
            datingProfile: { select: { age: true, city: true } },
          },
        },
        user2: {
          select: {
            id: true, username: true, displayName: true, profilePhoto: true,
            datingProfile: { select: { age: true, city: true } },
          },
        },
      },
      orderBy: { matchedAt: 'desc' },
    });

    return matches;
  }

  // --- Report user ---
  async reportUser(reporterId: string, reportedId: string, reason: string, description?: string) {
    if (reporterId === reportedId) {
      throw new AppError('Cannot report yourself', 400);
    }
    const report = await prisma.report.create({
      data: { reporterId, reportedId, reason: reason as any, description },
    });
    return report;
  }

  // --- Block user ---
  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new AppError('Cannot block yourself', 400);
    }
    const existing = await prisma.block.findUnique({
      where: { blockerId_blockedId: { blockerId, blockedId } },
    });
    if (existing) throw new AppError('User already blocked', 409);

    await prisma.block.create({ data: { blockerId, blockedId } });
  }

  // --- Unblock user ---
  async unblockUser(blockerId: string, blockedId: string) {
    await prisma.block.deleteMany({
      where: { blockerId, blockedId },
    });
  }

  // --- Toggle hidden profile ---
  async toggleHidden(userId: string) {
    const profile = await prisma.datingProfile.findUnique({ where: { userId } });
    if (!profile) throw new AppError('Profile not found', 404);

    const updated = await prisma.datingProfile.update({
      where: { userId },
      data: { isHidden: !profile.isHidden },
    });
    return updated;
  }

  // --- Get daily swipe stats ---
  async getDailyStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const swipeCount = await prisma.swipe.count({
      where: {
        swiperId: userId,
        createdAt: { gte: today },
      },
    });

    const superLikeCount = await prisma.swipe.count({
      where: {
        swiperId: userId,
        direction: 'SUPER_LIKE',
        createdAt: { gte: today },
      },
    });

    const dailyLimit = parseInt(process.env.SWIPE_DAILY_LIMIT || '50');
    const superLikeLimit = parseInt(process.env.SUPER_LIKE_DAILY_LIMIT || '3');

    return {
      swipesRemaining: Math.max(0, dailyLimit - swipeCount),
      superLikesRemaining: Math.max(0, superLikeLimit - superLikeCount),
      totalSwipesToday: swipeCount,
      totalSuperLikesToday: superLikeCount,
      dailyLimit,
      superLikeLimit,
    };
  }
}

export const datingService = new DatingService();