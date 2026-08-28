import { SECURITY_CATEGORIES, type SecurityCategory, type SecurityRole } from '@fsoc/shared';

type Weights = Partial<Record<SecurityCategory, number>>;

/** Default category weighting per role (relative, not required to sum to 100). */
export const ROLE_WEIGHTS: Record<SecurityRole, Weights> = {
  'vapt-engineer': {
    'web-security': 30, 'api-security': 20, authentication: 10, authorization: 10,
    'network-security': 10, 'cloud-security': 8, 'mobile-security': 4, devsecops: 4, 'llm-ai-security': 4,
  },
  'penetration-tester': {
    'web-security': 22, 'network-security': 18, 'windows-ad': 16, 'linux-security': 12,
    authentication: 8, authorization: 8, 'cloud-security': 8, 'security-tooling': 8,
  },
  'bug-bounty-hunter': {
    'web-security': 30, 'api-security': 22, 'bug-bounty': 16, authentication: 10,
    authorization: 10, 'llm-ai-security': 6, 'security-tooling': 6,
  },
  'appsec-engineer': {
    'web-security': 24, 'secure-coding': 20, 'api-security': 16, authorization: 10,
    authentication: 10, devsecops: 10, 'security-engineering': 10,
  },
  'api-security-engineer': {
    'api-security': 40, authorization: 16, authentication: 14, 'web-security': 12,
    'cloud-security': 10, 'security-engineering': 8,
  },
  'cloud-security-engineer': {
    'cloud-security': 34, 'container-k8s': 18, devsecops: 12, 'network-security': 12,
    authorization: 10, 'security-engineering': 8, 'cicd-supplychain': 6,
  },
  'red-team-engineer': {
    'windows-ad': 24, 'network-security': 16, 'linux-security': 14, 'web-security': 14,
    authentication: 10, 'cloud-security': 10, 'security-tooling': 8, 'detection-mitigation': 4,
  },
  'security-analyst': {
    'detection-mitigation': 26, 'threat-intel': 18, 'network-security': 16, 'security-engineering': 12,
    'web-security': 10, authentication: 10, 'cloud-security': 8,
  },
  'devsecops-engineer': {
    devsecops: 26, 'cicd-supplychain': 20, 'container-k8s': 16, 'secure-coding': 12,
    'cloud-security': 12, 'security-engineering': 8, 'security-tooling': 6,
  },
  'soc-analyst': {
    'detection-mitigation': 30, 'threat-intel': 20, 'network-security': 16, authentication: 10,
    'windows-ad': 10, 'web-security': 8, 'security-engineering': 6,
  },
};

export function resolveWeights(
  role: SecurityRole,
  overrides: Weights = {},
  preferred: SecurityCategory[] = [],
): Weights {
  const base: Weights = { ...ROLE_WEIGHTS[role] };
  // Ensure every category has a small baseline so nothing is impossible.
  for (const c of SECURITY_CATEGORIES) base[c] = (base[c] ?? 0) + 2;
  // Preferred categories get a boost.
  for (const c of preferred) base[c] = (base[c] ?? 0) + 8;
  // Explicit overrides win.
  for (const [k, v] of Object.entries(overrides)) {
    if (typeof v === 'number') base[k as SecurityCategory] = v;
  }
  return base;
}
