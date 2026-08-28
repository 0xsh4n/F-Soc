import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load server/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function bool(v: string | undefined, def = false): boolean {
  if (v === undefined) return def;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}

export const env = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fsoc',

  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: bool(process.env.COOKIE_SECURE, false),

  ai: {
    apiKey: process.env.OPENROUTER_API_KEY || '',
    baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
    referer: process.env.AI_REFERER || 'http://localhost:5173',
    title: process.env.AI_TITLE || 'F-SOC Assessment Platform',
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@security.local',
    employeeId: process.env.ADMIN_EMPLOYEE_ID || 'SEC-001',
    password: process.env.ADMIN_PASSWORD || 'ChangeMe_SEC-001!',
    name: process.env.ADMIN_NAME || 'Security Engineer',
  },
};

export const aiEnabled = () => env.ai.apiKey.trim().length > 0;
