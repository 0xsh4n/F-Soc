import { Response } from 'express';
import { Types } from 'mongoose';
import { AuthRequest } from '../middleware/auth.js';
import { Question } from '../models/Question.js';
import { toFullQuestion } from '../utils/mappers.js';
import { questionCreateSchema } from '../validation/schemas.js';
import { hashContent } from '../utils/helpers.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { AIService } from '../services/ai/AIService.js';

export async function list(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const { category, difficulty, type, source, aiGenerated, favorite, search, disabled } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10)));

  const filter: Record<string, unknown> = {
    ownerId: { $in: [null, new Types.ObjectId(userId)] },
  };
  if (category) filter.category = String(category);
  if (difficulty) filter.difficulty = parseInt(String(difficulty), 10);
  if (type) filter.type = String(type);
  if (source) filter.source = String(source);
  if (aiGenerated === 'true') filter.aiGenerated = true;
  if (aiGenerated === 'false') filter.aiGenerated = false;
  if (favorite === 'true') filter.favorite = true;
  if (disabled === 'true') filter.disabled = true;
  else if (disabled === 'false') filter.disabled = false;
  if (search) filter.prompt = { $regex: String(search).slice(0, 80), $options: 'i' };

  const [docs, total] = await Promise.all([
    Question.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
    Question.countDocuments(filter),
  ]);

  res.json({
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
    questions: docs.map(toFullQuestion),
  });
}

export async function getOne(req: AuthRequest, res: Response): Promise<void> {
  const q = await Question.findById(req.params.id);
  if (!q) throw notFound('Question not found');
  res.json(toFullQuestion(q));
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  const body = questionCreateSchema.parse(req.body);
  const hash = hashContent(body.category, body.prompt);
  const dup = await Question.findOne({ hash });
  if (dup) throw badRequest('A very similar question already exists');

  const q = await Question.create({
    ...body,
    source: body.source || 'Manual',
    aiGenerated: false,
    hash,
    ownerId: req.userId, // user-authored questions are scoped to the user
  });
  res.status(201).json(toFullQuestion(q));
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  const q = await Question.findById(req.params.id);
  if (!q) throw notFound('Question not found');
  // Only owner or admin may edit; global bank editable by admin only.
  if (q.ownerId && String(q.ownerId) !== req.userId && !req.isAdmin) throw forbidden();
  if (!q.ownerId && !req.isAdmin) throw forbidden('Global bank questions are admin-only');

  const allowed = [
    'prompt', 'codeBlock', 'codeLang', 'options', 'correct', 'explanation',
    'mitigation', 'realWorld', 'cwe', 'owasp', 'tags', 'difficulty', 'category',
    'subcategory', 'type', 'favorite', 'disabled',
  ];
  for (const k of allowed) {
    if (k in req.body) (q as any)[k] = req.body[k];
  }
  q.hash = hashContent(q.category, q.prompt);
  await q.save();
  res.json(toFullQuestion(q));
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  const q = await Question.findById(req.params.id);
  if (!q) throw notFound('Question not found');
  if (q.ownerId && String(q.ownerId) !== req.userId && !req.isAdmin) throw forbidden();
  if (!q.ownerId && !req.isAdmin) throw forbidden('Global bank questions are admin-only');
  await q.deleteOne();
  res.json({ ok: true });
}

/** Toggle favorite/disabled flags (owner/admin). */
export async function patchFlags(req: AuthRequest, res: Response): Promise<void> {
  const q = await Question.findById(req.params.id);
  if (!q) throw notFound('Question not found');
  if (typeof req.body.favorite === 'boolean') q.favorite = req.body.favorite;
  if (typeof req.body.disabled === 'boolean') {
    if (!q.ownerId && !req.isAdmin) throw forbidden('Global bank questions are admin-only');
    q.disabled = req.body.disabled;
  }
  await q.save();
  res.json(toFullQuestion(q));
}

/** Regenerate a fresh AI question in the same category/difficulty. */
export async function regenerate(req: AuthRequest, res: Response): Promise<void> {
  const base = await Question.findById(req.params.id);
  if (!base) throw notFound('Question not found');
  if (!AIService.available()) throw badRequest('AI provider not configured — cannot regenerate');

  const gen = await AIService.generateQuestions({
    category: base.category,
    difficulty: base.difficulty,
    count: 1,
    avoid: [base.prompt],
    userId: req.userId,
  });
  if (!gen.length) throw badRequest('AI generation failed — try again later');

  const g = gen[0];
  const hash = hashContent(base.category, g.prompt);
  const q = await Question.create({
    category: base.category,
    subcategory: g.subcategory || base.subcategory,
    difficulty: base.difficulty,
    type: g.type,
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
    ownerId: req.userId,
  });
  res.status(201).json(toFullQuestion(q));
}

export async function stats(_req: AuthRequest, res: Response): Promise<void> {
  const byCategory = await Question.aggregate([
    { $match: { disabled: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const total = await Question.countDocuments({ disabled: false });
  const aiCount = await Question.countDocuments({ aiGenerated: true });
  res.json({ total, aiCount, byCategory });
}
