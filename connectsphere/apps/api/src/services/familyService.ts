// ============================================================================
// ConnectSphere - Family Network Service
// ============================================================================

import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export class FamilyService {
  // --- Create family ---
  async createFamily(userId: string, data: { name: string; description?: string }) {
    const family = await prisma.family.create({
      data: {
        name: data.name,
        description: data.description,
        members: {
          create: {
            userId,
            role: 'FOUNDER',
          },
        },
      },
    });

    // Create family conversation
    const conversation = await prisma.conversation.create({
      data: {
        type: 'FAMILY',
        name: data.name,
        familyId: family.id,
        participants: {
          create: { userId, role: 'ADMIN' },
        },
      },
    });

    await prisma.family.update({
      where: { id: family.id },
      data: { conversationId: conversation.id },
    });

    return { ...family, conversationId: conversation.id };
  }

  // --- Get family details ---
  async getFamily(familyId: string, userId: string) {
    const member = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId } },
    });
    if (!member) throw new AppError('Not a family member', 403);

    const family = await prisma.family.findUnique({
      where: { id: familyId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, profilePhoto: true },
            },
          },
        },
        treeNodes: { orderBy: { orderIndex: 'asc' } },
        events: { orderBy: { eventDate: 'asc' } },
        posts: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });

    return family;
  }

  // --- Invite member ---
  async inviteMember(familyId: string, inviterId: string, inviteeId: string) {
    const inviter = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId: inviterId } },
    });
    if (!inviter || (inviter.role !== 'FOUNDER' && inviter.role !== 'ADMIN')) {
      throw new AppError('Not authorized to invite members', 403);
    }

    const existing = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId: inviteeId } },
    });
    if (existing) throw new AppError('User is already a member', 409);

    const member = await prisma.familyMember.create({
      data: { familyId, userId: inviteeId, invitedById: inviterId },
    });

    // Add to family conversation
    const family = await prisma.family.findUnique({ where: { id: familyId } });
    if (family?.conversationId) {
      await prisma.conversationParticipant.create({
        data: { conversationId: family.conversationId, userId: inviteeId },
      });
    }

    return member;
  }

  // --- Remove member ---
  async removeMember(familyId: string, adminId: string, memberId: string) {
    const admin = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId: adminId } },
    });
    if (!admin || (admin.role !== 'FOUNDER' && admin.role !== 'ADMIN')) {
      throw new AppError('Not authorized', 403);
    }
    if (memberId === adminId) throw new AppError('Cannot remove yourself');

    await prisma.familyMember.delete({
      where: { familyId_userId: { familyId, userId: memberId } },
    });
  }

  // --- Update member role ---
  async updateMemberRole(familyId: string, adminId: string, memberId: string, role: string) {
    const admin = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId: adminId } },
    });
    if (!admin || admin.role !== 'FOUNDER') {
      throw new AppError('Only founder can change roles', 403);
    }

    const member = await prisma.familyMember.update({
      where: { familyId_userId: { familyId, userId: memberId } },
      data: { role: role as any },
    });
    return member;
  }

  // --- Add family tree node ---
  async addTreeNode(familyId: string, userId: string, data: {
    memberUserId: string;
    relationship: string;
    parentId?: string;
    spouseId?: string;
    birthDate?: string;
    isDeceased?: boolean;
  }) {
    const member = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId } },
    });
    if (!member) throw new AppError('Not a family member', 403);

    const node = await prisma.familyTreeNode.create({
      data: {
        familyId,
        userId: data.memberUserId,
        relationship: data.relationship as any,
        parentId: data.parentId,
        spouseId: data.spouseId,
        birthDate: data.birthDate ? new Date(data.birthDate) : undefined,
        isDeceased: data.isDeceased,
      },
    });
    return node;
  }

  // --- Create family event ---
  async createEvent(familyId: string, userId: string, data: {
    title: string;
    description?: string;
    eventDate: string;
    endDate?: string;
    location?: string;
  }) {
    const member = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId } },
    });
    if (!member) throw new AppError('Not a family member', 403);

    const event = await prisma.familyEvent.create({
      data: {
        familyId,
        title: data.title,
        description: data.description,
        eventDate: new Date(data.eventDate),
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        location: data.location,
        createdById: userId,
      },
    });
    return event;
  }

  // --- Create family post/announcement ---
  async createPost(familyId: string, userId: string, data: {
    content: string;
    type?: string;
    mediaUrls?: string[];
  }) {
    const member = await prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId } },
    });
    if (!member) throw new AppError('Not a family member', 403);

    const post = await prisma.familyPost.create({
      data: {
        familyId,
        authorId: userId,
        content: data.content,
        type: data.type || 'ANNOUNCEMENT',
        mediaUrls: data.mediaUrls || [],
      },
    });
    return post;
  }

  // --- Get user families ---
  async getUserFamilies(userId: string) {
    const memberships = await prisma.familyMember.findMany({
      where: { userId },
      include: {
        family: {
          include: {
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });
    return memberships;
  }
}

export const familyService = new FamilyService();