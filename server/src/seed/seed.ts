import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Settings } from '../models/Settings.js';
import { Question } from '../models/Question.js';
import { NewsItem } from '../models/NewsItem.js';
import { QUESTION_BANK } from './questionBank.js';
import { NEWS_SEED } from './newsSeed.js';
import { hashContent } from '../utils/helpers.js';

/**
 * Idempotent seed: default admin, question bank, and fallback news.
 * Safe to run repeatedly (upserts by natural keys).
 */
export async function runSeed(): Promise<void> {
  // 1) Admin user
  const existing = await User.findOne({ employeeId: env.admin.employeeId });
  if (!existing) {
    const passwordHash = await bcrypt.hash(env.admin.password, 12);
    const admin = await User.create({
      employeeId: env.admin.employeeId,
      email: env.admin.email,
      name: env.admin.name,
      passwordHash,
      isAdmin: true,
      role: 'vapt-engineer',
      experienceLevel: 4,
    });
    await Settings.create({ userId: admin._id, role: 'vapt-engineer', experienceLevel: 4 });
    console.log(`[seed] created admin  ${env.admin.employeeId} / ${env.admin.email}`);
  } else {
    console.log(`[seed] admin ${env.admin.employeeId} already exists — skipping`);
  }

  // 2) Question bank (upsert by content hash)
  let inserted = 0;
  for (const q of QUESTION_BANK) {
    const hash = hashContent(q.category, q.prompt);
    const res = await Question.updateOne(
      { hash },
      {
        $setOnInsert: {
          ...q,
          source: q.source || 'F-SOC',
          aiGenerated: false,
          hash,
          ownerId: null,
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) inserted++;
  }
  const total = await Question.countDocuments({ ownerId: null });
  console.log(`[seed] question bank: +${inserted} new, ${total} total global questions`);

  // 3) News fallback
  let news = 0;
  for (const n of NEWS_SEED) {
    const res = await NewsItem.updateOne(
      { link: n.link },
      { $setOnInsert: { ...n, publishedAt: new Date(n.publishedAt), fetchedAt: new Date() } },
      { upsert: true },
    );
    if (res.upsertedCount) news++;
  }
  console.log(`[seed] news: +${news} new items`);
}

// Allow running directly:  npm run seed
const isMain = process.argv[1] && process.argv[1].endsWith('seed.ts');
if (isMain) {
  (async () => {
    await connectDB();
    await runSeed();
    await disconnectDB();
    await mongoose.connection.close().catch(() => {});
    console.log('[seed] done');
    process.exit(0);
  })().catch((e) => {
    console.error('[seed] failed', e);
    process.exit(1);
  });
}
