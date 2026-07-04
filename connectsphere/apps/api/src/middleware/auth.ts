// ============================================================================
// ConnectSphere - Authentication & Authorization Middleware
// ============================================================================

import { Response, NextFunction } from 'express';
import { verifyAccessToken, extractTokenFromHeader } from '../utils/jwt';
import { AuthRequest } from '../types';

// --- Require Authentication ---
export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. No token provided.',
      });
      return;
    }

    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      res.status(401).json({
        success: false,
        message: 'Access token expired.',
        code: 'TOKEN_EXPIRED',
      });
      return;
    }
    res.status(401).json({
      success: false,
      message: 'Invalid access token.',
      code: 'INVALID_TOKEN',
    });
  }
}

// --- Optional Authentication (for public routes that may show user-specific data) ---
export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    if (token) {
      const decoded = verifyAccessToken(token);
      req.user = decoded;
    }
  } catch {
    // Ignore invalid tokens for optional auth
  }
  next();
}

// --- Role-based Authorization ---
export function authorize(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions.',
        code: 'FORBIDDEN',
      });
      return;
    }

    next();
  };
}

// --- Admin Authorization (convenience wrapper) ---
export const adminAuth = authorize('ADMIN', 'SUPER_ADMIN');
export const superAdminAuth = authorize('SUPER_ADMIN');