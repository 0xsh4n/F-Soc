// ─────────────────────────────────────────────────────────────
// F-SOC shared types — used by both client and server.
// ─────────────────────────────────────────────────────────────

export const SECURITY_CATEGORIES = [
  'web-security',
  'api-security',
  'authentication',
  'authorization',
  'cloud-security',
  'network-security',
  'linux-security',
  'windows-ad',
  'mobile-security',
  'devsecops',
  'container-k8s',
  'cicd-supplychain',
  'llm-ai-security',
  'bug-bounty',
  'secure-coding',
  'security-engineering',
  'detection-mitigation',
  'threat-intel',
  'security-tooling',
] as const;

export type SecurityCategory = (typeof SECURITY_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<SecurityCategory, string> = {
  'web-security': 'Web Security',
  'api-security': 'API Security',
  authentication: 'Authentication',
  authorization: 'Authorization',
  'cloud-security': 'Cloud Security',
  'network-security': 'Network Security',
  'linux-security': 'Linux Security',
  'windows-ad': 'Windows / AD',
  'mobile-security': 'Mobile Security',
  devsecops: 'DevSecOps',
  'container-k8s': 'Container / K8s',
  'cicd-supplychain': 'CI/CD & Supply Chain',
  'llm-ai-security': 'LLM / AI Security',
  'bug-bounty': 'Bug Bounty',
  'secure-coding': 'Secure Coding',
  'security-engineering': 'Security Engineering',
  'detection-mitigation': 'Detection & Mitigation',
  'threat-intel': 'Threat Intelligence',
  'security-tooling': 'Security Tooling',
};

export const QUESTION_TYPES = [
  'mcq',            // single correct
  'multi',          // multiple correct
  'truefalse',
  'scenario',       // scenario analysis, single/multi choice
  'short',          // free-text, AI-evaluated
  'code-review',
  'http-analysis',
  'log-analysis',
  'ranking',        // rank options
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Foundation',
  2: 'Practitioner',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Expert',
  6: 'Research / Red Team',
};

export const SECURITY_ROLES = [
  'vapt-engineer',
  'penetration-tester',
  'bug-bounty-hunter',
  'appsec-engineer',
  'api-security-engineer',
  'cloud-security-engineer',
  'red-team-engineer',
  'security-analyst',
  'devsecops-engineer',
  'soc-analyst',
] as const;

export type SecurityRole = (typeof SECURITY_ROLES)[number];

export const ROLE_LABELS: Record<SecurityRole, string> = {
  'vapt-engineer': 'VAPT Engineer',
  'penetration-tester': 'Penetration Tester',
  'bug-bounty-hunter': 'Bug Bounty Hunter',
  'appsec-engineer': 'Application Security Engineer',
  'api-security-engineer': 'API Security Engineer',
  'cloud-security-engineer': 'Cloud Security Engineer',
  'red-team-engineer': 'Red Team Engineer',
  'security-analyst': 'Security Analyst',
  'devsecops-engineer': 'DevSecOps Engineer',
  'soc-analyst': 'SOC Analyst',
};

export interface QuestionOption {
  id: string;
  text: string;
}

export interface PublicQuestion {
  id: string;
  category: SecurityCategory;
  subcategory?: string;
  difficulty: number;
  type: QuestionType;
  prompt: string;
  /** Optional technical block: HTTP request/response, code, log. */
  codeBlock?: string;
  codeLang?: string;
  options?: QuestionOption[];
  tags: string[];
  source: string;
  aiGenerated: boolean;
}

/** Question with answer/explanation — server-side or post-answer only. */
export interface FullQuestion extends PublicQuestion {
  correct: string[]; // option ids, or accepted keywords for short answers
  explanation: string;
  mitigation?: string;
  realWorld?: string;
  cwe?: string;
  owasp?: string;
  favorite?: boolean;
  disabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AnswerResult {
  correct: boolean;
  score: number; // 0..1
  correctOptionIds?: string[];
  explanation: string;
  mitigation?: string;
  realWorld?: string;
  cwe?: string;
  owasp?: string;
  aiEvaluation?: {
    score: number; // 0..10
    strong: string[];
    missing: string[];
    seniorExplanation: string;
  };
}

export interface SkillEntry {
  category: SecurityCategory;
  accuracy: number; // 0..100
  level: string;
  answered: number;
  correct: number;
}

export interface DashboardData {
  user: { name: string; employeeId: string; role: SecurityRole; level: string };
  greeting: string;
  date: string;
  assessment: { status: 'ready' | 'in-progress' | 'completed'; questionCount: number; estMinutes: string; assessmentId?: string };
  streak: number;
  bestStreak: number;
  accuracy: number;
  securityLevel: string;
  focus: { category: SecurityCategory; reason: string } | null;
  aiStatus: 'online' | 'fallback';
}

export interface BriefingItem {
  tag: string;
  title: string;
  technology?: string;
  impact?: string;
  why: string;
}

export interface DailyBriefing {
  date: string;
  items: BriefingItem[];
  focus: { category: SecurityCategory; label: string; reason: string } | null;
}

export interface NewsItemDTO {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  cve?: string;
  severity?: string;
  technology?: string;
  why?: string;
  detection?: string;
  mitigation?: string;
  relevance?: string;
  link: string;
}

export interface AssessmentSummary {
  assessmentId: string;
  scorePercent: number;
  correct: number;
  total: number;
  timeSeconds: number;
  performance: string;
  strongest: { category: SecurityCategory; accuracy: number }[];
  weakest: { category: SecurityCategory; accuracy: number }[];
  reviewQuestionIds: string[];
  aiSummary: string;
}

export interface UserSettings {
  role: SecurityRole;
  experienceLevel: number; // 1..6
  dailyQuestionCount: number;
  preferredCategories: SecurityCategory[];
  difficultyBias: number; // -1..1
  theme: 'fsoc-dark';
  autoStart: boolean;
  assessmentTime: string; // "07:30"
  roleWeights: Partial<Record<SecurityCategory, number>>;
}
