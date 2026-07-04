// ============================================================================
// ConnectSphere - Matching Engine Algorithm
// ============================================================================
// Scoring Algorithm:
//   Interest Match: 40%
//   Location Match: 25%
//   Age Compatibility: 20%
//   Activity Score: 10%
//   Profile Completion: 5%

import { prisma } from '../config/database';

interface CandidateScore {
  userId: string;
  score: number;
  matchReasons: string[];
}

export class MatchingEngine {
  // --- Get potential matches for a user ---
  async getCandidates(
    userId: string,
    filters?: {
      minAge?: number;
      maxAge?: number;
      gender?: string;
      country?: string;
      state?: string;
      city?: string;
      interests?: string[];
      occupation?: string;
      limit?: number;
    }
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { datingProfile: true, blocksMade: true },
    });

    if (!user || !user.datingProfile) {
      throw new Error('Dating profile not found');
    }

    const profile = user.datingProfile;
    const blockedIds = user.blocksMade.map((b) => b.blockedId);

    // Users who blocked this user
    const blockedBy = await prisma.block.findMany({
      where: { blockedId: userId },
      select: { blockerId: true },
    });
    const blockerIds = blockedBy.map((b) => b.blockerId);

    // Users already swiped
    const swipedIds = await prisma.swipe.findMany({
      where: { swiperId: userId },
      select: { swipedUserId: true },
    });
    const alreadySwiped = swipedIds.map((s) => s.swipedUserId);

    // Exclude all unwanted users
    const excludeIds = [...new Set([...blockedIds, ...blockerIds, ...alreadySwiped, userId])];

    // Build query filters
    const ageFilter: any = {};
    const minAge = filters?.minAge || profile.minAgePreference;
    const maxAge = filters?.maxAge || profile.maxAgePreference;
    if (minAge) ageFilter.gte = minAge;
    if (maxAge) ageFilter.lte = maxAge;

    const genderFilter = filters?.gender || profile.interestedIn;

    // Find candidates
    const candidates = await prisma.datingProfile.findMany({
      where: {
        userId: { notIn: excludeIds },
        isHidden: false,
        age: Object.keys(ageFilter).length > 0 ? ageFilter : undefined,
        gender: genderFilter.length > 0 ? { in: genderFilter } : undefined,
        country: filters?.country || undefined,
        state: filters?.state || undefined,
        city: filters?.city || undefined,
        interests: filters?.interests ? { hasSome: filters.interests } : undefined,
        occupation: filters?.occupation || undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            profilePhoto: true,
          },
        },
        photos: { take: 5, orderBy: { orderIndex: 'asc' } },
      },
      take: filters?.limit || 20,
      orderBy: { activityScore: 'desc' },
    });

    // Score each candidate
    const scored: CandidateScore[] = candidates.map((candidate) => {
      const score = this.calculateScore(profile, candidate);
      return {
        userId: candidate.userId,
        score: score.total,
        matchReasons: score.reasons,
      };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Attach user data to scored results
    const result = scored.map((s) => {
      const candidate = candidates.find((c) => c.userId === s.userId)!;
      return {
        ...candidate,
        matchScore: s.score,
        matchReasons: s.matchReasons,
      };
    });

    return result;
  }

  // --- Calculate compatibility score between two users ---
  private calculateScore(
    userProfile: any,
    candidateProfile: any
  ): { total: number; reasons: string[] } {
    const reasons: string[] = [];
    let score = 0;

    // 1. Interest Matching (40%)
    const userInterests = userProfile.interests || [];
    const candidateInterests = candidateProfile.interests || [];
    if (userInterests.length > 0 && candidateInterests.length > 0) {
      const sharedInterests = userInterests.filter((i: string) =>
        candidateInterests.includes(i)
      );
      const interestScore =
        (sharedInterests.length / Math.max(userInterests.length, candidateInterests.length)) *
        40;
      score += interestScore;
      if (sharedInterests.length > 0) {
        reasons.push(`${sharedInterests.length} shared interests`);
      }
    } else {
      score += 20; // Neutral score if no interests set
    }

    // 2. Location Matching (25%)
    if (
      userProfile.city &&
      candidateProfile.city &&
      userProfile.city.toLowerCase() === candidateProfile.city.toLowerCase()
    ) {
      score += 25;
      reasons.push('Same city');
    } else if (
      userProfile.state &&
      candidateProfile.state &&
      userProfile.state.toLowerCase() === candidateProfile.state.toLowerCase()
    ) {
      score += 17;
      reasons.push('Same state');
    } else if (
      userProfile.country &&
      candidateProfile.country &&
      userProfile.country.toLowerCase() === candidateProfile.country.toLowerCase()
    ) {
      score += 10;
      reasons.push('Same country');
    } else {
      score += 2;
    }

    // 3. Age Compatibility (20%)
    if (userProfile.age && candidateProfile.age) {
      const ageDiff = Math.abs(userProfile.age - candidateProfile.age);
      const ageScore = Math.max(0, 20 - ageDiff * 2);
      score += ageScore;
      if (ageDiff <= 3) {
        reasons.push('Close in age');
      }
    } else {
      score += 10;
    }

    // 4. Activity Score (10%)
    const activityScore = (candidateProfile.activityScore || 0) * 10;
    score += Math.min(activityScore, 10);

    // 5. Profile Completion (5%)
    const completionScore = (candidateProfile.completionScore || 0) * 0.05;
    score += completionScore;

    return {
      total: Math.round(score * 100) / 100,
      reasons,
    };
  }

  // --- Create match when mutual swipe detected ---
  async processSwipe(swiperId: string, swipedUserId: string, direction: string) {
    // Record the swipe
    await prisma.swipe.create({
      data: {
        swiperId,
        swipedUserId,
        direction: direction as any,
      },
    });

    // If RIGHT or SUPER_LIKE, check if other user already swiped right
    if (direction === 'RIGHT' || direction === 'SUPER_LIKE') {
      const mutualSwipe = await prisma.swipe.findFirst({
        where: {
          swiperId: swipedUserId,
          swipedUserId: swiperId,
          direction: { in: ['RIGHT', 'SUPER_LIKE'] },
        },
      });

      if (mutualSwipe) {
        // Create match
        const match = await prisma.match.create({
          data: {
            user1Id: swiperId,
            user2Id: swipedUserId,
            matchedBy: direction === 'SUPER_LIKE' ? 'super_like' : 'right',
          },
        });

        // Create conversation
        const conversation = await prisma.conversation.create({
          data: {
            type: 'DATING',
            participants: {
              create: [
                { userId: swiperId, role: 'MEMBER' },
                { userId: swipedUserId, role: 'MEMBER' },
              ],
            },
          },
        });

        return { matched: true, match, conversationId: conversation.id };
      }
    }

    return { matched: false };
  }

  // --- Calculate profile completion score ---
  calculateCompletionScore(profile: any): number {
    let score = 0;
    const fields = [
      { key: 'bio', weight: 15 },
      { key: 'age', weight: 10 },
      { key: 'gender', weight: 5 },
      { key: 'country', weight: 5 },
      { key: 'state', weight: 5 },
      { key: 'city', weight: 5 },
      { key: 'occupation', weight: 10 },
      { key: 'education', weight: 10 },
      { key: 'religion', weight: 5 },
    ];

    for (const field of fields) {
      if (profile[field.key]) {
        score += field.weight;
      }
    }

    // Photos (up to 25 points)
    const photoScore = Math.min((profile.photos?.length || 0) * 5, 25);
    score += photoScore;

    // Interests (up to 5 points)
    const interestScore = Math.min((profile.interests?.length || 0) * 1, 5);
    score += interestScore;

    return Math.min(score, 100);
  }
}

export const matchingEngine = new MatchingEngine();