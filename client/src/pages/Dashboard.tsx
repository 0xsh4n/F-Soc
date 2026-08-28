import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Target, Activity, Gauge, ArrowRight, Newspaper, ShieldAlert, Clock, Cpu,
} from 'lucide-react';
import { api } from '../api/client';
import { Panel, SectionTitle, Spinner } from '../components/primitives';
import { CategoryBadge } from '../components/primitives';
import type { DailyBriefing, DashboardData } from '@fsoc/shared';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [brief, setBrief] = useState<DailyBriefing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/dashboard'), api.get('/dashboard/briefing')])
      .then(([d, b]) => {
        setData(d.data);
        setBrief(b.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Compiling security posture" />;
  if (!data) return null;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero */}
      <Panel glow className="relative overflow-hidden p-6 lg:p-8">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="label mb-2 flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-acid-500" />
              {data.date} · SESSION ACTIVE
            </div>
            <h1 className="mono text-3xl font-bold text-slate-100">
              {data.greeting}, <span className="text-acid-400">{user?.name?.split(' ')[0]?.toUpperCase()}</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Today's security posture is compiled. {data.aiStatus === 'online' ? 'AI engine is online and personalizing your assessment.' : 'AI unavailable — local question bank is active.'}
            </p>
            {data.focus && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-amber-800 bg-amber-900/15 px-3 py-1.5">
                <Target className="h-3.5 w-3.5 text-amber-soft" />
                <span className="label !text-amber-soft/90">Today's focus</span>
                <CategoryBadge cat={data.focus.category} />
              </div>
            )}
          </div>

          <div className="shrink-0">
            <Panel className="w-full p-5 lg:w-72">
              <div className="label mb-1">Morning Assessment</div>
              <div className="mono mb-3 text-2xl font-bold text-acid-400">
                {data.assessment.status === 'completed' ? 'COMPLETE' : 'READY'}
              </div>
              <div className="mono space-y-1.5 text-xs text-slate-400">
                <Row icon={<ShieldAlert className="h-3.5 w-3.5" />} k="Questions" v={String(data.assessment.questionCount)} />
                <Row icon={<Clock className="h-3.5 w-3.5" />} k="Est. time" v={`${data.assessment.estMinutes} min`} />
                <Row icon={<Cpu className="h-3.5 w-3.5" />} k="AI engine" v={data.aiStatus === 'online' ? 'ONLINE' : 'LOCAL'} />
              </div>
              <button className="btn-primary mt-4 w-full" onClick={() => navigate('/assessment')}>
                {data.assessment.status === 'completed' ? 'REVIEW ASSESSMENT' : 'BEGIN ASSESSMENT'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </Panel>
          </div>
        </div>
      </Panel>

      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard icon={<Flame className="h-4 w-4" />} label="Current Streak" value={`${data.streak}`} unit="days" tone="warn" />
        <MetricCard icon={<Gauge className="h-4 w-4" />} label="Accuracy" value={`${data.accuracy}`} unit="%" tone="good" />
        <MetricCard icon={<Activity className="h-4 w-4" />} label="Security Level" value={data.securityLevel} tone="good" />
        <MetricCard icon={<Target className="h-4 w-4" />} label="Best Streak" value={`${data.bestStreak}`} unit="days" />
      </div>

      {/* Morning brief */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionTitle right={<span className="chip">{brief?.date}</span>}>Morning Security Brief</SectionTitle>
          <Panel className="divide-y divide-ink-700/70">
            {!brief?.items?.length && (
              <div className="p-6 text-sm text-slate-500">
                <Newspaper className="mb-2 h-5 w-5 text-slate-600" /> Threat intel is warming up — check the Threat Intelligence tab.
              </div>
            )}
            {brief?.items?.map((it, i) => (
              <div key={i} className="flex gap-4 p-4">
                <div className="mono text-lg font-bold text-ink-600">{String(i + 1).padStart(2, '0')}</div>
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="tag-cat border-blood-dim bg-blood-dim/10 text-blood-400">{it.tag}</span>
                    {it.technology && <span className="chip">{it.technology}</span>}
                  </div>
                  <div className="text-sm font-medium text-slate-200">{it.title}</div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-500">{it.why}</div>
                </div>
              </div>
            ))}
          </Panel>
        </div>

        <div>
          <SectionTitle>Today's Directive</SectionTitle>
          <Panel className="p-5">
            {brief?.focus ? (
              <>
                <div className="label mb-2">Priority Category</div>
                <div className="mono text-xl font-bold text-acid-400">{brief.focus.label}</div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">{brief.focus.reason}</p>
              </>
            ) : (
              <p className="text-sm text-slate-400">Complete a few assessments to calibrate your focus directive.</p>
            )}
            <button className="btn-ghost mt-4 w-full" onClick={() => navigate('/weak-areas')}>
              View Skill Profile
            </button>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Row({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-600">{icon}</span>
      <span className="text-slate-500">{k}</span>
      <span className="flex-1 border-b border-dashed border-ink-700" />
      <span className="text-slate-200">{v}</span>
    </div>
  );
}

function MetricCard({ icon, label, value, unit, tone = 'default' }: { icon: React.ReactNode; label: string; value: string; unit?: string; tone?: 'default' | 'good' | 'warn' }) {
  const c = tone === 'good' ? 'text-acid-400' : tone === 'warn' ? 'text-amber-soft' : 'text-slate-100';
  return (
    <Panel className="p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        <span className={c}>{icon}</span>
        <span className="label">{label}</span>
      </div>
      <div className={`mono text-2xl font-bold ${c}`}>
        {value}
        {unit && <span className="ml-1 text-sm text-slate-500">{unit}</span>}
      </div>
    </Panel>
  );
}
