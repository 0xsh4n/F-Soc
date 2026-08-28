import type { QuestionDoc } from '../models/Question.js';
import type { FullQuestion, PublicQuestion } from '@fsoc/shared';

/** Strip answer/teaching payload for in-progress delivery. */
export function toPublicQuestion(q: QuestionDoc): PublicQuestion {
  return {
    id: String(q._id),
    category: q.category as any,
    subcategory: q.subcategory || undefined,
    difficulty: q.difficulty,
    type: q.type as any,
    prompt: q.prompt,
    codeBlock: q.codeBlock || undefined,
    codeLang: q.codeLang || undefined,
    options: (q.options || []).map((o) => ({ id: o.id!, text: o.text! })),
    tags: q.tags || [],
    source: q.source || 'F-SOC',
    aiGenerated: !!q.aiGenerated,
  };
}

/** Full question incl. answers — for question bank management & post-answer. */
export function toFullQuestion(q: QuestionDoc): FullQuestion {
  return {
    ...toPublicQuestion(q),
    correct: q.correct || [],
    explanation: q.explanation,
    mitigation: q.mitigation || undefined,
    realWorld: q.realWorld || undefined,
    cwe: q.cwe || undefined,
    owasp: q.owasp || undefined,
    favorite: !!q.favorite,
    disabled: !!q.disabled,
    createdAt: (q as any).createdAt?.toISOString?.(),
    updatedAt: (q as any).updatedAt?.toISOString?.(),
  };
}
