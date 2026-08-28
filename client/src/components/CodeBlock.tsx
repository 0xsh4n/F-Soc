import { Terminal } from 'lucide-react';

export function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-ink-700 bg-ink-950">
      <div className="flex items-center justify-between border-b border-ink-700 bg-ink-850 px-3 py-1.5">
        <div className="flex items-center gap-2 text-slate-500">
          <Terminal className="h-3.5 w-3.5" />
          <span className="mono text-[10px] uppercase tracking-widest">{lang || 'raw'}</span>
        </div>
        <div className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-blood-dim" />
          <span className="h-2 w-2 rounded-full bg-amber-800" />
          <span className="h-2 w-2 rounded-full bg-acid-dim" />
        </div>
      </div>
      <pre className="max-h-[420px] overflow-x-auto px-4 py-3">
        <code className="mono whitespace-pre text-[12.5px] leading-relaxed text-slate-300">{code}</code>
      </pre>
    </div>
  );
}
