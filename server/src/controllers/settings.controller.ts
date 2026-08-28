import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { settingsSchema } from '../validation/schemas.js';
import { ROLE_WEIGHTS } from '../services/roleWeights.js';
import { AIService } from '../services/ai/AIService.js';
import { env } from '../config/env.js';
import { audit } from '../middleware/audit.js';

export async function getSettings(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const settings = (await Settings.findOne({ userId })) || (await Settings.create({ userId }));
  res.json({
    settings,
    ai: {
      configured: AIService.available(),
      model: env.ai.model,
      provider: 'OpenRouter',
    },
    roleDefaults: ROLE_WEIGHTS,
  });
}

export async function updateSettings(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const body = settingsSchema.parse(req.body);
  const settings = (await Settings.findOne({ userId })) || (await Settings.create({ userId }));

  Object.assign(settings, body);
  await settings.save();

  // Keep the user's role/experience in sync for weighting.
  if (body.role || body.experienceLevel) {
    await User.updateOne(
      { _id: userId },
      { ...(body.role ? { role: body.role } : {}), ...(body.experienceLevel ? { experienceLevel: body.experienceLevel } : {}) },
    );
  }
  await audit(req, 'settings.update', body as Record<string, unknown>);
  res.json({ settings });
}
