// ============================================================================
// ConnectSphere - XSS Protection Middleware
// ============================================================================

import { Request, Response, NextFunction } from 'express';
import xss from 'xss';

const xssOptions = {
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'embed'],
};

/**
 * Sanitize all string fields in an object against XSS
 */
function sanitizeValue(value: any): any {
  if (typeof value === 'string') {
    return xss(value, xssOptions);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && value !== null) {
    const sanitized: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      sanitized[key] = sanitizeValue(val);
    }
    return sanitized;
  }
  return value;
}

/**
 * XSS Protection Middleware
 * Strips HTML tags from all request body fields to prevent XSS attacks
 */
export function xssProtection(req: Request, res: Response, next: NextFunction): void {
  if (req.body) {
    req.body = sanitizeValue(req.body);
  }
  if (req.query) {
    req.query = sanitizeValue(req.query) as any;
  }
  if (req.params) {
    req.params = sanitizeValue(req.params) as any;
  }
  next();
}

/**
 * Strips HTML from specific fields only - less aggressive sanitization
 * Useful for fields that may contain safe HTML like bios
 */
export function xssSanitizeFields(...fields: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.body) {
      for (const field of fields) {
        const keys = field.split('.');
        let target: any = req.body;
        for (const key of keys) {
          if (target && typeof target === 'object' && key in target) {
            target = target[key];
          } else {
            target = undefined;
            break;
          }
        }
        if (typeof target === 'string') {
          let ref: any = req.body;
          for (let i = 0; i < keys.length - 1; i++) {
            ref = ref[keys[i]];
          }
          const lastKey = keys[keys.length - 1];
          // Use a more permissive sanitization for text content
          ref[lastKey] = xss(target, {
            whiteList: { b: [], i: [], em: [], strong: [], a: ['href'], br: [], p: [], ul: [], ol: [], li: [] },
            stripIgnoreTag: true,
          });
        }
      }
    }
    next();
  };
}