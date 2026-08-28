import { NewsItem } from '../models/NewsItem.js';

let lastFetch = 0;
const TTL_MS = 60 * 60 * 1000; // refresh at most hourly

/**
 * Refresh threat intel from CISA KEV (public JSON, no key required).
 * Best-effort: on any failure we keep whatever is already stored (seed + prior).
 */
export async function refreshNews(force = false): Promise<{ added: number; source: string }> {
  const now = Date.now();
  if (!force && now - lastFetch < TTL_MS) return { added: 0, source: 'cache' };
  lastFetch = now;

  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
      { signal: controller.signal },
    );
    clearTimeout(t);
    if (!res.ok) throw new Error(`KEV ${res.status}`);
    const data = (await res.json()) as {
      vulnerabilities?: {
        cveID: string;
        vendorProject: string;
        product: string;
        vulnerabilityName: string;
        dateAdded: string;
        shortDescription: string;
        requiredAction: string;
        notes?: string;
      }[];
    };
    const items = (data.vulnerabilities || [])
      .sort((a, b) => (a.dateAdded < b.dateAdded ? 1 : -1))
      .slice(0, 25);

    let added = 0;
    for (const v of items) {
      const link = `https://nvd.nist.gov/vuln/detail/${v.cveID}`;
      const r = await NewsItem.updateOne(
        { link },
        {
          $set: {
            title: `${v.vulnerabilityName} (${v.vendorProject} ${v.product})`,
            source: 'CISA KEV',
            publishedAt: new Date(v.dateAdded),
            cve: v.cveID,
            severity: 'Actively Exploited',
            technology: `${v.vendorProject} ${v.product}`,
            why: v.shortDescription,
            mitigation: v.requiredAction,
            detection: 'Inventory affected product/version; alert on exposed instances.',
            relevance: 'Actively exploited — prioritize in vulnerability management.',
            fetchedAt: new Date(),
          },
        },
        { upsert: true },
      );
      if (r.upsertedCount) added++;
    }
    return { added, source: 'CISA KEV' };
  } catch {
    return { added: 0, source: 'offline' };
  }
}

export async function getNews(limit = 30) {
  return NewsItem.find().sort({ publishedAt: -1 }).limit(limit).lean();
}
