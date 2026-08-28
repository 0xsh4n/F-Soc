import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as assessment from '../controllers/assessment.controller.js';
import * as questions from '../controllers/questions.controller.js';
import * as progress from '../controllers/progress.controller.js';
import * as news from '../controllers/news.controller.js';
import * as settings from '../controllers/settings.controller.js';
import * as ai from '../controllers/ai.controller.js';

const wrap =
  (fn: (...a: any[]) => Promise<unknown>) =>
  (req: any, res: any, next: any) =>
    fn(req, res, next).catch(next);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts — slow down.' },
});

const aiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

export const router = Router();

// ── Auth ──
router.post('/auth/register', authLimiter, wrap(auth.register));
router.post('/auth/login', authLimiter, wrap(auth.login));
router.post('/auth/logout', requireAuth, wrap(auth.logout));
router.get('/auth/me', requireAuth, wrap(auth.me));

// ── Dashboard ──
router.get('/dashboard', requireAuth, wrap(dashboard.getDashboard));
router.get('/dashboard/briefing', requireAuth, wrap(dashboard.getBriefing));

// ── Assessment ──
router.get('/assessment/today', requireAuth, wrap(assessment.getToday));
router.post('/assessment/start', requireAuth, wrap(assessment.start));
router.post('/assessment/:id/answer', requireAuth, wrap(assessment.answer));
router.post('/assessment/:id/complete', requireAuth, wrap(assessment.complete));
router.get('/assessment/:id', requireAuth, wrap(assessment.getOne));

// ── Question bank ──
router.get('/questions', requireAuth, wrap(questions.list));
router.get('/questions/stats', requireAuth, wrap(questions.stats));
router.get('/questions/:id', requireAuth, wrap(questions.getOne));
router.post('/questions', requireAuth, wrap(questions.create));
router.put('/questions/:id', requireAuth, wrap(questions.update));
router.patch('/questions/:id/flags', requireAuth, wrap(questions.patchFlags));
router.post('/questions/:id/regenerate', requireAuth, aiLimiter, wrap(questions.regenerate));
router.delete('/questions/:id', requireAuth, wrap(questions.remove));

// ── Progress & skills ──
router.get('/progress', requireAuth, wrap(progress.getProgress));
router.get('/skills', requireAuth, wrap(progress.getSkills));

// ── News / threat intel ──
router.get('/news', requireAuth, wrap(news.listNews));

// ── Settings ──
router.get('/settings', requireAuth, wrap(settings.getSettings));
router.put('/settings', requireAuth, wrap(settings.updateSettings));

// ── AI ──
router.post('/ai/generate', requireAuth, aiLimiter, wrap(ai.generate));
router.post('/ai/evaluate', requireAuth, aiLimiter, wrap(ai.evaluate));
