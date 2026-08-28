import { z } from 'zod';
import { QUESTION_TYPES, SECURITY_CATEGORIES, SECURITY_ROLES } from '@fsoc/shared';

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  employeeId: z
    .string()
    .min(3)
    .max(40)
    .regex(/^[A-Za-z0-9._-]+$/, 'Employee ID may contain letters, numbers, . _ -'),
  password: z.string().min(8).max(128),
  role: z.enum(SECURITY_ROLES).optional(),
});

export const loginSchema = z.object({
  identity: z.string().min(1), // email OR employeeId
  password: z.string().min(1),
  remember: z.boolean().optional(),
});

export const answerSchema = z.object({
  questionId: z.string().min(1),
  response: z.union([z.string(), z.array(z.string())]),
  timeSeconds: z.number().min(0).max(36000).optional(),
});

export const questionCreateSchema = z.object({
  category: z.enum(SECURITY_CATEGORIES),
  subcategory: z.string().optional(),
  difficulty: z.number().int().min(1).max(6),
  type: z.enum(QUESTION_TYPES),
  prompt: z.string().min(10),
  codeBlock: z.string().optional(),
  codeLang: z.string().optional(),
  options: z.array(z.object({ id: z.string(), text: z.string() })).optional(),
  correct: z.array(z.string()).min(1),
  explanation: z.string().min(10),
  mitigation: z.string().optional(),
  realWorld: z.string().optional(),
  cwe: z.string().optional(),
  owasp: z.string().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().optional(),
});

export const settingsSchema = z.object({
  role: z.enum(SECURITY_ROLES).optional(),
  experienceLevel: z.number().int().min(1).max(6).optional(),
  dailyQuestionCount: z.number().int().min(10).max(30).optional(),
  preferredCategories: z.array(z.enum(SECURITY_CATEGORIES)).optional(),
  difficultyBias: z.number().min(-1).max(1).optional(),
  autoStart: z.boolean().optional(),
  assessmentTime: z.string().optional(),
  roleWeights: z.record(z.number()).optional(),
});
