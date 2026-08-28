import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShieldAlert, Database, Radio, LineChart, Crosshair,
  Wrench, Settings as SettingsIcon, LogOut, Menu, X, Cpu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/assessment', label: 'Morning Assessment', icon: ShieldAlert },
  { to: '/bank', label: 'Question Bank', icon: Database },
  { to: '/intel', label: 'Threat Intelligence', icon: Radio },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/weak-areas', label: 'Weak Areas', icon: Crosshair },
  { to: '/tools', label: 'Tools', icon: Wrench },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<'online' | 'fallback' | '...'>('...');

  useEffect(() => {
    api.get('/health').then(({ data }) => setAiStatus(data.ai)).catch(() => setAiStatus('fallback'));
  }, []);

  async function onLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="scanlines flex min-h-screen bg-ink-950">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-ink-700 bg-ink-900/95 backdrop-blur
          transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-ink-700 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-acid-dim bg-acid-dim/20 text-acid-400">
            <span className="mono text-sm font-bold">F</span>
          </div>
          <div className="leading-tight">
            <div className="mono text-sm font-bold tracking-wide text-slate-100">F-SOC</div>
            <div className="label !text-[8px]">Assessment Network</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-acid-dim/20 text-acid-300 shadow-[inset_2px_0_0_0_#3ddc84]'
                    : 'text-slate-400 hover:bg-ink-800/70 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="absolute inset-x-0 bottom-0 border-t border-ink-700 p-3">
          <div className="panel mb-2 flex items-center gap-2 px-3 py-2">
            <Cpu className={`h-3.5 w-3.5 ${aiStatus === 'online' ? 'text-acid-400' : 'text-amber-soft'}`} />
            <span className="label !tracking-widest">AI ENGINE</span>
            <span className={`mono ml-auto text-[10px] ${aiStatus === 'online' ? 'text-acid-400' : 'text-amber-soft'}`}>
              {aiStatus === 'online' ? 'ONLINE' : aiStatus === '...' ? '···' : 'LOCAL'}
            </span>
          </div>
          <button onClick={onLogout} className="btn-ghost w-full !justify-start text-blood-400">
            <LogOut className="h-4 w-4" /> Terminate Session
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-700 bg-ink-950/85 px-4 backdrop-blur lg:px-8">
          <button className="btn-ghost !px-2 lg:hidden" onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <div className="mono hidden text-[11px] text-slate-500 sm:block">
            <span className="text-acid-500">●</span> SYSTEM ONLINE
            <span className="mx-2 text-ink-600">│</span>
            SESSION: <span className="text-slate-300">{user?.employeeId}</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="mono text-xs text-slate-200">{user?.name}</div>
              <div className="label !text-[9px]">{user?.securityLevel} · {user?.accuracy}% ACC</div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-600 bg-ink-800 mono text-xs text-acid-300">
              {user?.name?.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
