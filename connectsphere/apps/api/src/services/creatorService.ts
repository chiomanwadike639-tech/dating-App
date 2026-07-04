// ============================================================================
// ConnectSphere - Creator Platform Service
// ============================================================================

import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export class CreatorService {
  // --- Apply for creator program ---
  async applyForCreator(userId: string, data: { category: string[]; bio?: string; website?: string }) {
    const existing = await prisma.creatorProfile.findUnique({ where: { userId } });
    if (existing) throw new AppError('Creator profile already exists', 409);

    const profile = await prisma.creatorProfile.create({
      data: {
        userId,
        category: data.category as any,
        bio: data.bio,
        website: data.website,
      },
    });

    // Update user role
    await prisma.user.update({
      where: { id: userId },
      data: { role: 'CREATOR' },
    });

    return profile;
  }

  // --- Upload content ---
  async uploadContent(userId: string, data: {
    title: string;
    description?: string;
    mediaUrl: string;
    thumbnailUrl?: string;
    category: string;
    tags?: string[];
  }) {
    const creator = await prisma.creatorProfile.findUnique({ where: { userId } });
    if (!creator) throw new AppError('Creator profile not found', 404);
    if (!creator.isApproved) throw new AppError('Creator not approved yet', 403);

    const content = await prisma.creatorContent.create({
      data: {
        creatorId: creator.id,
        userId,
        title: data.title,
        description: data.description,
        mediaUrl: data.mediaUrl,
        thumbnailUrl: data.thumbnailUrl,
        category: data.category as any,
        tags: data.tags || [],
      },
    });
    return content;
  }

  // --- Get creator dashboard stats ---
  async getDashboard(userId: string) {
    const creator = await prisma.creatorProfile.findUnique({ where: { userId } });
    if (!creator) throw new AppError('Creator profile not found', 404);

    const contents = await prisma.creatorContent.findMany({
      where: { creatorId: creator.id },
      orderBy: { createdAt: 'desc' },
    });

    const totalViews = contents.reduce((sum, c) => sum + Number(c.viewCount), 0);
    const totalLikes = contents.reduce((sum, c) => sum + c.likeCount, 0);
    const totalComments = contents.reduce((sum, c) => sum + c.commentCount, 0);
    const totalShares = contents.reduce((sum, c) => sum + c.shareCount, 0);

    return {
      followerCount: creator.followerCount,
      totalViews,
      totalLikes,
      totalComments,
      totalShares,
      totalEarnings: creator.totalEarnings,
      contentCount: contents.length,
      recentContent: contents.slice(0, 10),
    };
  }

  // --- Follow/Unfollow creator ---
  async toggleFollow(followerId: string, followingId: string) {
    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      await prisma.creatorProfile.updateMany({
        where: { userId: followingId },
        data: { followerCount: { decrement: 1 } },
      });
      return { following: false };
    }

    await prisma.follow.create({
      data: { followerId, followingId, type: 'FOLLOWING' },
    });
    await prisma.creatorProfile.updateMany({
      where: { userId: followingId },
      data: { followerCount: { increment: 1 } },
    });
    return { following: true };
  }

  // --- Like content ---
  async toggleLike(contentId: string, userId: string) {
    const existing = await prisma.contentLike.findUnique({
      where: { contentId_userId: { contentId, userId } },
    });

    if (existing) {
      await prisma.contentLike.delete({ where: { id: existing.id } });
      await prisma.creatorContent.update({
        where: { id: contentId },
        data: { likeCount: { decrement: 1 } },
      });
      return { liked: false };
    }

    await prisma.contentLike.create({ data: { contentId, userId } });
    await prisma.creatorContent.update({
      where: { id: contentId },
      data: { likeCount: { increment: 1 } },
    });
    return { liked: true };
  }

  // --- Comment on content ---
  async addComment(contentId: string, userId: string, text: string, parentId?: string) {
    const comment = await prisma.contentComment.create({
      data: { contentId, userId, text, parentId },
    });
    await prisma.creatorContent.update({
      where: { id: contentId },
      data: { commentCount: { increment: 1 } },
    });
    return comment;
  }

  // --- Get content feed ---
  async getFeed(category?: string, page = 1, limit = 20) {
    const where: any = { isPublished: true };
    if (category) where.category = category;

    const [contents, total] = await Promise.all([
      prisma.creatorContent.findMany({
        where,
        include: {
          user: {
            select: { id: true, username: true, displayName: true, profilePhoto: true },
          },
          creator: { select: { followerCount: true, isVerified: true } },
          _count: { select: { likes: true, comments: true } },
        },
        orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.creatorContent.count({ where }),
    ]);

    return {
      contents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // --- Record view ---
  async recordView(contentId: string) {
    await prisma.creatorContent.update({
      where: { id: contentId },
      data: { viewCount: { increment: 1 } },
    });
  }

  // --- Save content ---
  async toggleSave(contentId: string, userId: string) {
    const existing = await prisma.savedContent.findUnique({
      where: { contentId_userId: { contentId, userId } },
    });
    if (existing) {
      await prisma.savedContent.delete({ where: { id: existing.id } });
      return { saved: false };
    }
    await prisma.savedContent.create({ data: { contentId, userId } });
    return { saved: true };
  }

  // --- Get trending content ---
  async getTrending(limit = 20) {
    const contents = await prisma.creatorContent.findMany({
      where: {
        isPublished: true,
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
      include: {
        user: {
          select: { id: true, username: true, displayName: true, profilePhoto: true },
        },
      },
      orderBy: [{ viewCount: 'desc' }, { likeCount: 'desc' }],
      take: limit,
    });
    return contents;
  }
}

export const creatorService = new CreatorService();