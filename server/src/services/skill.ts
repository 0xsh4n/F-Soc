import { SkillProfile } from '../models/SkillProfile.js';
import { SECURITY_CATEGORIES, type SecurityCategory } from '@fsoc/shared';

export function levelFor(accuracy: number): string {
  if (accuracy >= 90) return 'Advanced';
  if (accuracy >= 75) return 'Proficient';
  if (accuracy >= 55) return 'Intermediate';
  if (accuracy >= 35) return 'Developing';
  return 'Foundation';
}

const EMA_ALPHA = 0.3;

/** Update a user's skill profile after grading one question. */
export async function updateSkill(
  userId: string,
  category: string,
  correct: boolean,
  score: number,
  timeSeconds: number,
): Promise<void> {
  const doc = await SkillProfile.findOne({ userId, category });
  if (!doc) {
    await SkillProfile.create({
      userId,
      category,
      answered: 1,
      correct: correct ? 1 : 0,
      scoreSum: score,
      totalTimeSeconds: timeSeconds,
      ema: EMA_ALPHA * score + (1 - EMA_ALPHA) * 0.5,
    });
    return;
  }
  doc.answered += 1;
  doc.correct += correct ? 1 : 0;
  doc.scoreSum += score;
  doc.totalTimeSeconds += timeSeconds;
  doc.ema = EMA_ALPHA * score + (1 - EMA_ALPHA) * doc.ema;
  await doc.save();
}

export interface SkillView {
  category: SecurityCategory;
  accuracy: number;
  level: string;
  answered: number;
  correct: number;
  avgTime: number;
}

export async function getSkillProfile(userId: string): Promise<SkillView[]> {
  const docs = await SkillProfile.find({ userId });
  const byCat = new Map(docs.map((d) => [d.category, d]));
  return SECURITY_CATEGORIES.map((category) => {
    const d = byCat.get(category);
    const answered = d?.answered || 0;
    const accuracy = answered ? Math.round(((d!.scoreSum || 0) / answered) * 100) : 0;
    return {
      category,
      accuracy,
      level: answered ? levelFor(accuracy) : 'Untested',
      answered,
      correct: d?.correct || 0,
      avgTime: answered ? Math.round((d!.totalTimeSeconds || 0) / answered) : 0,
    };
  });
}

/** Weakest tested categories (fewest strong), used to bias assessment generation. */
export async function getWeakCategories(userId: string, n = 3): Promise<SecurityCategory[]> {
  const profile = await getSkillProfile(userId);
  const tested = profile.filter((p) => p.answered >= 2);
  const pool = tested.length ? tested : profile;
  return pool
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, n)
    .map((p) => p.category);
}

export async function getOverallAccuracy(userId: string): Promise<number> {
  const docs = await SkillProfile.find({ userId });
  const answered = docs.reduce((s, d) => s + d.answered, 0);
  const scoreSum = docs.reduce((s, d) => s + d.scoreSum, 0);
  return answered ? Math.round((scoreSum / answered) * 100) : 0;
}
