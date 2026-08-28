import { useState } from 'react';
import { Wrench, Search } from 'lucide-react';
import { Panel, SectionTitle } from '../components/primitives';

interface Tool { name: string; stage: string; blurb: string; example?: string }

const TOOLS: { group: string; items: Tool[] }[] = [
  {
    group: 'Recon & Discovery',
    items: [
      { name: 'Amass', stage: 'Subdomain enum', blurb: 'In-depth attack surface mapping and asset discovery.', example: 'amass enum -d target.com' },
      { name: 'Subfinder', stage: 'Subdomain enum', blurb: 'Fast passive subdomain enumeration from many sources.', example: 'subfinder -d target.com' },
      { name: 'httpx', stage: 'Probing', blurb: 'Fast multi-purpose HTTP toolkit; probe live hosts, titles, tech.', example: 'httpx -l hosts.txt -title -tech-detect' },
      { name: 'dnsx', stage: 'DNS', blurb: 'Fast DNS resolver/toolkit for bruteforce and record queries.' },
      { name: 'Naabu', stage: 'Port scan', blurb: 'Fast SYN/CONNECT port scanner for quick service discovery.' },
    ],
  },
  {
    group: 'Web & API Testing',
    items: [
      { name: 'Burp Suite', stage: 'Intercept', blurb: 'Intercepting proxy; the core web/API testing workbench.' },
      { name: 'OWASP ZAP', stage: 'DAST', blurb: 'Open-source proxy and dynamic scanner.' },
      { name: 'ffuf', stage: 'Fuzzing', blurb: 'Fast web fuzzer for content and parameter discovery.', example: 'ffuf -u https://t/FUZZ -w list.txt' },
      { name: 'feroxbuster', stage: 'Content disc.', blurb: 'Recursive content discovery in Rust.' },
      { name: 'nuclei', stage: 'Scanning', blurb: 'Template-based scanner for known CVEs/exposures.', example: 'nuclei -u https://t -t cves/' },
      { name: 'sqlmap', stage: 'Exploitation', blurb: 'Automated SQL injection detection and exploitation.', example: 'sqlmap -u "https://t/?id=1" --batch' },
      { name: 'Nikto', stage: 'Scanning', blurb: 'Web server misconfiguration scanner.' },
    ],
  },
  {
    group: 'Network',
    items: [
      { name: 'Nmap', stage: 'Scanning', blurb: 'Host discovery, port scan, service/version + NSE scripts.', example: 'nmap -sC -sV -p- target' },
      { name: 'Wireshark', stage: 'Analysis', blurb: 'Deep packet inspection and protocol analysis.' },
      { name: 'Gobuster', stage: 'Bruteforce', blurb: 'Directory/DNS/vhost brute forcing.' },
    ],
  },
  {
    group: 'AD / Windows',
    items: [
      { name: 'BloodHound', stage: 'Attack path', blurb: 'Graphs AD relationships to find privesc paths.' },
      { name: 'Impacket', stage: 'Toolkit', blurb: 'Python classes for network protocols; many AD attack scripts.' },
      { name: 'NetExec (CME)', stage: 'Post-ex', blurb: 'Swiss-army knife for AD/SMB/WinRM at scale.' },
      { name: 'Responder', stage: 'MITM', blurb: 'LLMNR/NBT-NS/mDNS poisoner for credential capture.' },
    ],
  },
  {
    group: 'Cloud / Container / DevSecOps',
    items: [
      { name: 'Trivy', stage: 'SCA/Image', blurb: 'Vulnerability & misconfig scanner for images, IaC, repos.', example: 'trivy image myapp:latest' },
      { name: 'Grype', stage: 'SCA', blurb: 'Container/filesystem vulnerability scanner.' },
      { name: 'Semgrep', stage: 'SAST', blurb: 'Fast, rule-based static analysis across many languages.', example: 'semgrep --config auto .' },
    ],
  },
  {
    group: 'Mobile / RE',
    items: [
      { name: 'MobSF', stage: 'Mobile', blurb: 'Automated static/dynamic analysis for Android/iOS.' },
      { name: 'Frida', stage: 'Instrumentation', blurb: 'Dynamic instrumentation toolkit; hook runtime, bypass pinning.' },
      { name: 'ADB', stage: 'Android', blurb: 'Android Debug Bridge for device/app interaction.' },
      { name: 'Ghidra', stage: 'RE', blurb: 'NSA reverse-engineering suite / disassembler-decompiler.' },
    ],
  },
];

export default function Tools() {
  const [q, setQ] = useState('');
  const query = q.toLowerCase();
  const groups = TOOLS.map((g) => ({
    ...g,
    items: g.items.filter((t) => !query || t.name.toLowerCase().includes(query) || t.blurb.toLowerCase().includes(query) || t.stage.toLowerCase().includes(query)),
  })).filter((g) => g.items.length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="mono flex items-center gap-2 text-xl font-bold text-slate-100">
          <Wrench className="h-5 w-5 text-acid-400" /> SECURITY TOOLING
        </h1>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600" />
          <input className="input !w-64 pl-8" placeholder="Search tools…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {groups.map((g) => (
        <div key={g.group}>
          <SectionTitle>{g.group}</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((t) => (
              <Panel key={t.name} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="mono text-sm font-semibold text-slate-100">{t.name}</span>
                  <span className="chip border-acid-dim/50 text-acid-300">{t.stage}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{t.blurb}</p>
                {t.example && (
                  <code className="mono mt-2 block overflow-x-auto rounded border border-ink-700 bg-ink-950 px-2 py-1 text-[11px] text-acid-300">
                    $ {t.example}
                  </code>
                )}
              </Panel>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
