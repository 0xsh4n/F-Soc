import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth.js';
import { AIService } from '../services/ai/AIService.js';
import { Question } from '../models/Question.js';
import { toFullQuestion } from '../utils/mappers.js';
import { hashContent } from '../utils/helpers.js';
import { SECURITY_CATEGORIES } from '@fsoc/shared';
import { badRequest } from '../utils/errors.js';

const genSchema = z.object({
  category: z.enum(SECURITY_CATEGORIES),
  difficulty: z.number().int().min(1).max(6).default(3),
  count: z.number().int().min(1).max(5).default(1),
  save: z.boolean().default(true),
});

export async function generate(req: AuthRequest, res: Response): Promise<void> {
  const body = genSchema.parse(req.body);
  if (!AIService.available()) throw badRequest('AI provider not configured (set OPENROUTER_API_KEY)');

  const gen = await AIService.generateQuestions({
    category: body.category,
    difficulty: body.difficulty,
    count: body.count,
    userId: req.userId,
  });
  if (!gen.length) throw badRequest('AI generation failed or returned no valid questions');

  if (!body.save) {
    res.json({ generated: gen, saved: false });
    return;
  }

  const saved = [];
  for (const g of gen) {
    const hash = hashContent(body.category, g.prompt);
    if (await Question.findOne({ hash })) continue;
    const q = await Question.create({
      category: body.category,
      subcategory: g.subcategory || '',
      difficulty: body.difficulty,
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
    saved.push(toFullQuestion(q));
  }
  res.status(201).json({ saved: true, questions: saved });
}

const evalSchema = z.object({
  question: z.string().min(5),
  expected: z.string().default(''),
  answer: z.string().min(1),
});

export async function evaluate(req: AuthRequest, res: Response): Promise<void> {
  const body = evalSchema.parse(req.body);
  const result = await AIService.analyzeAnswer({
    question: body.question,
    expected: body.expected,
    answer: body.answer,
    userId: req.userId,
  });
  if (!result) throw badRequest('AI evaluation unavailable');
  res.json(result);
}
