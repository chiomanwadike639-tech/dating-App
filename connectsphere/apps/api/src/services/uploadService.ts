// ============================================================================
// ConnectSphere - Upload Service
// ============================================================================

import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

const UPLOAD_BASE = path.join(__dirname, '../../public/uploads');

export class UploadService {
  /**
   * Process and resize an uploaded image
   */
  async processImage(filePath: string, options?: { width?: number; height?: number; quality?: number }): Promise<{ url: string; thumbnailUrl: string }> {
    const filename = path.basename(filePath);
    const dir = path.dirname(filePath);
    const ext = path.extname(filename);
    const name = path.basename(filename, ext);

    // Generate thumbnail
    const thumbnailName = `${name}_thumb${ext}`;
    const thumbnailPath = path.join(dir, thumbnailName);

    await sharp(filePath)
      .resize(options?.width || 400, options?.height || 400, { fit: 'cover', position: 'center' })
      .jpeg({ quality: options?.quality || 80 })
      .toFile(thumbnailPath);

    const relativePath = path.relative(UPLOAD_BASE, filePath).replace(/\\/g, '/');
    const relativeThumb = path.relative(UPLOAD_BASE, thumbnailPath).replace(/\\/g, '/');

    return {
      url: `/uploads/${relativePath}`,
      thumbnailUrl: `/uploads/${relativeThumb}`,
    };
  }

  /**
   * Delete a file from the uploads directory
   */
  async deleteFile(urlPath: string): Promise<void> {
    const filePath = path.join(UPLOAD_BASE, urlPath.replace('/uploads/', ''));
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      // Also try to delete thumbnail
      const ext = path.extname(filePath);
      const base = filePath.replace(ext, '');
      const thumbPath = `${base}_thumb${ext}`;
      if (fs.existsSync(thumbPath)) {
        fs.unlinkSync(thumbPath);
      }
    } catch (error) {
      console.error('[UploadService] Failed to delete file:', error);
    }
  }

  /**
   * Get the absolute path for a relative upload URL
   */
  getAbsolutePath(urlPath: string): string {
    return path.join(UPLOAD_BASE, urlPath.replace('/uploads/', ''));
  }

  /**
   * Check if a file exists
   */
  fileExists(urlPath: string): boolean {
    return fs.existsSync(this.getAbsolutePath(urlPath));
  }

  /**
   * Ensure upload directories exist
   */
  ensureDirectories(): void {
    const dirs = ['images', 'videos', 'audio', 'other'];
    for (const dir of dirs) {
      const fullPath = path.join(UPLOAD_BASE, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    }
  }

  /**
   * Generate a unique filename
   */
  generateFilename(originalName: string): string {
    const ext = path.extname(originalName).toLowerCase();
    return `${uuidv4()}${ext}`;
  }
}

export const uploadService = new UploadService();