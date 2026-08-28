import crypto from 'node:crypto';

export function todayStr(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function hashContent(...parts: string[]): string {
  return crypto.createHash('sha256').update(parts.join('').toLowerCase()).digest('hex').slice(0, 24);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

/** Normalize free text for keyword-match short-answer grading. */
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
