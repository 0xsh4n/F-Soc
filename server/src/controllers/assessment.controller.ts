import { Response } from 'express';
import { Types } from 'mongoose';
import { AuthRequest } from '../middleware/auth.js';
import { Assessment } from '../models/Assessment.js';
import { Question } from '../models/Question.js';
import { User } from '../models/User.js';
import { buildTodaysAssessment } from '../services/assessment.js';
import { gradeAnswer } from '../services/scoring.js';
import { getSkillProfile, levelFor, updateSkill } from '../services/skill.js';
import { AIService } from '../services/ai/AIService.js';
import { toPublicQuestion } from '../utils/mappers.js';
import { answerSchema } from '../validation/schemas.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { audit } from '../middleware/audit.js';
import { todayStr } from '../utils/helpers.js';
import { CATEGORY_LABELS, type AnswerResult, type AssessmentSummary, type SecurityCategory } from '@fsoc/shared';

/** Returns today's assessment with ordered public questions (no answers). */
export async function getToday(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const { assessment, aiUsed } = await buildTodaysAssessment(userId);

  const ids = assessment.items.map((i: any) => i.questionId);
  const questions = await Question.find({ _id: { $in: ids } });
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  const ordered = assessment.items
    .map((it: any) => qMap.get(String(it.questionId)))
    .filter(Boolean)
    .map((q: any) => ({
      ...toPublicQuestion(q),
      answered: assessment.items.find((i: any) => String(i.questionId) === String(q._id))?.answered || false,
    }));

  res.json({
    assessmentId: String(assessment._id),
    date: assessment.date,
    status: assessment.status,
    total: ordered.length,
    aiUsed,
    aiStatus: AIService.available() ? 'online' : 'fallback',
    questions: ordered,
  });
}

export async function start(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const { assessment } = await buildTodaysAssessment(userId);
  if (assessment.status === 'ready') {
    assessment.status = 'in-progress';
    assessment.startedAt = new Date();
    await assessment.save();
  }
  await audit(req, 'assessment.start', { assessmentId: String(assessment._id) });
  res.json({ assessmentId: String(assessment._id), status: assessment.status });
}

export async function answer(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const { id } = req.params;
  const body = answerSchema.parse(req.body);

  const assessment = await Assessment.findById(id);
  if (!assessment) throw notFound('Assessment not found');
  if (String(assessment.userId) !== userId) throw forbidden();
  if (assessment.status === 'completed') throw badRequest('Assessment already completed');

  const item = assessment.items.find((i) => String(i.questionId) === body.questionId);
  if (!item) throw badRequest('Question not part of this assessment');

  const question = await Question.findById(body.questionId);
  if (!question) throw notFound('Question not found');

  const grade = await gradeAnswer(question, body.response, userId);

  const wasAnswered = item.answered;
  item.answered = true;
  item.skipped = false;
  item.response = body.response as any;
  item.correct = grade.correct;
  item.score = grade.score;
  item.timeSeconds = body.timeSeconds || 0;
  item.aiEvaluation = grade.aiEvaluation || null;
  if (assessment.status === 'ready') {
    assessment.status = 'in-progress';
    assessment.startedAt = new Date();
  }
  await assessment.save();

  // Only update skill profile the first time this item is answered.
  if (!wasAnswered) {
    await updateSkill(userId, question.category, grade.correct, grade.score, body.timeSeconds || 0);
  }

  const result: AnswerResult = {
    correct: grade.correct,
    score: grade.score,
    correctOptionIds: question.correct,
    explanation: question.explanation,
    mitigation: question.mitigation || undefined,
    realWorld: question.realWorld || undefined,
    cwe: question.cwe || undefined,
    owasp: question.owasp || undefined,
    aiEvaluation: grade.aiEvaluation || undefined,
  };
  res.json(result);
}

export async function complete(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const { id } = req.params;

  const assessment = await Assessment.findById(id);
  if (!assessment) throw notFound('Assessment not found');
  if (String(assessment.userId) !== userId) throw forbidden();

  const answered = assessment.items.filter((i) => i.answered);
  const correctCount = answered.filter((i) => i.correct).length;
  const scoreSum = assessment.items.reduce((s, i) => s + (i.score || 0), 0);
  const total = assessment.items.length;
  const scorePercent = total ? Math.round((scoreSum / total) * 100) : 0;
  const timeSeconds = assessment.items.reduce((s, i) => s + (i.timeSeconds || 0), 0);

  const alreadyCompleted = assessment.status === 'completed';
  assessment.status = 'completed';
  assessment.completedAt = new Date();
  assessment.correctCount = correctCount;
  assessment.scorePercent = scorePercent;
  assessment.totalTimeSeconds = timeSeconds;

  // Streak handling — only advance once per day on first completion.
  if (!alreadyCompleted) {
    const user = await User.findById(userId);
    if (user) {
      const today = todayStr();
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yesterday = todayStr(y);
      if (user.lastAssessmentDate === today) {
        // no-op, already counted today
      } else if (user.lastAssessmentDate === yesterday) {
        user.streak = (user.streak || 0) + 1;
      } else {
        user.streak = 1;
      }
      user.bestStreak = Math.max(user.bestStreak || 0, user.streak);
      user.lastAssessmentDate = today;
      await user.save();
    }
  }

  // Per-category accuracy within this assessment.
  const catAgg = new Map<string, { sum: number; n: number }>();
  for (const it of assessment.items) {
    const c = it.category || 'unknown';
    const a = catAgg.get(c) || { sum: 0, n: 0 };
    a.sum += it.score || 0;
    a.n += 1;
    catAgg.set(c, a);
  }
  const catAcc = [...catAgg.entries()]
    .map(([category, v]) => ({ category: category as SecurityCategory, accuracy: Math.round((v.sum / v.n) * 100) }))
    .sort((a, b) => b.accuracy - a.accuracy);

  const strongest = catAcc.slice(0, 3);
  const weakest = [...catAcc].reverse().slice(0, 3);
  const reviewQuestionIds = assessment.items
    .filter((i) => !i.correct)
    .map((i) => String(i.questionId));

  // AI summary (falls back to a deterministic template).
  let aiSummary =
    (await AIService.generateAssessmentSummary(
      `Score ${scorePercent}%, ${correctCount}/${total} correct. ` +
        `Strong: ${strongest.map((s) => CATEGORY_LABELS[s.category]).join(', ')}. ` +
        `Weak: ${weakest.map((s) => CATEGORY_LABELS[s.category]).join(', ')}.`,
    )) || '';
  if (!aiSummary) {
    const s = strongest[0] ? CATEGORY_LABELS[strongest[0].category] : 'several areas';
    const w = weakest[0] ? CATEGORY_LABELS[weakest[0].category] : 'a few areas';
    aiSummary = `You scored ${scorePercent}% (${correctCount}/${total}). Your reasoning in ${s} is strong, while ${w} remains inconsistent — focus your next session there.`;
  }
  assessment.aiSummary = aiSummary;
  await assessment.save();
  await audit(req, 'assessment.complete', { assessmentId: id, scorePercent });

  const summary: AssessmentSummary = {
    assessmentId: id,
    scorePercent,
    correct: correctCount,
    total,
    timeSeconds,
    performance: levelFor(scorePercent),
    strongest,
    weakest,
    reviewQuestionIds,
    aiSummary,
  };
  res.json(summary);
}

/** Full assessment detail incl. answers/explanations — for review. */
export async function getOne(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const assessment = await Assessment.findById(req.params.id).lean();
  if (!assessment) throw notFound('Assessment not found');
  if (String(assessment.userId) !== userId) throw forbidden();

  const ids = assessment.items.map((i: any) => i.questionId);
  const questions = await Question.find({ _id: { $in: ids } }).lean();
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  const items = assessment.items.map((it: any) => {
    const q = qMap.get(String(it.questionId));
    return {
      question: q
        ? {
            id: String(q._id),
            category: q.category,
            difficulty: q.difficulty,
            type: q.type,
            prompt: q.prompt,
            codeBlock: q.codeBlock,
            codeLang: q.codeLang,
            options: q.options,
            correct: q.correct,
            explanation: q.explanation,
            mitigation: q.mitigation,
            realWorld: q.realWorld,
            cwe: q.cwe,
            owasp: q.owasp,
          }
        : null,
      answered: it.answered,
      correct: it.correct,
      score: it.score,
      response: it.response,
      aiEvaluation: it.aiEvaluation,
    };
  });

  res.json({
    assessmentId: String(assessment._id),
    date: assessment.date,
    status: assessment.status,
    scorePercent: assessment.scorePercent,
    aiSummary: assessment.aiSummary,
    items,
  });
}
