import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Assessment } from '../models/Assessment.js';
import { Settings } from '../models/Settings.js';
import { AIService } from '../services/ai/AIService.js';
import { getOverallAccuracy, getWeakCategories, levelFor } from '../services/skill.js';
import { getNews, refreshNews } from '../services/news.js';
import { CATEGORY_LABELS, type DailyBriefing, type DashboardData, type SecurityCategory } from '@fsoc/shared';
import { todayStr } from '../utils/helpers.js';
import { notFound } from '../utils/errors.js';

function greetingFor(d = new Date()): string {
  const h = d.getHours();
  if (h < 12) return 'GOOD MORNING';
  if (h < 18) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export async function getDashboard(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const user = await User.findById(userId);
  if (!user) throw notFound('User not found');
  const settings = (await Settings.findOne({ userId })) || (await Settings.create({ userId }));

  const accuracy = await getOverallAccuracy(userId);
  const today = todayStr();
  const todays = await Assessment.findOne({ userId, date: today });
  const weak = await getWeakCategories(userId, 1);

  const count = settings.dailyQuestionCount || 20;
  const data: DashboardData = {
    user: {
      name: user.name,
      employeeId: user.employeeId,
      role: user.role as any,
      level: accuracy ? levelFor(accuracy) : 'Foundation',
    },
    greeting: greetingFor(),
    date: today,
    assessment: {
      status: (todays?.status as any) || 'ready',
      questionCount: todays?.items?.length || count,
      estMinutes: `${Math.round(count * 0.75)}–${Math.round(count * 1)}`,
      assessmentId: todays ? String(todays._id) : undefined,
    },
    streak: user.streak || 0,
    bestStreak: user.bestStreak || 0,
    accuracy,
    securityLevel: accuracy ? levelFor(accuracy) : 'Foundation',
    focus: weak.length
      ? { category: weak[0], reason: `Recent accuracy in ${CATEGORY_LABELS[weak[0]]} needs reinforcement.` }
      : null,
    aiStatus: AIService.available() ? 'online' : 'fallback',
  };
  res.json(data);
}

export async function getBriefing(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  await refreshNews().catch(() => {});
  const news = await getNews(6);
  const weak = await getWeakCategories(userId, 1);

  const items = news.slice(0, 5).map((n, i) => ({
    tag:
      n.severity === 'Actively Exploited'
        ? 'ACTIVELY EXPLOITED'
        : ['CRITICAL VULNERABILITY', 'APPSEC UPDATE', 'TOOL UPDATE', 'ATTACK TECHNIQUE', 'DEFENSIVE UPDATE'][i] ||
          'INTEL',
    title: n.title,
    technology: n.technology || undefined,
    impact: n.severity || undefined,
    why: n.why || 'Relevant to current security posture.',
  }));

  const focusCat = (weak[0] as SecurityCategory) || null;
  const briefing: DailyBriefing = {
    date: todayStr(),
    items,
    focus: focusCat
      ? {
          category: focusCat,
          label: CATEGORY_LABELS[focusCat],
          reason: `Prioritized because recent ${CATEGORY_LABELS[focusCat]} performance is below target.`,
        }
      : null,
  };
  res.json(briefing);
}
