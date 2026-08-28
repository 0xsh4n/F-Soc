// Curated, non-fabricated fallback threat-intel used when live sources are
// unreachable. These reference well-documented public advisories/categories.
// The live feed (services/news.ts) fetches CISA KEV when available.

export interface SeedNews {
  title: string;
  source: string;
  publishedAt: string; // ISO
  cve?: string;
  severity?: string;
  technology?: string;
  why?: string;
  detection?: string;
  mitigation?: string;
  relevance?: string;
  link: string;
}

export const NEWS_SEED: SeedNews[] = [
  {
    title: 'CISA Known Exploited Vulnerabilities catalog — prioritize actively exploited CVEs',
    source: 'CISA',
    publishedAt: '2026-08-25T09:00:00Z',
    severity: 'High',
    technology: 'Cross-vendor',
    why: 'KEV entries have confirmed in-the-wild exploitation and should top your patch queue.',
    detection: 'Correlate installed software/versions against the KEV catalog; alert on exposed KEV-affected services.',
    mitigation: 'Apply vendor patches within KEV deadlines; add compensating controls where patching lags.',
    relevance: 'Vulnerability management and prioritization exercises reference KEV heavily.',
    link: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  },
  {
    title: 'OWASP API Security Top 10 (2023) — BOLA remains the dominant API risk',
    source: 'OWASP',
    publishedAt: '2026-08-20T09:00:00Z',
    severity: 'High',
    technology: 'REST/GraphQL APIs',
    why: 'Broken Object Level Authorization is the most frequently exploited API weakness.',
    detection: 'Test every object-referencing endpoint with a second, unrelated account.',
    mitigation: 'Enforce object-level authorization server-side on every request.',
    relevance: 'Directly maps to API authorization scenarios in the assessment.',
    link: 'https://owasp.org/API-Security/editions/2023/en/0x11-t10/',
  },
  {
    title: 'OWASP Top 10 for LLM Applications — prompt injection and excessive agency',
    source: 'OWASP',
    publishedAt: '2026-08-18T09:00:00Z',
    severity: 'Medium',
    technology: 'LLM / AI agents',
    why: 'Agentic apps that act on untrusted content are exposed to indirect prompt injection.',
    detection: 'Review tool-invocation logs for actions triggered by retrieved/third-party content.',
    mitigation: 'Human-in-the-loop for side effects, least-privilege tools, treat retrieved content as data.',
    relevance: 'Feeds the LLM/AI security question category.',
    link: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/',
  },
  {
    title: 'NIST NVD — monitor newly published CVEs and CVSS scoring',
    source: 'NVD',
    publishedAt: '2026-08-15T09:00:00Z',
    severity: 'Informational',
    technology: 'Cross-vendor',
    why: 'Primary US government feed of vulnerability data and severity scoring.',
    detection: 'Subscribe to NVD data feeds and map CPEs to your asset inventory.',
    mitigation: 'Integrate NVD into your vuln-management pipeline for triage.',
    relevance: 'Source of ground-truth for CVE-based questions.',
    link: 'https://nvd.nist.gov/',
  },
];
