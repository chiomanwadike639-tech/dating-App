// ============================================================================
// ConnectSphere - Messaging Service
// ============================================================================

import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export class MessageService {
  // --- Send message ---
  async sendMessage(senderId: string, data: {
    conversationId: string;
    content?: string;
    type?: string;
    replyToId?: string;
    media?: { url: string; mimeType: string; fileName?: string; fileSize?: number }[];
  }) {
    // Verify sender is participant
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId: data.conversationId, userId: senderId },
      },
    });
    if (!participant) throw new AppError('Not a conversation participant', 403);

    const message = await prisma.message.create({
      data: {
        conversationId: data.conversationId,
        senderId,
        content: data.content,
        type: (data.type as any) || 'TEXT',
        replyToId: data.replyToId,
        media: data.media
          ? { create: data.media }
          : undefined,
      },
      include: {
        sender: {
          select: { id: true, username: true, displayName: true, profilePhoto: true },
        },
        media: true,
        replyTo: {
          include: {
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
      },
    });

    // Update conversation last message
    await prisma.conversation.update({
      where: { id: data.conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessageId: message.id,
      },
    });

    return message;
  }

  // --- Get messages for conversation ---
  async getMessages(conversationId: string, userId: string, page = 1, limit = 50) {
    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!participant) throw new AppError('Not a participant', 403);

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId, deletedAt: null },
        include: {
          sender: {
            select: { id: true, username: true, displayName: true, profilePhoto: true },
          },
          media: true,
          readBy: {
            include: {
              user: { select: { id: true, username: true } },
            },
          },
          replyTo: {
            include: {
              sender: { select: { id: true, username: true, displayName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where: { conversationId, deletedAt: null } }),
    ]);

    return {
      messages: messages.reverse(),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // --- Mark messages as read ---
  async markAsRead(conversationId: string, userId: string, messageIds: string[]) {
    for (const messageId of messageIds) {
      await prisma.messageRead.upsert({
        where: { messageId_userId: { messageId, userId } },
        update: { readAt: new Date() },
        create: { messageId, userId, readAt: new Date() },
      });
    }

    await prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });
  }

  // --- Create conversation ---
  async createConversation(userId: string, data: {
    type: string;
    participantIds: string[];
    name?: string;
  }) {
    const allIds = [...new Set([userId, ...data.participantIds])];

    // For DIRECT type, check if conversation already exists
    if (data.type === 'DIRECT' && allIds.length === 2) {
      const existing = await prisma.conversation.findFirst({
        where: {
          type: 'DIRECT',
          participants: {
            every: { userId: { in: allIds } },
          },
        },
        include: { participants: true },
      });

      if (existing && existing.participants.length === 2) {
        return existing;
      }
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: data.type as any,
        name: data.name,
        participants: {
          create: allIds.map((id) => ({ userId: id })),
        },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, profilePhoto: true } },
          },
        },
      },
    });

    return conversation;
  }

  // --- Get user conversations ---
  async getConversations(userId: string) {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, profilePhoto: true } },
          },
        },
        lastMessage: {
          include: {
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                createdAt: {
                  gt: (
                    (await prisma.conversationParticipant.findUnique({
                      where: { conversationId_userId: { conversationId: '', userId } },
                    }))?.lastReadAt || new Date(0)
                  ),
                },
              },
            },
          },
        },
      },
      orderBy: { lastMessageAt: { sort: 'desc', nulls: 'last' } },
    });

    return conversations;
  }

  // --- Delete message (soft) ---
  async deleteMessage(messageId: string, userId: string) {
    const message = await prisma.message.findUnique({ where: { id: messageId } });
    if (!message || message.senderId !== userId) {
      throw new AppError('Message not found or unauthorized', 404);
    }
    await prisma.message.update({
      where: { id: messageId },
      data: { deletedAt: new Date() },
    });
  }

  // --- Edit message ---
  async editMessage(messageId: string, userId: string, content: string) {
    const message = await prisma.message.findUnique({ where: { id: messageId } });
    if (!message || message.senderId !== userId) {
      throw new AppError('Message not found or unauthorized', 404);
    }
    const updated = await prisma.message.update({
      where: { id: messageId },
      data: { content, editedAt: new Date() },
    });
    return updated;
  }

  // --- Leave conversation ---
  async leaveConversation(conversationId: string, userId: string) {
    await prisma.conversationParticipant.delete({
      where: { conversationId_userId: { conversationId, userId } },
    });
  }
}

export const messageService = new MessageService();