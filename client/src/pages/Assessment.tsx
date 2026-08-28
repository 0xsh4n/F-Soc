import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert, ArrowRight, CheckCircle2, XCircle, Clock, ChevronUp, ChevronDown,
  BookOpen, Wrench, Globe, Cpu, RotateCcw, Trophy, AlertTriangle,
} from 'lucide-react';
import { api, apiError } from '../api/client';
import { Panel, Spinner, DifficultyBadge, CategoryBadge } from '../components/primitives';
import { CodeBlock } from '../components/CodeBlock';
import { TYPE_LABELS, fmtTime, label as catLabel, accuracyColor } from '../lib/ui';
import type { AnswerResult, AssessmentSummary, PublicQuestion } from '@fsoc/shared';

type Q = PublicQuestion & { answered?: boolean };
type Phase = 'loading' | 'intro' | 'running' | 'done';

export default function Assessment() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('loading');
  const [assessmentId, setAssessmentId] = useState('');
  const [status, setStatus] = useState('ready');
  const [aiStatus, setAiStatus] = useState<'online' | 'fallback'>('fallback');
  const [questions, setQuestions] = useState<Q[]>([]);
  const [index, setIndex] = useState(0);
  const [summary, setSummary] = useState<AssessmentSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/assessment/today')
      .then(({ data }) => {
        setAssessmentId(data.assessmentId);
        setStatus(data.status);
        setAiStatus(data.aiStatus);
        setQuestions(data.questions);
        if (data.status === 'completed') {
          loadSummaryFromReview(data.assessmentId);
        } else {
          const firstUnanswered = data.questions.findIndex((q: Q) => !q.answered);
          setIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
          setPhase('intro');
        }
      })
      .catch((e) => setError(apiError(e)));
  }, []);

  async function loadSummaryFromReview(id: string) {
    try {
      const { data } = await api.post(`/assessment/${id}/complete`);
      setSummary(data);
      setPhase('done');
    } catch {
      setPhase('intro');
    }
  }

  async function begin() {
    try {
      await api.post('/assessment/start');
      setStatus('in-progress');
      setPhase('running');
    } catch (e) {
      setError(apiError(e));
    }
  }

  async function complete() {
    const { data } = await api.post(`/assessment/${assessmentId}/complete`);
    setSummary(data);
    setPhase('done');
  }

  if (phase === 'loading' && !error) return <Spinner label="Provisioning today's assessment" />;
  if (error)
    return (
      <Panel className="mx-auto max-w-lg p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-blood-400" />
        <div className="mono text-sm text-slate-200">{error}</div>
        <button className="btn-ghost mt-4" onClick={() => window.location.reload()}>Retry</button>
      </Panel>
    );

  if (phase === 'intro')
    return <Intro count={questions.length} aiStatus={aiStatus} onBegin={begin} answeredSome={questions.some((q) => q.answered)} />;

  if (phase === 'done' && summary)
    return <Summary summary={summary} onReview={() => navigate('/progress')} />;

  return (
    <Runner
      assessmentId={assessmentId}
      questions={questions}
      index={index}
      setIndex={setIndex}
      onComplete={complete}
    />
  );
}

/* ───────────────────────── Intro ───────────────────────── */
function Intro({ count, aiStatus, onBegin, answeredSome }: { count: number; aiStatus: string; onBegin: () => void; answeredSome: boolean }) {
  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <Panel glow className="relative overflow-hidden p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] animate-scan bg-gradient-to-b from-acid-500/60 to-transparent" />
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded border border-acid-dim bg-acid-dim/20 text-acid-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <div className="mono text-lg font-bold text-slate-100">MORNING ASSESSMENT</div>
            <div className="label">Adaptive · personalized · timed</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <IntroStat k="Questions" v={String(count)} />
          <IntroStat k="Est. time" v={`${Math.round(count * 0.75)}–${count}m`} />
          <IntroStat k="Engine" v={aiStatus === 'online' ? 'AI + BANK' : 'LOCAL BANK'} />
        </div>

        <ul className="mono mt-6 space-y-2 text-xs text-slate-400">
          <li>▸ Each question is graded immediately with a senior-engineer explanation.</li>
          <li>▸ Difficulty and category mix adapt to your skill profile.</li>
          <li>▸ Short-answer questions are scored by the AI evaluator when available.</li>
          <li>▸ Your weak areas drive tomorrow's assessment.</li>
        </ul>

        <button className="btn-primary mt-7 w-full" onClick={onBegin}>
          {answeredSome ? 'RESUME ASSESSMENT' : 'INITIATE ASSESSMENT'} <ArrowRight className="h-4 w-4" />
        </button>
      </Panel>
    </div>
  );
}

function IntroStat({ k, v }: { k: string; v: string }) {
  return (
    <div className="panel px-3 py-3 text-center">
      <div className="label">{k}</div>
      <div className="mono mt-1 text-lg font-bold text-acid-400">{v}</div>
    </div>
  );
}

/* ───────────────────────── Runner ───────────────────────── */
function Runner({
  assessmentId, questions, index, setIndex, onComplete,
}: {
  assessmentId: string;
  questions: Q[];
  index: number;
  setIndex: (n: number) => void;
  onComplete: () => Promise<void>;
}) {
  const q = questions[index];
  const total = questions.length;
  const [response, setResponse] = useState<string[] | string>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    setResponse(q?.type === 'multi' ? [] : '');
    setOrder(q?.options?.map((o) => o.id) || []);
    setResult(null);
    setSeconds(0);
    startRef.current = Date.now();
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const canSubmit = useMemo(() => {
    if (q?.type === 'multi') return (response as string[]).length > 0;
    if (q?.type === 'ranking') return order.length > 0;
    if (q?.type === 'short') return String(response).trim().length > 2;
    return String(response).length > 0;
  }, [response, order, q]);

  async function submit() {
    if (!q) return;
    setBusy(true);
    const payload = q.type === 'ranking' ? order : response;
    try {
      const { data } = await api.post(`/assessment/${assessmentId}/answer`, {
        questionId: q.id,
        response: payload,
        timeSeconds: Math.floor((Date.now() - startRef.current) / 1000),
      });
      setResult(data);
    } catch {
      /* ignore, allow retry */
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    if (index + 1 >= total) {
      await onComplete();
    } else {
      setIndex(index + 1);
    }
  }

  if (!q) return null;
  const progress = Math.round(((index + (result ? 1 : 0)) / total) * 100);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Top bar */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="mono text-sm text-slate-500">
            QUESTION <span className="text-slate-100">{String(index + 1).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}
          </div>
          <CategoryBadge cat={q.category} />
          <DifficultyBadge level={q.difficulty} />
        </div>
        <div className="mono flex items-center gap-2 text-sm text-slate-400">
          <Clock className="h-4 w-4 text-slate-500" /> {fmtTime(seconds)}
        </div>
      </div>
      <div className="meter mb-6">
        <span style={{ width: `${progress}%`, background: '#3ddc84' }} />
      </div>

      <Panel glow className="p-6 animate-fade-up">
        <div className="mb-3 flex items-center gap-2">
          <span className="chip border-acid-dim/50 text-acid-300">{TYPE_LABELS[q.type] || q.type}</span>
          {q.subcategory && <span className="chip">{q.subcategory}</span>}
          {q.aiGenerated && <span className="chip border-violet-800 text-violet-300">AI-GENERATED</span>}
        </div>

        <p className="mb-4 text-[15px] leading-relaxed text-slate-100">{q.prompt}</p>

        {q.codeBlock && (
          <div className="mb-5">
            <CodeBlock code={q.codeBlock} lang={q.codeLang} />
          </div>
        )}

        <QuestionInput
          q={q}
          disabled={!!result}
          response={response}
          setResponse={setResponse}
          order={order}
          setOrder={setOrder}
          result={result}
        />

        {!result ? (
          <div className="mt-6 flex items-center gap-3">
            <button className="btn-primary" onClick={submit} disabled={!canSubmit || busy}>
              {busy ? 'GRADING…' : 'SUBMIT ANSWER'}
            </button>
            <button className="btn-ghost" onClick={next}>
              Skip
            </button>
          </div>
        ) : (
          <ResultPanel result={result} q={q} onNext={next} isLast={index + 1 >= total} />
        )}
      </Panel>
    </div>
  );
}

/* ───────────── Question input by type ───────────── */
function QuestionInput({
  q, disabled, response, setResponse, order, setOrder, result,
}: {
  q: Q;
  disabled: boolean;
  response: string[] | string;
  setResponse: (v: string[] | string) => void;
  order: string[];
  setOrder: (v: string[]) => void;
  result: AnswerResult | null;
}) {
  if (q.type === 'short') {
    return (
      <textarea
        className="input min-h-[130px] resize-y"
        placeholder="Describe the vulnerability, how you'd verify impact, and remediation…"
        value={String(response)}
        disabled={disabled}
        onChange={(e) => setResponse(e.target.value)}
      />
    );
  }

  if (q.type === 'ranking') {
    return (
      <div className="space-y-2">
        <div className="label mb-1">Order from highest to lowest severity</div>
        {order.map((id, i) => {
          const opt = q.options?.find((o) => o.id === id);
          const correctPos = result ? (result.correctOptionIds || []).indexOf(id) : -1;
          const good = result && correctPos === i;
          return (
            <div
              key={id}
              className={`flex items-center gap-3 rounded-md border px-3 py-2.5 ${
                result ? (good ? 'border-acid-dim bg-acid-dim/10' : 'border-blood-dim bg-blood-dim/10') : 'border-ink-700 bg-ink-850'
              }`}
            >
              <span className="mono w-6 text-center text-sm font-bold text-slate-500">{i + 1}</span>
              <span className="flex-1 text-sm text-slate-200">{opt?.text}</span>
              {!disabled && (
                <span className="flex flex-col">
                  <button className="text-slate-500 hover:text-acid-400" onClick={() => move(order, i, -1, setOrder)} disabled={i === 0}>
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button className="text-slate-500 hover:text-acid-400" onClick={() => move(order, i, 1, setOrder)} disabled={i === order.length - 1}>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Option-based (mcq/multi/truefalse/scenario/http/log/code)
  const multi = q.type === 'multi';
  const arr = Array.isArray(response) ? response : response ? [response] : [];
  const correct = new Set(result?.correctOptionIds || []);

  function toggle(id: string) {
    if (disabled) return;
    if (multi) {
      const set = new Set(arr);
      set.has(id) ? set.delete(id) : set.add(id);
      setResponse([...set]);
    } else {
      setResponse(id);
    }
  }

  return (
    <div className="space-y-2">
      {q.options?.map((o) => {
        const selected = arr.includes(o.id);
        const isCorrect = correct.has(o.id);
        let cls = 'border-ink-700 bg-ink-850 hover:border-ink-600';
        if (result) {
          if (isCorrect) cls = 'border-acid-dim bg-acid-dim/12';
          else if (selected) cls = 'border-blood-dim bg-blood-dim/12';
          else cls = 'border-ink-700 bg-ink-850 opacity-70';
        } else if (selected) {
          cls = 'border-acid-dim bg-acid-dim/12';
        }
        return (
          <button
            key={o.id}
            onClick={() => toggle(o.id)}
            disabled={disabled}
            className={`flex w-full items-start gap-3 rounded-md border px-3.5 py-3 text-left transition-colors ${cls}`}
          >
            <span
              className={`mono mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded ${multi ? 'rounded-sm' : 'rounded-full'} border text-[10px] ${
                selected || (result && isCorrect) ? 'border-acid-dim bg-acid-dim/30 text-acid-300' : 'border-ink-600 text-slate-500'
              }`}
            >
              {o.id.toUpperCase()}
            </span>
            <span className="flex-1 text-sm text-slate-200">{o.text}</span>
            {result && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-acid-400" />}
            {result && selected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-blood-400" />}
          </button>
        );
      })}
    </div>
  );
}

function move(arr: string[], i: number, dir: number, set: (v: string[]) => void) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  set(copy);
}

/* ───────────── Result feedback ───────────── */
function ResultPanel({ result, q, onNext, isLast }: { result: AnswerResult; q: Q; onNext: () => void; isLast: boolean }) {
  const good = result.correct;
  return (
    <div className="mt-6 animate-fade-up">
      <div
        className={`mb-4 flex items-center gap-3 rounded-md border px-4 py-3 ${
          good ? 'border-acid-dim bg-acid-dim/10' : 'border-blood-dim bg-blood-dim/10'
        }`}
      >
        {good ? <CheckCircle2 className="h-5 w-5 text-acid-400" /> : <XCircle className="h-5 w-5 text-blood-400" />}
        <span className={`mono text-sm font-bold ${good ? 'text-acid-400' : 'text-blood-400'}`}>
          {good ? 'CORRECT' : 'INCORRECT'}
        </span>
        {q.type === 'short' && result.aiEvaluation && (
          <span className="mono ml-auto text-sm text-slate-300">SCORE {result.aiEvaluation.score.toFixed(1)}/10</span>
        )}
      </div>

      {result.aiEvaluation && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <FeedBox title="STRONG" tone="good" items={result.aiEvaluation.strong} />
          <FeedBox title="MISSING" tone="bad" items={result.aiEvaluation.missing} />
        </div>
      )}

      <Detail icon={<BookOpen className="h-4 w-4" />} title="WHY">
        {result.aiEvaluation?.seniorExplanation || result.explanation}
      </Detail>
      {result.realWorld && (
        <Detail icon={<Globe className="h-4 w-4" />} title="REAL-WORLD APPLICATION">{result.realWorld}</Detail>
      )}
      {result.mitigation && (
        <Detail icon={<Wrench className="h-4 w-4" />} title="MITIGATION">{result.mitigation}</Detail>
      )}
      {(result.cwe || result.owasp) && (
        <div className="mb-3 flex flex-wrap gap-2">
          {result.cwe && <span className="chip border-blood-dim text-blood-400">{result.cwe}</span>}
          {result.owasp && <span className="chip border-amber-800 text-amber-soft">{result.owasp}</span>}
        </div>
      )}

      <button className="btn-primary mt-2 w-full" onClick={onNext}>
        {isLast ? 'FINALIZE ASSESSMENT' : 'CONTINUE'} <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function FeedBox({ title, tone, items }: { title: string; tone: 'good' | 'bad'; items: string[] }) {
  return (
    <div className={`rounded-md border p-3 ${tone === 'good' ? 'border-acid-dim/60 bg-acid-dim/5' : 'border-blood-dim/60 bg-blood-dim/5'}`}>
      <div className={`label mb-1.5 ${tone === 'good' ? '!text-acid-400' : '!text-blood-400'}`}>{title}</div>
      {items.length ? (
        <ul className="space-y-1 text-xs text-slate-400">
          {items.map((it, i) => (
            <li key={i}>▸ {it}</li>
          ))}
        </ul>
      ) : (
        <div className="text-xs text-slate-600">—</div>
      )}
    </div>
  );
}

function Detail({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 rounded-md border border-ink-700 bg-ink-950/60 p-4">
      <div className="label mb-1.5 flex items-center gap-2">
        <span className="text-acid-500">{icon}</span>
        {title}
      </div>
      <p className="text-sm leading-relaxed text-slate-300">{children}</p>
    </div>
  );
}

/* ───────────── Final summary ───────────── */
function Summary({ summary, onReview }: { summary: AssessmentSummary; onReview: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <Panel glow className="relative overflow-hidden p-8 text-center">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
        <Trophy className="mx-auto mb-3 h-9 w-9 text-amber-soft" />
        <div className="label">Security Assessment Complete</div>
        <div className="mono my-3 text-6xl font-bold" style={{ color: accuracyColor(summary.scorePercent) }}>
          {summary.scorePercent}%
        </div>
        <div className="mono flex justify-center gap-6 text-sm text-slate-400">
          <span>{summary.correct}/{summary.total} correct</span>
          <span>·</span>
          <span>{fmtTime(summary.timeSeconds)}</span>
          <span>·</span>
          <span className="text-acid-300">{summary.performance}</span>
        </div>

        <p className="mx-auto mt-5 max-w-lg rounded-md border border-ink-700 bg-ink-950/60 p-4 text-left text-sm leading-relaxed text-slate-300">
          {summary.aiSummary}
        </p>

        <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
          <div>
            <div className="label mb-2">Strongest</div>
            {summary.strongest.map((s) => (
              <div key={s.category} className="mb-1 flex items-center justify-between rounded border border-ink-700 bg-ink-850 px-2.5 py-1.5">
                <span className="text-xs text-slate-300">{catLabel(s.category)}</span>
                <span className="mono text-xs text-acid-400">{s.accuracy}%</span>
              </div>
            ))}
          </div>
          <div>
            <div className="label mb-2">Needs work</div>
            {summary.weakest.map((s) => (
              <div key={s.category} className="mb-1 flex items-center justify-between rounded border border-ink-700 bg-ink-850 px-2.5 py-1.5">
                <span className="text-xs text-slate-300">{catLabel(s.category)}</span>
                <span className="mono text-xs text-blood-400">{s.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-7 flex gap-3">
          <button className="btn-primary flex-1" onClick={() => navigate('/')}>
            <RotateCcw className="h-4 w-4" /> Return to Dashboard
          </button>
          <button className="btn-ghost flex-1" onClick={onReview}>
            View Progress
          </button>
        </div>
      </Panel>
    </div>
  );
}
