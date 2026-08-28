import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ArrowRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identity.trim(), password, remember);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="scanlines relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 px-4">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-ink-950/40 to-ink-950" />

      <div className="relative z-10 grid w-full max-w-5xl gap-8 lg:grid-cols-[1.1fr_1fr]">
        {/* Left — identity / status */}
        <div className="hidden flex-col justify-between lg:flex">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded border border-acid-dim/60 bg-acid-dim/10 px-3 py-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-acid-500" />
              <span className="mono text-[10px] uppercase tracking-[0.25em] text-acid-300">Authorized personnel only</span>
            </div>
            <h1 className="mono text-4xl font-bold leading-tight text-slate-100">
              SECURITY ENGINEERING
              <br />
              <span className="text-acid-400">ASSESSMENT NETWORK</span>
              <span className="cursor" />
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500">
              Internal daily readiness platform for VAPT, AppSec and red-team engineers. Adaptive assessment,
              live threat intelligence, and skill telemetry.
            </p>
          </div>

          <div className="mono space-y-2 text-[11px]">
            <StatusLine k="SYSTEM STATUS" v="ONLINE" ok />
            <StatusLine k="ASSESSMENT ENGINE" v="READY" ok />
            <StatusLine k="THREAT INTELLIGENCE" v="CONNECTED" ok />
            <StatusLine k="SESSION ENCRYPTION" v="JWT / HTTP-ONLY" ok />
          </div>
        </div>

        {/* Right — login panel */}
        <div className="panel-glow relative overflow-hidden p-7 animate-fade-up">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] animate-scan bg-gradient-to-b from-acid-500/60 to-transparent" />
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded border border-acid-dim bg-acid-dim/20 text-acid-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="mono text-sm font-semibold text-slate-100">SECURE LOGIN</div>
              <div className="label !text-[9px]">Identity verification required</div>
            </div>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-blood-dim bg-blood-dim/15 px-3 py-2 text-xs text-blood-400">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="mono">{error}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label mb-1.5 block">Employee ID / Email</label>
              <input
                className="input"
                autoFocus
                placeholder="SEC-001  or  admin@security.local"
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label mb-1.5 block">Password</label>
              <div className="relative">
                <input
                  className="input pr-11"
                  type={show ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-300"
                  aria-label="Toggle password visibility"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-3.5 w-3.5 accent-acid-500"
              />
              Remember this session
            </label>

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'AUTHENTICATING…' : 'AUTHENTICATE'}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-5 border-t border-ink-700 pt-4 text-center text-xs text-slate-500">
            No credentials?{' '}
            <Link to="/register" className="mono text-acid-300 hover:text-acid-400">
              REQUEST ACCESS →
            </Link>
          </div>
          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-600">
            Default local admin is provisioned by the seed script. Never use demo credentials in production.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusLine({ k, v, ok }: { k: string; v: string; ok?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-600">▸</span>
      <span className="text-slate-500">{k}</span>
      <span className="flex-1 border-b border-dashed border-ink-700" />
      <span className={ok ? 'text-acid-400' : 'text-amber-soft'}>{v}</span>
    </div>
  );
}
