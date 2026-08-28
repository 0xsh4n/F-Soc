import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Assessment } from '../models/Assessment.js';
import { User } from '../models/User.js';
import { getSkillProfile, getOverallAccuracy } from '../services/skill.js';
import { CATEGORY_LABELS } from '@fsoc/shared';
import { todayStr } from '../utils/helpers.js';

export async function getProgress(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const user = await User.findById(userId);

  const completed = await Assessment.find({ userId, status: 'completed' })
    .sort({ completedAt: -1 })
    .limit(60)
    .lean();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 864e5);
  const monthAgo = new Date(now.getTime() - 30 * 864e5);

  const inRange = (d: Date | undefined, since: Date) => (d ? new Date(d) >= since : false);
  const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);

  const weekly = completed.filter((a) => inRange(a.completedAt as any, weekAgo));
  const monthly = completed.filter((a) => inRange(a.completedAt as any, monthAgo));

  const totalAnswered = completed.reduce((s, a) => s + a.items.filter((i: any) => i.answered).length, 0);
  const totalSkipped = completed.reduce((s, a) => s + a.items.filter((i: any) => i.skipped).length, 0);
  const totalTime = completed.reduce((s, a) => s + (a.totalTimeSeconds || 0), 0);
  const avgResponse =
    totalAnswered > 0
      ? Math.round(
          completed.reduce(
            (s, a) => s + a.items.reduce((t: number, i: any) => t + (i.timeSeconds || 0), 0),
            0,
          ) / totalAnswered,
        )
      : 0;

  const today = completed.find((a) => a.date === todayStr());

  const heatmap = (await getSkillProfile(userId)).map((p) => ({
    category: p.category,
    label: CATEGORY_LABELS[p.category],
    accuracy: p.accuracy,
    answered: p.answered,
    level: p.level,
  }));

  res.json({
    dailyScore: today?.scorePercent ?? null,
    weeklyScore: avg(weekly.map((a) => a.scorePercent)),
    monthlyScore: avg(monthly.map((a) => a.scorePercent)),
    streak: user?.streak || 0,
    bestStreak: user?.bestStreak || 0,
    averageAccuracy: await getOverallAccuracy(userId),
    questionsAnswered: totalAnswered,
    questionsSkipped: totalSkipped,
    averageResponseSeconds: avgResponse,
    totalTimeSeconds: totalTime,
    assessmentsCompleted: completed.length,
    history: completed
      .slice(0, 30)
      .reverse()
      .map((a) => ({ date: a.date, score: a.scorePercent, correct: a.correctCount, total: a.items.length })),
    heatmap,
  });
}

export async function getSkills(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const profile = await getSkillProfile(userId);
  const withLabels = profile.map((p) => ({ ...p, label: CATEGORY_LABELS[p.category] }));

  const tested = withLabels.filter((p) => p.answered > 0);
  const topImprove = [...tested].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3);
  const strongest = [...tested].sort((a, b) => b.accuracy - a.accuracy).slice(0, 3);

  res.json({ skills: withLabels, topImprove, strongest });
}
