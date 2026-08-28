import { Request, Response, NextFunction } from 'express';

/**
 * Strip Mongo operator injection ($ / .) from request payloads.
 * Lightweight replacement for express-mongo-sanitize (which mutates
 * req.query, incompatible with Express 5-style getters).
 */
function scrub(obj: unknown): void {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete (obj as Record<string, unknown>)[key];
      continue;
    }
    scrub((obj as Record<string, unknown>)[key]);
  }
}

export function mongoSanitize(req: Request, _res: Response, next: NextFunction): void {
  scrub(req.body);
  scrub(req.params);
  next();
}
