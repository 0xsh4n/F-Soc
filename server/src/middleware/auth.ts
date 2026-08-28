import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../utils/errors.js';

export interface AuthRequest extends Request {
  userId?: string;
  isAdmin?: boolean;
}

export const COOKIE_NAME = 'fsoc_token';

export function signToken(userId: string, isAdmin: boolean): string {
  return jwt.sign({ sub: userId, isAdmin }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as any });
}

export function requireAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const token =
    req.cookies?.[COOKIE_NAME] ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined);

  if (!token) return next(unauthorized('Authentication required'));

  try {
    const payload = jwt.verify(token, env.jwtSecret) as { sub: string; isAdmin?: boolean };
    req.userId = payload.sub;
    req.isAdmin = !!payload.isAdmin;
    next();
  } catch {
    next(unauthorized('Session expired or invalid'));
  }
}

export function requireAdmin(req: AuthRequest, _res: Response, next: NextFunction): void {
  if (!req.isAdmin) return next(unauthorized('Admin privileges required'));
  next();
}
