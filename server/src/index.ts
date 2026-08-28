import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { runSeed } from './seed/seed.js';
import { Question } from './models/Question.js';
import { refreshNews } from './services/news.js';
import { AIService } from './services/ai/AIService.js';

async function main() {
  const { mode } = await connectDB();

  // Auto-seed on first boot (empty question bank) so the app is usable immediately.
  const count = await Question.countDocuments();
  if (count === 0) {
    console.log('[boot] empty database detected — running seed...');
    await runSeed();
  }

  // Warm the threat-intel cache in the background (best-effort).
  refreshNews().catch(() => {});

  const app = createApp();
  app.listen(env.port, () => {
    console.log('');
    console.log('  ███  F-SOC  ─  Security Engineering Assessment Network');
    console.log(`  ├─ API        http://localhost:${env.port}/api`);
    console.log(`  ├─ DB mode    ${mode === 'memory' ? 'in-memory (dev fallback)' : 'external MongoDB'}`);
    console.log(`  ├─ AI         ${AIService.available() ? `online (${env.ai.model})` : 'fallback (local question bank)'}`);
    console.log(`  └─ Client     ${env.clientOrigin}`);
    console.log('');
  });
}

main().catch((err) => {
  console.error('[fatal] failed to start server:', err);
  process.exit(1);
});
