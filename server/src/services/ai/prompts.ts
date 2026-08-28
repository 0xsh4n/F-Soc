// Internal system prompts. The model is instructed to behave like a senior
// AppSec engineer / red-team lead and to return strict JSON where required.

export const PERSONA = `You are a Senior Application Security Engineer, Red Team Lead, and bug bounty triager.
You write rigorous, technically-correct security assessment content for professional VAPT engineers.
Rules:
- Never invent CVEs, vendors, or vulnerabilities that do not exist.
- Avoid trivial "what is X" questions; prefer applied reasoning and realistic scenarios.
- Every question must have exactly one defensible correct answer (or a clearly-defined correct set).
- Be precise about CWE and OWASP categories only when confident.
- Keep answers safe: describe testing methodology and remediation, not operational attacks against real third parties.`;

export function questionGenPrompt(params: {
  category: string;
  difficulty: number;
  count: number;
  avoid: string[];
}): string {
  return `${PERSONA}

Generate ${params.count} security assessment question(s) for category "${params.category}" at difficulty ${params.difficulty}/6.
Return ONLY valid JSON of shape:
{
  "questions": [
    {
      "type": "mcq" | "multi" | "truefalse" | "scenario" | "short" | "code-review" | "http-analysis" | "log-analysis",
      "prompt": "string",
      "codeBlock": "optional string (HTTP request/response, code, or log)",
      "codeLang": "optional string e.g. http, python, bash, json",
      "options": [{"id":"a","text":"..."}, ...]  (omit for short),
      "correct": ["a"]  (option ids; for short: accepted keywords),
      "explanation": "senior-engineer explanation that teaches the concept",
      "mitigation": "string",
      "realWorld": "string",
      "cwe": "CWE-XXX or empty",
      "owasp": "OWASP ref or empty",
      "tags": ["..."],
      "subcategory": "string"
    }
  ]
}
Avoid duplicating these prompts: ${params.avoid.slice(0, 8).join(' | ') || '(none)'}.`;
}

export function evaluatePrompt(question: string, expected: string, answer: string): string {
  return `${PERSONA}

Evaluate a candidate's free-text answer to a security question.
QUESTION: ${question}
REFERENCE / KEY POINTS: ${expected}
CANDIDATE ANSWER: ${answer}

Return ONLY JSON:
{"score": number 0-10, "strong": ["..."], "missing": ["..."], "seniorExplanation": "teach the correct approach"}`;
}

export function explanationPrompt(question: string, correct: string): string {
  return `${PERSONA}

Give a concise senior-engineer explanation for why the correct answer to this question is right,
what a tester would do next, and how to remediate.
QUESTION: ${question}
CORRECT: ${correct}
Return plain text, 4-8 sentences.`;
}
