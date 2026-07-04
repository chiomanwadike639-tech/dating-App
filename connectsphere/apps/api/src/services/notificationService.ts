// ============================================================================
// ConnectSphere - Notification Service
// ============================================================================

import { prisma } from '../config/database';

export class NotificationService {
  // --- Create notification ---
  async create(data: {
    userId: string;
    type: string;
    title: string;
    body?: string;
    data?: Record<string, any>;
  }) {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type as any,
        title: data.title,
        body: data.body,
        data: data.data || {},
      },
    });
    return notification;
  }

  // --- Get user notifications ---
  async getUserNotifications(userId: string, page = 1, limit = 20) {
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // --- Mark notification as read ---
  async markAsRead(notificationId: string, userId: string) {
    await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  // --- Mark all notifications as read ---
  async markAllAsRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  // --- Delete notification ---
  async delete(notificationId: string, userId: string) {
    await prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
  }

  // --- Get unread count ---
  async getUnreadCount(userId: string) {
    return prisma.notification.count({ where: { userId, isRead: false } });
  }

  // --- Send push notification (placeholder for FCM) ---
  async sendPushNotification(userId: string, title: string, body: string, data?: Record<string, any>) {
    // TODO: Integrate Firebase Cloud Messaging (FCM)
    // const message = {
    //   notification: { title, body },
    //   data: data || {},
    //   token: userDeviceToken,
    // };
    // await admin.messaging().send(message);
    
    // For now, just create in-app notification
    return this.create({ userId, type: 'SYSTEM', title, body, data });
  }

  // --- Notify about match ---
  async notifyMatch(userId: string, matchedUserId: string) {
    const matchedUser = await prisma.user.findUnique({
      where: { id: matchedUserId },
      select: { displayName: true },
    });
    return this.create({
      userId,
      type: 'MATCH_ALERT',
      title: 'New Match!',
      body: `You matched with ${matchedUser?.displayName || 'Someone'}`,
      data: { matchedUserId, type: 'match' },
    });
  }

  // --- Notify about message ---
  async notifyMessage(userId: string, senderId: string, conversationId: string) {
    const sender = await prisma.user.findUnique({
      where: { id: senderId },
      select: { displayName: true },
    });
    return this.create({
      userId,
      type: 'NEW_MESSAGE',
      title: 'New Message',
      body: `${sender?.displayName || 'Someone'} sent you a message`,
      data: { senderId, conversationId, type: 'message' },
    });
  }

  // --- Notify about call ---
  async notifyCall(userId: string, callerId: string, callType: string) {
    const caller = await prisma.user.findUnique({
      where: { id: callerId },
      select: { displayName: true },
    });
    return this.create({
      userId,
      type: callType === 'voice' ? 'INCOMING_CALL' : 'MISSED_CALL',
      title: callType === 'voice' ? 'Incoming Call' : 'Missed Call',
      body: `${caller?.displayName || 'Someone'} ${callType === 'voice' ? 'is calling' : 'called'} you`,
      data: { callerId, callType },
    });
  }
}

export const notificationService = new NotificationService();