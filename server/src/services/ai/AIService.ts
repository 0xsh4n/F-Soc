import { z } from 'zod';
import { env, aiEnabled } from '../../config/env.js';
import { AIRequest } from '../../models/AIRequest.js';
import { OpenRouterProvider } from './providers/openrouter.js';
import { evaluatePrompt, explanationPrompt, questionGenPrompt } from './prompts.js';

const provider = new OpenRouterProvider();

const genSchema = z.object({
  questions: z
    .array(
      z.object({
        type: z.string(),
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
        subcategory: z.string().optional(),
      }),
    )
    .min(1),
});

const evalSchema = z.object({
  score: z.number().min(0).max(10),
  strong: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  seniorExplanation: z.string().default(''),
});

export interface GeneratedQuestion {
  type: string;
  prompt: string;
  codeBlock?: string;
  codeLang?: string;
  options?: { id: string; text: string }[];
  correct: string[];
  explanation: string;
  mitigation?: string;
  realWorld?: string;
  cwe?: string;
  owasp?: string;
  tags?: string[];
  subcategory?: string;
}

function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : raw;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in AI response');
  return JSON.parse(candidate.slice(start, end + 1));
}

async function record(op: string, ok: boolean, latencyMs: number, error = '', userId?: string) {
  try {
    await AIRequest.create({
      userId: userId || null,
      operation: op,
      model: env.ai.model,
      ok,
      fallbackUsed: !ok,
      latencyMs,
      error: error.slice(0, 300),
    });
  } catch {
    /* telemetry is best-effort */
  }
}

export class AIService {
  static available(): boolean {
    return aiEnabled();
  }

  /** Generate questions. Returns [] on failure so callers fall back to the local bank. */
  static async generateQuestions(params: {
    category: string;
    difficulty: number;
    count: number;
    avoid?: string[];
    userId?: string;
  }): Promise<GeneratedQuestion[]> {
    if (!aiEnabled()) return [];
    const started = Date.now();
    try {
      const raw = await provider.chat(
        [
          { role: 'system', content: 'Return only valid JSON.' },
          {
            role: 'user',
            content: questionGenPrompt({
              category: params.category,
              difficulty: params.difficulty,
              count: params.count,
              avoid: params.avoid || [],
            }),
          },
        ],
        { json: true, temperature: 0.8, maxTokens: 1800 },
      );
      const parsed = genSchema.parse(extractJson(raw));
      await record('generateQuestions', true, Date.now() - started, '', params.userId);
      return parsed.questions;
    } catch (err) {
      await record('generateQuestions', false, Date.now() - started, (err as Error).message, params.userId);
      return [];
    }
  }

  /** Analyze/score a free-text answer. Returns null on failure. */
  static async analyzeAnswer(params: {
    question: string;
    expected: string;
    answer: string;
    userId?: string;
  }): Promise<z.infer<typeof evalSchema> | null> {
    if (!aiEnabled()) return null;
    const started = Date.now();
    try {
      const raw = await provider.chat(
        [
          { role: 'system', content: 'Return only valid JSON.' },
          { role: 'user', content: evaluatePrompt(params.question, params.expected, params.answer) },
        ],
        { json: true, temperature: 0.2 },
      );
      const parsed = evalSchema.parse(extractJson(raw));
      await record('analyzeAnswer', true, Date.now() - started, '', params.userId);
      return parsed;
    } catch (err) {
      await record('analyzeAnswer', false, Date.now() - started, (err as Error).message, params.userId);
      return null;
    }
  }

  static async generateExplanation(question: string, correct: string): Promise<string | null> {
    if (!aiEnabled()) return null;
    const started = Date.now();
    try {
      const raw = await provider.chat(
        [{ role: 'user', content: explanationPrompt(question, correct) }],
        { temperature: 0.3, maxTokens: 400 },
      );
      await record('generateExplanation', true, Date.now() - started);
      return raw.trim();
    } catch (err) {
      await record('generateExplanation', false, Date.now() - started, (err as Error).message);
      return null;
    }
  }

  static async generateDailyBriefing(context: string): Promise<string | null> {
    if (!aiEnabled()) return null;
    const started = Date.now();
    try {
      const raw = await provider.chat(
        [
          {
            role: 'user',
            content: `As a security operations lead, write a 3-4 sentence morning briefing based on:\n${context}\nBe concrete and professional. No markdown headers.`,
          },
        ],
        { temperature: 0.5, maxTokens: 300 },
      );
      await record('generateDailyBriefing', true, Date.now() - started);
      return raw.trim();
    } catch (err) {
      await record('generateDailyBriefing', false, Date.now() - started, (err as Error).message);
      return null;
    }
  }

  static async generateAssessmentSummary(context: string): Promise<string | null> {
    if (!aiEnabled()) return null;
    const started = Date.now();
    try {
      const raw = await provider.chat(
        [
          {
            role: 'user',
            content: `Summarize this security assessment result for the engineer in 2-3 sentences, naming specific strengths and gaps:\n${context}`,
          },
        ],
        { temperature: 0.4, maxTokens: 220 },
      );
      await record('generateAssessmentSummary', true, Date.now() - started);
      return raw.trim();
    } catch (err) {
      await record('generateAssessmentSummary', false, Date.now() - started, (err as Error).message);
      return null;
    }
  }
}
