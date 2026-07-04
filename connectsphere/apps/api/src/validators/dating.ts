// ============================================================================
// ConnectSphere - Dating Validation Schemas
// ============================================================================

import { z } from 'zod';

export const createDatingProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']).optional(),
  interestedIn: z.array(z.enum(['MALE', 'FEMALE', 'OTHER'])).optional(),
  country: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  occupation: z.string().max(100).optional(),
  education: z.string().max(200).optional(),
  religion: z.string().max(100).optional(),
  interests: z.array(z.string().max(50)).max(20).optional(),
  minAgePreference: z.number().min(18).max(100).optional(),
  maxAgePreference: z.number().min(18).max(100).optional(),
  maxDistanceKm: z.number().min(1).max(1000).optional(),
});

export const updateDatingProfileSchema = createDatingProfileSchema;

export const swipeSchema = z.object({
  swipedUserId: z.string().min(1, 'Target user ID is required'),
  direction: z.enum(['LEFT', 'RIGHT', 'SUPER_LIKE']),
});

export const reportSchema = z.object({
  reportedId: z.string().min(1, 'Reported user ID is required'),
  reason: z.enum([
    'FAKE_PROFILE', 'INAPPROPRIATE_CONTENT', 'HARASSMENT',
    'SPAM', 'UNDERAGE', 'IMPERSONATION', 'SCAM', 'OTHER',
  ]),
  description: z.string().max(500).optional(),
});

export const blockSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
});

export const searchFiltersSchema = z.object({
  minAge: z.number().min(18).max(100).optional(),
  maxAge: z.number().min(18).max(100).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']).optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  interests: z.array(z.string()).optional(),
  occupation: z.string().optional(),
  religion: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(50).default(20),
});