import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { getUri: (db?: string) => string; stop: () => Promise<boolean> } | null = null;

/**
 * Connect to MongoDB.
 * In development, if the configured URI is unreachable, transparently fall
 * back to an in-memory MongoDB so the platform runs with zero external setup.
 */
export async function connectDB(): Promise<{ mode: 'external' | 'memory' }> {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 2500 });
    console.log(`[db] connected to MongoDB at ${redact(env.mongoUri)}`);
    return { mode: 'external' };
  } catch (err) {
    if (env.isProd) {
      console.error('[db] failed to connect to MongoDB in production:', (err as Error).message);
      throw err;
    }
    console.warn(
      `[db] could not reach ${redact(env.mongoUri)} — starting in-memory MongoDB for development.`,
    );
  }

  // Give the bundled mongod generous headroom to launch (cold start can be slow).
  process.env.MONGOMS_STARTUP_TIMEOUT ||= '60000';

  // Dynamic import so production installs don't require the dev dependency.
  const { MongoMemoryServer } = await import('mongodb-memory-server');

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
      memoryServer = mem;
      const uri = mem.getUri('fsoc');
      await mongoose.connect(uri);
      console.log('[db] connected to in-memory MongoDB (development fallback)');
      return { mode: 'memory' };
    } catch (e) {
      lastErr = e;
      console.warn(`[db] in-memory MongoDB start attempt ${attempt}/3 failed: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw lastErr;
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

function redact(uri: string): string {
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@');
}
