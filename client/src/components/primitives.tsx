import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { categoryTone, label, DIFFICULTY_LABELS } from '../lib/ui';

export function Panel({ children, className = '', glow = false }: { children: ReactNode; className?: string; glow?: boolean }) {
  return <div className={`${glow ? 'panel-glow' : 'panel'} ${className}`}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="label flex items-center gap-2">
        <span className="text-acid-500">▚</span>
        {children}
      </h2>
      {right}
    </div>
  );
}

export function Stat({ label: l, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: string; tone?: 'default' | 'good' | 'warn' | 'bad' }) {
  const toneClass =
    tone === 'good' ? 'text-acid-400' : tone === 'bad' ? 'text-blood-400' : tone === 'warn' ? 'text-amber-soft' : 'text-slate-100';
  return (
    <div className="panel px-4 py-3">
      <div className="label">{l}</div>
      <div className={`mono mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}

export function CategoryBadge({ cat }: { cat: string }) {
  const t = categoryTone(cat);
  return <span className={`tag-cat ${t.border} ${t.text} ${t.bg}`}>{label(cat)}</span>;
}

export function DifficultyBadge({ level }: { level: number }) {
  const tone = level >= 5 ? 'text-blood-400 border-blood-dim' : level >= 4 ? 'text-amber-soft border-amber-800' : 'text-acid-300 border-acid-dim';
  return (
    <span className={`tag-cat ${tone} bg-ink-800/60`}>
      L{level} · {DIFFICULTY_LABELS[level]}
    </span>
  );
}

export function Spinner({ label: l }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-acid-500" />
      <span className="mono text-xs uppercase tracking-widest">{l || 'Loading'}</span>
    </div>
  );
}

export function EmptyState({ title, hint, icon }: { title: string; hint?: string; icon?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-2 py-14 text-center">
      <div className="text-slate-600">{icon}</div>
      <div className="mono text-sm text-slate-300">{title}</div>
      {hint && <div className="max-w-sm text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function Meter({ value, color }: { value: number; color: string }) {
  return (
    <div className="meter">
      <span style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}
