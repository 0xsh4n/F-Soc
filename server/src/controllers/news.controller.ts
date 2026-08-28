import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { getNews, refreshNews } from '../services/news.js';
import type { NewsItemDTO } from '@fsoc/shared';

export async function listNews(req: AuthRequest, res: Response): Promise<void> {
  const force = req.query.refresh === 'true';
  const { source } = await refreshNews(force).catch(() => ({ source: 'offline' as const }));
  const items = await getNews(40);
  const dto: NewsItemDTO[] = items.map((n: any) => ({
    id: String(n._id),
    title: n.title,
    source: n.source,
    publishedAt: new Date(n.publishedAt).toISOString(),
    cve: n.cve || undefined,
    severity: n.severity || undefined,
    technology: n.technology || undefined,
    why: n.why || undefined,
    detection: n.detection || undefined,
    mitigation: n.mitigation || undefined,
    relevance: n.relevance || undefined,
    link: n.link,
  }));
  res.json({ feedSource: source, items: dto });
}
