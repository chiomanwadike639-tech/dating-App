// ============================================================================
// ConnectSphere - Dating Profile Controller
// ============================================================================

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { datingService } from '../services/datingService';
import { uploadService } from '../services/uploadService';

export class DatingProfileController {
  // --- Create dating profile ---
  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await datingService.createProfile(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }

  // --- Update dating profile ---
  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await datingService.updateProfile(req.user!.userId, req.body);
      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }

  // --- Get my dating profile ---
  async getMine(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await datingService.getProfile(req.user!.userId);
      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }

  // --- Get public profile by username ---
  async getByUsername(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const profile = await datingService.getPublicProfile(req.params.username, req.user?.userId);
      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }

  // --- Upload photos ---
  async uploadPhotos(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.files || !Array.isArray(req.files)) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }
      const uploaded: any[] = [];
      for (const file of req.files) {
        const { url, thumbnailUrl } = await uploadService.processImage(file.path, { width: 800, height: 800 });
        const photo = await datingService.uploadPhoto(req.user!.userId, url, uploaded.length === 0);
        uploaded.push({ ...photo, thumbnailUrl });
      }
      res.json({ success: true, data: uploaded });
    } catch (error) {
      next(error);
    }
  }

  // --- Delete photo ---
  async deletePhoto(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await datingService.deletePhoto(req.params.photoId, req.user!.userId);
      res.json({ success: true, message: 'Photo deleted' });
    } catch (error) {
      next(error);
    }
  }

  // --- Set primary photo ---
  async setPrimaryPhoto(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await datingService.setPrimaryPhoto(req.params.photoId, req.user!.userId);
      res.json({ success: true, message: 'Primary photo updated' });
    } catch (error) {
      next(error);
    }
  }

  // --- Toggle hidden ---
  async toggleHidden(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await datingService.toggleHidden(req.user!.userId);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // --- Report user ---
  async report(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { reportedId, reason, description } = req.body;
      const report = await datingService.reportUser(req.user!.userId, reportedId, reason, description);
      res.json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }

  // --- Block user ---
  async block(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await datingService.blockUser(req.user!.userId, req.params.userId);
      res.json({ success: true, message: 'User blocked' });
    } catch (error) {
      next(error);
    }
  }

  // --- Unblock user ---
  async unblock(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await datingService.unblockUser(req.user!.userId, req.params.userId);
      res.json({ success: true, message: 'User unblocked' });
    } catch (error) {
      next(error);
    }
  }
}

export const datingProfileController = new DatingProfileController();