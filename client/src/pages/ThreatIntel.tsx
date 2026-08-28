import { useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, ShieldAlert, Radio } from 'lucide-react';
import { api } from '../api/client';
import { Panel, Spinner, EmptyState } from '../components/primitives';
import type { NewsItemDTO } from '@fsoc/shared';

export default function ThreatIntel() {
  const [items, setItems] = useState<NewsItemDTO[]>([]);
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(refresh = false) {
    refresh ? setRefreshing(true) : setLoading(true);
    try {
      const { data } = await api.get('/news', { params: refresh ? { refresh: 'true' } : {} });
      setItems(data.items);
      setSource(data.feedSource);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mono flex items-center gap-2 text-xl font-bold text-slate-100">
            <Radio className="h-5 w-5 text-acid-400" /> THREAT INTELLIGENCE
          </h1>
          <p className="mono text-xs text-slate-500">
            FEED: <span className={source === 'offline' ? 'text-amber-soft' : 'text-acid-400'}>{source || '…'}</span>
            {source === 'offline' && ' — showing cached/curated intel'}
          </p>
        </div>
        <button className="btn-ghost" onClick={() => load(true)} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {loading ? (
        <Spinner label="Syncing threat intelligence" />
      ) : items.length === 0 ? (
        <EmptyState title="No intel available" hint="The live feed may be offline. Try refresh." icon={<ShieldAlert className="h-6 w-6" />} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((n) => (
            <Panel key={n.id} className="flex flex-col p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="chip border-acid-dim/60 text-acid-300">{n.source}</span>
                {n.cve && <span className="chip border-blood-dim text-blood-400">{n.cve}</span>}
                {n.severity && (
                  <span className={`chip ${n.severity === 'Actively Exploited' ? 'border-blood-500 text-blood-400' : 'border-amber-800 text-amber-soft'}`}>
                    {n.severity}
                  </span>
                )}
                <span className="mono ml-auto text-[10px] text-slate-600">{new Date(n.publishedAt).toLocaleDateString()}</span>
              </div>
              <h3 className="text-sm font-semibold leading-snug text-slate-100">{n.title}</h3>
              {n.technology && <div className="mono mt-1 text-[11px] text-slate-500">AFFECTED: {n.technology}</div>}

              <div className="mt-3 space-y-2 text-xs">
                {n.why && <Line label="WHY IT MATTERS">{n.why}</Line>}
                {n.detection && <Line label="DETECTION">{n.detection}</Line>}
                {n.mitigation && <Line label="MITIGATION">{n.mitigation}</Line>}
              </div>

              <a href={n.link} target="_blank" rel="noreferrer" className="mono mt-3 inline-flex items-center gap-1 text-[11px] text-acid-300 hover:text-acid-400">
                SOURCE <ExternalLink className="h-3 w-3" />
              </a>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}: </span>
      <span className="text-slate-400">{children}</span>
    </div>
  );
}
