import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, ArrowRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../api/client';
import { SECURITY_ROLES, ROLE_LABELS } from '@fsoc/shared';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', employeeId: '', password: '', role: 'vapt-engineer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="scanlines relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 px-4 py-10">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="panel-glow relative z-10 w-full max-w-md p-7 animate-fade-up">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded border border-acid-dim bg-acid-dim/20 text-acid-400">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="mono text-sm font-semibold text-slate-100">REQUEST ACCESS</div>
            <div className="label !text-[9px]">Provision an operator account</div>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-md border border-blood-dim bg-blood-dim/15 px-3 py-2 text-xs text-blood-400">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="mono">{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Full Name">
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required minLength={2} placeholder="Jordan Vega" />
          </Field>
          <Field label="Email">
            <input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required placeholder="operator@security.local" />
          </Field>
          <Field label="Employee ID">
            <input className="input" value={form.employeeId} onChange={(e) => set('employeeId', e.target.value)} required placeholder="SEC-042" />
          </Field>
          <Field label="Role">
            <select className="input" value={form.role} onChange={(e) => set('role', e.target.value)}>
              {SECURITY_ROLES.map((r) => (
                <option key={r} value={r} className="bg-ink-900">
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Password">
            <input className="input" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} placeholder="min 8 characters" />
          </Field>

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? 'PROVISIONING…' : 'CREATE ACCOUNT'}
            {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-5 border-t border-ink-700 pt-4 text-center text-xs text-slate-500">
          Already provisioned?{' '}
          <Link to="/login" className="mono text-acid-300 hover:text-acid-400">
            ← RETURN TO LOGIN
          </Link>
        </div>
      </div>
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
