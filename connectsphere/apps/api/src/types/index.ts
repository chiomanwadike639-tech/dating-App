// ============================================================================
// ConnectSphere - Shared Types & Interfaces
// ============================================================================

import { Request } from 'express';

// --- JWT Payload ---
export interface JwtPayload {
  userId: string;
  email?: string;
  role: string;
  iat?: number;
  exp?: number;
}

// --- Authenticated Request ---
export interface AuthRequest extends Request {
  user?: JwtPayload & { userId: string; email?: string; role: string; tokenId?: string; iat?: number; exp?: number };
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
  body: any;
  params: Record<string, string>;
  query: Record<string, any>;
}

// --- API Response ---
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  errors?: any[];
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// --- Socket Auth ---
export interface SocketAuth {
  userId: string;
  email?: string;
  role: string;
}

// --- WebRTC Signaling ---
export interface SignalData {
  sdp: string;
  type: 'offer' | 'answer';
}

export interface IceCandidate {
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
}

// --- Notification Data ---
export interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  body?: string;
  data?: Record<string, any>;
}

// --- Upload Config ---
export interface UploadResult {
  url: string;
  thumbnailUrl?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

// --- Search Filters ---
export interface DatingSearchFilters {
  minAge?: number;
  maxAge?: number;
  gender?: string;
  country?: string;
  state?: string;
  city?: string;
  interests?: string[];
  occupation?: string;
  religion?: string;
  page?: number;
  limit?: number;
}