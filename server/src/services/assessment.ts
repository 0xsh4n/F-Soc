import { Types } from 'mongoose';
import { Question, type QuestionDoc } from '../models/Question.js';
import { Assessment } from '../models/Assessment.js';
import { Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { getSkillProfile, getWeakCategories } from './skill.js';
import { resolveWeights } from './roleWeights.js';
import { AIService } from './ai/AIService.js';
import { hashContent, shuffle, todayStr } from '../utils/helpers.js';
import {
  SECURITY_CATEGORIES,
  type SecurityCategory,
  type SecurityRole,
} from '@fsoc/shared';

/** Weighted allocation of `count` slots across categories. */
function allocate(weights: Partial<Record<SecurityCategory, number>>, count: number) {
  const entries = SECURITY_CATEGORIES.map((c) => [c, weights[c] ?? 0] as const).filter(
    ([, w]) => w > 0,
  );
  const total = entries.reduce((s, [, w]) => s + w, 0) || 1;
  const alloc = new Map<SecurityCategory, number>();
  let assigned = 0;
  for (const [c, w] of entries) {
    const n = Math.floor((w / total) * count);
    alloc.set(c, n);
    assigned += n;
  }
  // Distribute remainder to highest-weight categories.
  const ordered = [...entries].sort((a, b) => b[1] - a[1]);
  let i = 0;
  while (assigned < count && ordered.length) {
    const c = ordered[i % ordered.length][0];
    alloc.set(c, (alloc.get(c) || 0) + 1);
    assigned++;
    i++;
  }
  return alloc;
}

/**
 * Build (or return existing) today's assessment for a user.
 * Adaptive: weak categories get more slots; difficulty tracks experience +
 * per-category performance. Tries AI augmentation, always falls back to bank.
 */
export async function buildTodaysAssessment(userId: string): Promise<{ assessment: any; aiUsed: boolean }> {
  const date = todayStr();
  const existing = await Assessment.findOne({ userId, date });
  if (existing) return { assessment: existing, aiUsed: existing.source === 'ai' };

  const settings = (await Settings.findOne({ userId })) || (await Settings.create({ userId }));
  const user = await User.findById(userId);
  const role = (settings.role || user?.role || 'vapt-engineer') as SecurityRole;

  const count = settings.dailyQuestionCount || 20;
  const weights = resolveWeights(role, (settings.roleWeights || {}) as any, settings.preferredCategories as any);

  // Bias slots toward weak categories.
  const weak = await getWeakCategories(userId, 3);
  for (const c of weak) weights[c] = (weights[c] ?? 0) + 10;

  const alloc = allocate(weights, count);

  // Difficulty targeting per category.
  const profile = await getSkillProfile(userId);
  const accByCat = new Map(profile.map((p) => [p.category, p]));
  const baseDiff = settings.experienceLevel || 3;
  const bias = settings.difficultyBias || 0;

  // Avoid recently-seen questions.
  const recent = await Assessment.find({ userId }).sort({ createdAt: -1 }).limit(5).lean();
  const seen = new Set<string>();
  for (const a of recent) for (const it of a.items || []) seen.add(String(it.questionId));

  const chosen: QuestionDoc[] = [];
  const usedIds = new Set<string>();
  let aiUsed = false;

  for (const [category, slots] of alloc) {
    if (slots <= 0) continue;
    const p = accByCat.get(category);
    // Higher accuracy → nudge difficulty up; weak → keep approachable.
    let target = baseDiff + Math.round(bias * 1.5);
    if (p && p.answered >= 2) {
      if (p.accuracy >= 85) target += 1;
      else if (p.accuracy < 45) target -= 1;
    }
    target = Math.max(1, Math.min(6, target));

    const picked = await pickForCategory(userId, category, slots, target, seen, usedIds);
    for (const q of picked) {
      usedIds.add(String(q._id));
      chosen.push(q);
    }

    // AI augmentation for weak categories (best-effort, non-blocking failures).
    if (AIService.available() && weak.includes(category) && picked.length < slots) {
      const gen = await AIService.generateQuestions({
        category,
        difficulty: target,
        count: slots - picked.length,
        avoid: picked.map((q) => q.prompt),
        userId,
      });
      for (const g of gen) {
        const saved = await persistAIQuestion(userId, category, target, g);
        if (saved && !usedIds.has(String(saved._id))) {
          usedIds.add(String(saved._id));
          chosen.push(saved);
          aiUsed = true;
        }
      }
    }
  }

  // Backfill if short (dedup-aware) from any category.
  if (chosen.length < count) {
    const fill = await Question.find({
      ownerId: { $in: [null, new Types.ObjectId(userId)] },
      disabled: false,
      _id: { $nin: [...usedIds].map((id) => new Types.ObjectId(id)) },
    })
      .limit((count - chosen.length) * 3)
      .lean<QuestionDoc[]>();
    for (const q of shuffle(fill)) {
      if (chosen.length >= count) break;
      if (usedIds.has(String(q._id))) continue;
      usedIds.add(String(q._id));
      chosen.push(q as QuestionDoc);
    }
  }

  const items = shuffle(chosen)
    .slice(0, count)
    .map((q) => ({
      questionId: q._id,
      category: q.category,
      difficulty: q.difficulty,
      type: q.type,
    }));

  const assessment = await Assessment.create({
    userId,
    date,
    status: 'ready',
    items,
    source: aiUsed ? 'ai' : 'local',
  });
  return { assessment, aiUsed };
}

async function pickForCategory(
  userId: string,
  category: string,
  slots: number,
  target: number,
  seen: Set<string>,
  used: Set<string>,
): Promise<QuestionDoc[]> {
  const owner = { $in: [null, new Types.ObjectId(userId)] };
  // Prefer difficulty within +/-1 of target and not recently seen.
  const near = await Question.find({
    ownerId: owner,
    category,
    disabled: false,
    difficulty: { $gte: Math.max(1, target - 1), $lte: Math.min(6, target + 1) },
  }).lean<QuestionDoc[]>();

  const pool = shuffle(near.filter((q) => !seen.has(String(q._id)) && !used.has(String(q._id))));
  const out = pool.slice(0, slots);

  if (out.length < slots) {
    const any = await Question.find({ ownerId: owner, category, disabled: false }).lean<QuestionDoc[]>();
    for (const q of shuffle(any)) {
      if (out.length >= slots) break;
      const id = String(q._id);
      if (out.find((x) => String(x._id) === id) || used.has(id)) continue;
      out.push(q);
    }
  }
  return out;
}

async function persistAIQuestion(
  userId: string,
  category: string,
  difficulty: number,
  g: Awaited<ReturnType<typeof AIService.generateQuestions>>[number],
): Promise<QuestionDoc | null> {
  const hash = hashContent(category, g.prompt);
  const dup = await Question.findOne({ hash });
  if (dup) return dup as unknown as QuestionDoc;
  try {
    const doc = await Question.create({
      category,
      subcategory: g.subcategory || '',
      difficulty,
      type: g.type as any,
      prompt: g.prompt,
      codeBlock: g.codeBlock || '',
      codeLang: g.codeLang || '',
      options: g.options || [],
      correct: g.correct,
      explanation: g.explanation,
      mitigation: g.mitigation || '',
      realWorld: g.realWorld || '',
      cwe: g.cwe || '',
      owasp: g.owasp || '',
      tags: g.tags || [],
      source: 'AI-generated',
      aiGenerated: true,
      hash,
      ownerId: userId,
    });
    return doc as unknown as QuestionDoc;
  } catch {
    return null;
  }
}
