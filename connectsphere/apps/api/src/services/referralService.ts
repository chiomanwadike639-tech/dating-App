// ============================================================================
// ConnectSphere - Referral Reward Service
// ============================================================================

import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export class ReferralService {
  // --- Apply referral code on registration ---
  async applyReferral(newUserId: string, referralCode: string) {
    const referrer = await prisma.user.findUnique({
      where: { referralCode },
    });

    if (!referrer) throw new AppError('Invalid referral code', 400, 'INVALID_REFERRAL');
    if (referrer.id === newUserId) throw new AppError('Cannot refer yourself', 400);

    await prisma.user.update({
      where: { id: newUserId },
      data: { referredById: referrer.id },
    });

    // Increment referral count
    await prisma.user.update({
      where: { id: referrer.id },
      data: { referralCount: { increment: 1 } },
    });

    // Check if referrer has reached required count for reward
    const requiredCount = parseInt(process.env.REFERRAL_REQUIRED_COUNT || '5');
    const rewardAmount = parseFloat(process.env.REFERRAL_REWARD_AMOUNT || '10.00');
    const currency = process.env.REFERRAL_REWARD_CURRENCY || 'USD';

    if (referrer.referralCount + 1 >= requiredCount) {
      await prisma.user.update({
        where: { id: referrer.id },
        data: { referralEarnings: { increment: rewardAmount } },
      });

      // Create payment record
      await prisma.payment.create({
        data: {
          userId: referrer.id,
          amount: rewardAmount,
          currency,
          provider: 'SYSTEM',
          status: 'SUCCEEDED',
          type: 'REFERRAL',
          metadata: { referredUserId: newUserId, referralCount: referrer.referralCount + 1 },
        },
      });

      // Reset referral counter
      await prisma.user.update({
        where: { id: referrer.id },
        data: { referralCount: 0 },
      });

      return { rewarded: true, amount: rewardAmount, currency };
    }

    return { rewarded: false, referralsRemaining: requiredCount - (referrer.referralCount + 1) };
  }

  // --- Get referral stats ---
  async getReferralStats(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        referralCode: true,
        referralCount: true,
        referralEarnings: true,
        referrals: {
          select: {
            id: true,
            username: true,
            displayName: true,
            profilePhoto: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });

    const requiredCount = parseInt(process.env.REFERRAL_REQUIRED_COUNT || '5');
    const rewardAmount = parseFloat(process.env.REFERRAL_REWARD_AMOUNT || '10.00');

    return {
      referralCode: user?.referralCode,
      totalReferrals: user?.referralCount || 0,
      totalEarnings: user?.referralEarnings || 0,
      referralsUntilReward: Math.max(0, requiredCount - (user?.referralCount || 0)),
      rewardAmount,
      rewardCurrency: process.env.REFERRAL_REWARD_CURRENCY || 'USD',
      requiredReferrals: requiredCount,
      referredUsers: user?.referrals || [],
    };
  }

  // --- Get referral link ---
  getReferralLink(referralCode: string): string {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `${baseUrl}/register?ref=${referralCode}`;
  }
}

export const referralService = new ReferralService();