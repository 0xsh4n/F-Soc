import type { QuestionDoc } from '../models/Question.js';
import { normalize } from '../utils/helpers.js';
import { AIService } from './ai/AIService.js';

export interface GradeResult {
  correct: boolean;
  score: number; // 0..1
  aiEvaluation?: {
    score: number;
    strong: string[];
    missing: string[];
    seniorExplanation: string;
  } | null;
}

const AUTO_TYPES = ['mcq', 'multi', 'truefalse', 'scenario', 'http-analysis', 'log-analysis', 'code-review'];

/** Grade a user response for a question. Short answers use AI when available. */
export async function gradeAnswer(
  q: QuestionDoc,
  response: string | string[],
  userId?: string,
): Promise<GradeResult> {
  const correctSet = new Set((q.correct || []).map((c) => c.toLowerCase()));

  // Ranking: order must match exactly
  if (q.type === 'ranking') {
    const arr = Array.isArray(response) ? response : [];
    const exact =
      arr.length === q.correct.length &&
      arr.every((v, i) => String(v).toLowerCase() === String(q.correct[i]).toLowerCase());
    return { correct: exact, score: exact ? 1 : 0 };
  }

  // Option-based questions
  if (AUTO_TYPES.includes(q.type)) {
    const chosen = (Array.isArray(response) ? response : [response])
      .filter(Boolean)
      .map((v) => String(v).toLowerCase());

    if (q.type === 'multi') {
      // Partial credit: Jaccard-style over correct set
      const chosenSet = new Set(chosen);
      const inter = [...chosenSet].filter((c) => correctSet.has(c)).length;
      const wrong = [...chosenSet].filter((c) => !correctSet.has(c)).length;
      const raw = (inter - wrong) / correctSet.size;
      const score = Math.max(0, Math.min(1, raw));
      return { correct: score === 1, score };
    }

    const ok = chosen.length === 1 && correctSet.has(chosen[0]);
    return { correct: ok, score: ok ? 1 : 0 };
  }

  // Short answer — keyword baseline + optional AI evaluation
  if (q.type === 'short') {
    const text = normalize(Array.isArray(response) ? response.join(' ') : String(response || ''));
    const keywords = (q.correct || []).map((k) => normalize(k)).filter(Boolean);
    const hits = keywords.filter((k) => k && text.includes(k)).length;
    const keywordScore = keywords.length ? hits / keywords.length : 0;

    const ai = await AIService.analyzeAnswer({
      question: q.prompt,
      expected: [q.explanation, ...(q.correct || [])].join(' | '),
      answer: String(Array.isArray(response) ? response.join(' ') : response || ''),
      userId,
    });

    if (ai) {
      const score = Math.max(0, Math.min(1, ai.score / 10));
      return {
        correct: score >= 0.6,
        score,
        aiEvaluation: ai,
      };
    }
    return { correct: keywordScore >= 0.5, score: keywordScore, aiEvaluation: null };
  }

  return { correct: false, score: 0 };
}
