import { useEffect, useState } from 'react';
import { Star, Trash2, Eye, EyeOff, Sparkles, Search, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { api, apiError } from '../api/client';
import { Panel, SectionTitle, Spinner, CategoryBadge, DifficultyBadge, EmptyState } from '../components/primitives';
import { CodeBlock } from '../components/CodeBlock';
import { SECURITY_CATEGORIES, CATEGORY_LABELS, QUESTION_TYPES, DIFFICULTY_LABELS, type FullQuestion } from '@fsoc/shared';
import { TYPE_LABELS } from '../lib/ui';

export default function QuestionBank() {
  const [items, setItems] = useState<FullQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filters, setFilters] = useState({ category: '', difficulty: '', type: '', aiGenerated: '', search: '' });
  const [genOpen, setGenOpen] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '10' };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      const { data } = await api.get('/questions', { params });
      setItems(data.questions);
      setPages(data.pages);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [page, filters]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleFav(q: FullQuestion) {
    await api.patch(`/questions/${q.id}/flags`, { favorite: !q.favorite });
    setItems((xs) => xs.map((x) => (x.id === q.id ? { ...x, favorite: !x.favorite } : x)));
  }
  async function toggleDisabled(q: FullQuestion) {
    try {
      await api.patch(`/questions/${q.id}/flags`, { disabled: !q.disabled });
      setItems((xs) => xs.map((x) => (x.id === q.id ? { ...x, disabled: !x.disabled } : x)));
    } catch (e) {
      alert(apiError(e));
    }
  }
  async function del(q: FullQuestion) {
    if (!confirm('Delete this question? This cannot be undone.')) return;
    try {
      await api.delete(`/questions/${q.id}`);
      load();
    } catch (e) {
      alert(apiError(e));
    }
  }

  const set = (k: string, v: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, [k]: v }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mono text-xl font-bold text-slate-100">QUESTION BANK</h1>
          <p className="text-xs text-slate-500">{total} questions in your accessible bank</p>
        </div>
        <button className="btn-primary" onClick={() => setGenOpen((v) => !v)}>
          <Sparkles className="h-4 w-4" /> Generate
        </button>
      </div>

      {genOpen && <GeneratePanel onDone={() => { setGenOpen(false); load(); }} />}

      {/* Filters */}
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Filter className="h-4 w-4 text-slate-500" />
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600" />
          <input className="input !w-56 !py-1.5 pl-8 text-xs" placeholder="Search prompts…" value={filters.search} onChange={(e) => set('search', e.target.value)} />
        </div>
        <Select value={filters.category} onChange={(v) => set('category', v)} placeholder="All categories" options={SECURITY_CATEGORIES.map((c) => [c, CATEGORY_LABELS[c]])} />
        <Select value={filters.difficulty} onChange={(v) => set('difficulty', v)} placeholder="Any level" options={[1, 2, 3, 4, 5, 6].map((d) => [String(d), `L${d} ${DIFFICULTY_LABELS[d]}`])} />
        <Select value={filters.type} onChange={(v) => set('type', v)} placeholder="Any type" options={QUESTION_TYPES.map((t) => [t, TYPE_LABELS[t] || t])} />
        <Select value={filters.aiGenerated} onChange={(v) => set('aiGenerated', v)} placeholder="Any source" options={[['false', 'Curated'], ['true', 'AI-generated']]} />
      </Panel>

      {loading ? (
        <Spinner label="Querying bank" />
      ) : items.length === 0 ? (
        <EmptyState title="No questions match" hint="Adjust filters or generate new questions." icon={<Search className="h-6 w-6" />} />
      ) : (
        <div className="space-y-3">
          {items.map((q) => (
            <Panel key={q.id} className={`p-4 ${q.disabled ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <CategoryBadge cat={q.category} />
                    <DifficultyBadge level={q.difficulty} />
                    <span className="chip">{TYPE_LABELS[q.type] || q.type}</span>
                    {q.aiGenerated && <span className="chip border-violet-800 text-violet-300">AI</span>}
                    {q.source && <span className="chip">{q.source}</span>}
                  </div>
                  <p className="text-sm text-slate-200">{q.prompt}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconBtn onClick={() => toggleFav(q)} active={q.favorite} title="Favorite"><Star className={`h-4 w-4 ${q.favorite ? 'fill-amber-soft text-amber-soft' : ''}`} /></IconBtn>
                  <IconBtn onClick={() => toggleDisabled(q)} title={q.disabled ? 'Enable' : 'Disable'}>{q.disabled ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</IconBtn>
                  <IconBtn onClick={() => del(q)} title="Delete"><Trash2 className="h-4 w-4 text-blood-400" /></IconBtn>
                </div>
              </div>

              <button className="mono mt-3 text-[11px] text-acid-300 hover:text-acid-400" onClick={() => setExpanded(expanded === q.id ? null : q.id)}>
                {expanded === q.id ? '▾ Hide answer & explanation' : '▸ Reveal answer & explanation'}
              </button>

              {expanded === q.id && (
                <div className="mt-3 space-y-3 border-t border-ink-700 pt-3">
                  {q.codeBlock && <CodeBlock code={q.codeBlock} lang={q.codeLang} />}
                  {q.options && q.options.length > 0 && (
                    <div className="space-y-1">
                      {q.options.map((o) => {
                        const correct = q.correct.includes(o.id);
                        return (
                          <div key={o.id} className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs ${correct ? 'border-acid-dim bg-acid-dim/10 text-acid-200' : 'border-ink-700 text-slate-400'}`}>
                            <span className="mono">{o.id.toUpperCase()}</span> {o.text}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <Info label="EXPLANATION">{q.explanation}</Info>
                  {q.mitigation && <Info label="MITIGATION">{q.mitigation}</Info>}
                  <div className="flex flex-wrap gap-2">
                    {q.cwe && <span className="chip border-blood-dim text-blood-400">{q.cwe}</span>}
                    {q.owasp && <span className="chip border-amber-800 text-amber-soft">{q.owasp}</span>}
                    {q.tags?.map((t) => <span key={t} className="chip">{t}</span>)}
                  </div>
                </div>
              )}
            </Panel>
          ))}

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <span className="mono text-xs text-slate-500">Page {page} / {pages}</span>
            <div className="flex gap-2">
              <button className="btn-ghost !px-2" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></button>
              <button className="btn-ghost !px-2" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GeneratePanel({ onDone }: { onDone: () => void }) {
  const [category, setCategory] = useState('web-security');
  const [difficulty, setDifficulty] = useState(3);
  const [count, setCount] = useState(2);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function run() {
    setBusy(true);
    setMsg('');
    try {
      const { data } = await api.post('/ai/generate', { category, difficulty, count, save: true });
      setMsg(`Generated ${data.questions?.length || 0} question(s).`);
      onDone();
    } catch (e) {
      setMsg(apiError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel glow className="p-4">
      <SectionTitle>AI Question Generation</SectionTitle>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs">
          <span className="label mb-1 block">Category</span>
          <select className="input !py-1.5 text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
            {SECURITY_CATEGORIES.map((c) => <option key={c} value={c} className="bg-ink-900">{CATEGORY_LABELS[c]}</option>)}
          </select>
        </label>
        <label className="text-xs">
          <span className="label mb-1 block">Difficulty</span>
          <select className="input !py-1.5 text-xs" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d} className="bg-ink-900">L{d} {DIFFICULTY_LABELS[d]}</option>)}
          </select>
        </label>
        <label className="text-xs">
          <span className="label mb-1 block">Count</span>
          <input type="number" min={1} max={5} className="input !w-20 !py-1.5 text-xs" value={count} onChange={(e) => setCount(Number(e.target.value))} />
        </label>
        <button className="btn-primary" onClick={run} disabled={busy}>{busy ? 'GENERATING…' : 'GENERATE'}</button>
      </div>
      {msg && <p className="mono mt-2 text-xs text-slate-400">{msg}</p>}
      <p className="mt-2 text-[11px] text-slate-600">Requires OPENROUTER_API_KEY. Without it, use the curated bank — the platform still works fully.</p>
    </Panel>
  );
}

function Select({ value, onChange, placeholder, options }: { value: string; onChange: (v: string) => void; placeholder: string; options: [string, string][] }) {
  return (
    <select className="input !w-auto !py-1.5 text-xs" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="" className="bg-ink-900">{placeholder}</option>
      {options.map(([v, l]) => <option key={v} value={v} className="bg-ink-900">{l}</option>)}
    </select>
  );
}

function IconBtn({ children, onClick, title, active }: { children: React.ReactNode; onClick: () => void; title: string; active?: boolean }) {
  return (
    <button title={title} onClick={onClick} className={`rounded p-1.5 text-slate-500 hover:bg-ink-800 hover:text-slate-200 ${active ? 'text-amber-soft' : ''}`}>
      {children}
    </button>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-950/60 p-3">
      <div className="label mb-1">{label}</div>
      <p className="text-xs leading-relaxed text-slate-300">{children}</p>
    </div>
  );
}
