import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from 'recharts';
import { api } from '../api/client';
import { Panel, SectionTitle, Spinner, Stat, Meter } from '../components/primitives';
import { accuracyColor } from '../lib/ui';
import { fmtTime } from '../lib/ui';

interface ProgressData {
  dailyScore: number | null;
  weeklyScore: number;
  monthlyScore: number;
  streak: number;
  bestStreak: number;
  averageAccuracy: number;
  questionsAnswered: number;
  questionsSkipped: number;
  averageResponseSeconds: number;
  totalTimeSeconds: number;
  assessmentsCompleted: number;
  history: { date: string; score: number; correct: number; total: number }[];
  heatmap: { category: string; label: string; accuracy: number; answered: number; level: string }[];
}

export default function Progress() {
  const [d, setD] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/progress').then(({ data }) => setD(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Aggregating telemetry" />;
  if (!d) return null;

  const tested = d.heatmap.filter((h) => h.answered > 0);
  const radarData = tested.slice(0, 12).map((h) => ({ category: h.label.split(' ')[0], accuracy: h.accuracy }));

  return (
    <div className="space-y-6">
      <h1 className="mono text-xl font-bold text-slate-100">PROGRESS TELEMETRY</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Today" value={d.dailyScore != null ? `${d.dailyScore}%` : '—'} tone="good" />
        <Stat label="7-day avg" value={`${d.weeklyScore}%`} />
        <Stat label="30-day avg" value={`${d.monthlyScore}%`} />
        <Stat label="Avg accuracy" value={`${d.averageAccuracy}%`} tone="good" />
        <Stat label="Streak" value={`${d.streak}`} hint={`best ${d.bestStreak}`} tone="warn" />
        <Stat label="Answered" value={`${d.questionsAnswered}`} hint={`${d.questionsSkipped} skipped`} />
        <Stat label="Avg response" value={fmtTime(d.averageResponseSeconds)} />
        <Stat label="Assessments" value={`${d.assessmentsCompleted}`} hint={fmtTime(d.totalTimeSeconds)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionTitle>Score History</SectionTitle>
          <Panel className="p-4">
            {d.history.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">Complete assessments to build history.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={d.history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3ddc84" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#3ddc84" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1b2430" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'monospace' }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'monospace' }} />
                  <Tooltip
                    contentStyle={{ background: '#0f1317', border: '1px solid #26313d', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: '#94a3b8', fontFamily: 'monospace' }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#3ddc84" strokeWidth={2} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Panel>
        </div>

        <div>
          <SectionTitle>Domain Radar</SectionTitle>
          <Panel className="p-4">
            {radarData.length < 3 ? (
              <div className="py-16 text-center text-sm text-slate-500">Test at least 3 domains to render radar.</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#26313d" />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 9, fill: '#64748b' }} />
                  <Radar dataKey="accuracy" stroke="#e04b3f" fill="#e04b3f" fillOpacity={0.35} />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </Panel>
        </div>
      </div>

      <div>
        <SectionTitle>Category Heatmap</SectionTitle>
        <Panel className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {d.heatmap.map((h) => (
            <div key={h.category}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-slate-300">{h.label}</span>
                <span className="mono text-slate-500">{h.answered ? `${h.accuracy}%` : '—'}</span>
              </div>
              <Meter value={h.answered ? h.accuracy : 0} color={h.answered ? accuracyColor(h.accuracy) : '#26313d'} />
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
