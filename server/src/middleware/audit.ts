import { Response } from 'express';
import { AuditLog } from '../models/AuditLog.js';
import { AuthRequest } from './auth.js';

export async function audit(
  req: AuthRequest,
  action: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  try {
    await AuditLog.create({
      userId: req.userId || null,
      action,
      ip: req.ip,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      meta,
    });
  } catch {
    // Audit logging must never break the request path.
  }
}

export function auditResponse(res: Response) {
  return res; // placeholder for future response hooks
}
