import { useEffect, useState } from 'react';
import { Save, Cpu, User as UserIcon, SlidersHorizontal, Check } from 'lucide-react';
import { api, apiError } from '../api/client';
import { Panel, SectionTitle, Spinner } from '../components/primitives';
import { useAuth } from '../context/AuthContext';
import {
  SECURITY_ROLES, ROLE_LABELS, SECURITY_CATEGORIES, CATEGORY_LABELS, DIFFICULTY_LABELS,
} from '@fsoc/shared';

export default function Settings() {
  const { user, refresh } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  const [ai, setAi] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/settings').then(({ data }) => {
      setSettings(data.settings);
      setAi(data.ai);
    }).finally(() => setLoading(false));
  }, []);

  function set(k: string, v: any) {
    setSettings((s: any) => ({ ...s, [k]: v }));
    setSaved(false);
  }
  function togglePreferred(cat: string) {
    const cur: string[] = settings.preferredCategories || [];
    set('preferredCategories', cur.includes(cat) ? cur.filter((c) => c !== cat) : [...cur, cat]);
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      await api.put('/settings', {
        role: settings.role,
        experienceLevel: settings.experienceLevel,
        dailyQuestionCount: settings.dailyQuestionCount,
        preferredCategories: settings.preferredCategories,
        difficultyBias: settings.difficultyBias,
        autoStart: settings.autoStart,
        assessmentTime: settings.assessmentTime,
      });
      setSaved(true);
      await refresh();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading configuration" />;
  if (!settings) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="mono text-xl font-bold text-slate-100">SETTINGS</h1>
        <button className="btn-primary" onClick={save} disabled={busy}>
          {saved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save changes'}</>}
        </button>
      </div>
      {error && <div className="rounded border border-blood-dim bg-blood-dim/10 px-3 py-2 text-xs text-blood-400">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <Panel className="p-5">
          <SectionTitle><span className="flex items-center gap-1.5"><UserIcon className="h-3.5 w-3.5" /> Operator Profile</span></SectionTitle>
          <div className="space-y-4">
            <ReadOnly label="Name" value={user?.name || ''} />
            <ReadOnly label="Employee ID" value={user?.employeeId || ''} />
            <ReadOnly label="Email" value={user?.email || ''} />
            <Field label="Role">
              <select className="input" value={settings.role} onChange={(e) => set('role', e.target.value)}>
                {SECURITY_ROLES.map((r) => <option key={r} value={r} className="bg-ink-900">{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            <Field label={`Experience Level — L${settings.experienceLevel} ${DIFFICULTY_LABELS[settings.experienceLevel]}`}>
              <input type="range" min={1} max={6} value={settings.experienceLevel} onChange={(e) => set('experienceLevel', Number(e.target.value))} className="w-full accent-acid-500" />
            </Field>
          </div>
        </Panel>

        {/* Assessment prefs */}
        <Panel className="p-5">
          <SectionTitle><span className="flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5" /> Assessment</span></SectionTitle>
          <div className="space-y-4">
            <Field label={`Daily question count — ${settings.dailyQuestionCount}`}>
              <input type="range" min={10} max={30} value={settings.dailyQuestionCount} onChange={(e) => set('dailyQuestionCount', Number(e.target.value))} className="w-full accent-acid-500" />
            </Field>
            <Field label={`Difficulty bias — ${settings.difficultyBias > 0 ? 'harder' : settings.difficultyBias < 0 ? 'easier' : 'balanced'}`}>
              <input type="range" min={-1} max={1} step={0.5} value={settings.difficultyBias} onChange={(e) => set('difficultyBias', Number(e.target.value))} className="w-full accent-acid-500" />
            </Field>
            <Field label="Preferred assessment time">
              <input type="time" className="input !w-40" value={settings.assessmentTime} onChange={(e) => set('assessmentTime', e.target.value)} />
            </Field>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" checked={settings.autoStart} onChange={(e) => set('autoStart', e.target.checked)} className="h-4 w-4 accent-acid-500" />
              Auto-start assessment on login
            </label>
          </div>
        </Panel>
      </div>

      {/* Preferred categories */}
      <Panel className="p-5">
        <SectionTitle>Preferred Focus Categories</SectionTitle>
        <p className="mb-3 text-xs text-slate-500">Boost the weighting of selected categories in your daily mix.</p>
        <div className="flex flex-wrap gap-2">
          {SECURITY_CATEGORIES.map((c) => {
            const active = (settings.preferredCategories || []).includes(c);
            return (
              <button
                key={c}
                onClick={() => togglePreferred(c)}
                className={`tag-cat transition-colors ${active ? 'border-acid-dim bg-acid-dim/20 text-acid-300' : 'border-ink-700 text-slate-400 hover:border-ink-600'}`}
              >
                {CATEGORY_LABELS[c]}
              </button>
            );
          })}
        </div>
      </Panel>

      {/* AI config (read-only) */}
      <Panel className="p-5">
        <SectionTitle><span className="flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5" /> AI Provider</span></SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <ReadOnly label="Provider" value={ai?.provider || 'OpenRouter'} />
          <ReadOnly label="Model" value={ai?.model || '—'} />
          <ReadOnly label="Status" value={ai?.configured ? 'CONFIGURED' : 'FALLBACK (local bank)'} tone={ai?.configured ? 'good' : 'warn'} />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
          The AI provider and model are configured server-side via environment variables (OPENROUTER_API_KEY / OPENROUTER_MODEL).
          API keys are never exposed to the browser. Without a key, the platform runs fully on the curated question bank.
        </p>
      </Panel>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
function ReadOnly({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'warn' }) {
  const c = tone === 'good' ? 'text-acid-400' : tone === 'warn' ? 'text-amber-soft' : 'text-slate-300';
  return (
    <div>
      <div className="label mb-1">{label}</div>
      <div className={`mono rounded border border-ink-700 bg-ink-950/60 px-3 py-2 text-sm ${c}`}>{value}</div>
    </div>
  );
}
