import { useEffect, useState } from 'react';
import { Crosshair, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Panel, SectionTitle, Spinner, Meter } from '../components/primitives';
import { accuracyColor } from '../lib/ui';

interface Skill {
  category: string;
  label: string;
  accuracy: number;
  level: string;
  answered: number;
  correct: number;
  avgTime: number;
}

export default function WeakAreas() {
  const navigate = useNavigate();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [topImprove, setTopImprove] = useState<Skill[]>([]);
  const [strongest, setStrongest] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/skills').then(({ data }) => {
      setSkills(data.skills);
      setTopImprove(data.topImprove);
      setStrongest(data.strongest);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Analyzing skill profile" />;

  const tested = skills.filter((s) => s.answered > 0).sort((a, b) => b.accuracy - a.accuracy);
  const untested = skills.filter((s) => s.answered === 0);

  return (
    <div className="space-y-6">
      <h1 className="mono flex items-center gap-2 text-xl font-bold text-slate-100">
        <Crosshair className="h-5 w-5 text-blood-400" /> SECURITY SKILL PROFILE
      </h1>

      {tested.length === 0 ? (
        <Panel className="p-10 text-center">
          <p className="text-sm text-slate-400">No skill data yet. Complete a morning assessment to calibrate your profile.</p>
          <button className="btn-primary mt-4" onClick={() => navigate('/assessment')}>Start Assessment <ArrowRight className="h-4 w-4" /></button>
        </Panel>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <SectionTitle><span className="flex items-center gap-1"><TrendingDown className="h-3.5 w-3.5 text-blood-400" /> Top 3 areas to improve</span></SectionTitle>
              <Panel className="divide-y divide-ink-700/70">
                {topImprove.map((s, i) => (
                  <div key={s.category} className="flex items-center gap-3 p-4">
                    <div className="mono text-lg font-bold text-blood-500/60">{i + 1}</div>
                    <div className="flex-1">
                      <div className="text-sm text-slate-200">{s.label}</div>
                      <div className="mono text-[11px] text-slate-500">{s.level} · {s.answered} answered</div>
                    </div>
                    <div className="mono text-lg font-bold text-blood-400">{s.accuracy}%</div>
                  </div>
                ))}
              </Panel>
            </div>
            <div>
              <SectionTitle><span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-acid-400" /> Strongest domains</span></SectionTitle>
              <Panel className="divide-y divide-ink-700/70">
                {strongest.map((s, i) => (
                  <div key={s.category} className="flex items-center gap-3 p-4">
                    <div className="mono text-lg font-bold text-acid-dim">{i + 1}</div>
                    <div className="flex-1">
                      <div className="text-sm text-slate-200">{s.label}</div>
                      <div className="mono text-[11px] text-slate-500">{s.level} · {s.answered} answered</div>
                    </div>
                    <div className="mono text-lg font-bold text-acid-400">{s.accuracy}%</div>
                  </div>
                ))}
              </Panel>
            </div>
          </div>

          <div>
            <SectionTitle>Full skill matrix</SectionTitle>
            <Panel className="space-y-3 p-5">
              {tested.map((s) => (
                <div key={s.category}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-300">{s.label} <span className="mono text-slate-600">· {s.level}</span></span>
                    <span className="mono text-slate-400">{s.accuracy}%</span>
                  </div>
                  <Meter value={s.accuracy} color={accuracyColor(s.accuracy)} />
                </div>
              ))}
            </Panel>
          </div>

          {untested.length > 0 && (
            <div>
              <SectionTitle>Untested domains ({untested.length})</SectionTitle>
              <Panel className="flex flex-wrap gap-2 p-4">
                {untested.map((s) => (
                  <span key={s.category} className="chip">{s.label}</span>
                ))}
              </Panel>
            </div>
          )}
        </>
      )}
    </div>
  );
}
