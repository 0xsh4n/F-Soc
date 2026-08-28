import { CATEGORY_LABELS, DIFFICULTY_LABELS, type SecurityCategory } from '@fsoc/shared';

export { CATEGORY_LABELS, DIFFICULTY_LABELS };

/** Deterministic accent tone per category (border + text). */
export function categoryTone(cat: string): { border: string; text: string; bg: string } {
  const tones = [
    { border: 'border-acid-dim', text: 'text-acid-300', bg: 'bg-acid-dim/15' },
    { border: 'border-blood-dim', text: 'text-blood-400', bg: 'bg-blood-dim/15' },
    { border: 'border-sky-800', text: 'text-sky-300', bg: 'bg-sky-900/20' },
    { border: 'border-amber-800', text: 'text-amber-300', bg: 'bg-amber-900/20' },
    { border: 'border-violet-800', text: 'text-violet-300', bg: 'bg-violet-900/20' },
    { border: 'border-teal-800', text: 'text-teal-300', bg: 'bg-teal-900/20' },
  ];
  let h = 0;
  for (let i = 0; i < cat.length; i++) h = (h * 31 + cat.charCodeAt(i)) >>> 0;
  return tones[h % tones.length];
}

export function accuracyColor(acc: number): string {
  if (acc >= 85) return '#3ddc84';
  if (acc >= 65) return '#8ff0bd';
  if (acc >= 45) return '#e0a83f';
  return '#e04b3f';
}

export function label(cat: string): string {
  return CATEGORY_LABELS[cat as SecurityCategory] || cat;
}

export function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export const TYPE_LABELS: Record<string, string> = {
  mcq: 'Multiple Choice',
  multi: 'Multiple Answer',
  truefalse: 'True / False',
  scenario: 'Scenario Analysis',
  short: 'Short Answer',
  'code-review': 'Code Review',
  'http-analysis': 'HTTP Analysis',
  'log-analysis': 'Log Analysis',
  ranking: 'Severity Ranking',
};
