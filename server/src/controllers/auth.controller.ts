import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Settings } from '../models/Settings.js';
import { registerSchema, loginSchema } from '../validation/schemas.js';
import { AuthRequest, COOKIE_NAME, signToken } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { audit } from '../middleware/audit.js';
import { badRequest, unauthorized } from '../utils/errors.js';
import { levelFor } from '../services/skill.js';
import { getOverallAccuracy } from '../services/skill.js';

function setAuthCookie(res: Response, token: string, remember: boolean) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: remember ? 7 * 24 * 3600 * 1000 : undefined, // session cookie if not remembered
    path: '/',
  });
}

export async function register(req: AuthRequest, res: Response): Promise<void> {
  const body = registerSchema.parse(req.body);
  const email = body.email.toLowerCase();

  const clash = await User.findOne({ $or: [{ email }, { employeeId: body.employeeId }] });
  if (clash) throw badRequest('An account with that email or employee ID already exists');

  const passwordHash = await bcrypt.hash(body.password, 12);
  // First registered user (if no admin exists) is not auto-admin; admin is seeded.
  const user = await User.create({
    name: body.name,
    email,
    employeeId: body.employeeId,
    passwordHash,
    role: body.role || 'vapt-engineer',
    isAdmin: false,
    experienceLevel: 3,
  });
  await Settings.create({ userId: user._id, role: body.role || 'vapt-engineer' });

  await audit(req, 'auth.register', { userId: String(user._id) });

  const token = signToken(String(user._id), false);
  setAuthCookie(res, token, true);
  res.status(201).json({ user: await publicUser(String(user._id)), token });
}

export async function login(req: AuthRequest, res: Response): Promise<void> {
  const { identity, password, remember } = loginSchema.parse(req.body);
  const query = identity.includes('@')
    ? { email: identity.toLowerCase() }
    : { employeeId: identity };

  const user = await User.findOne(query).select('+passwordHash');
  if (!user) {
    await audit(req, 'auth.login_failed', { identity });
    throw unauthorized('Invalid credentials');
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    await audit(req, 'auth.login_failed', { identity });
    throw unauthorized('Invalid credentials');
  }

  user.lastLoginAt = new Date();
  await user.save();
  await audit(req, 'auth.login', { userId: String(user._id) });

  const token = signToken(String(user._id), !!user.isAdmin);
  setAuthCookie(res, token, !!remember);
  res.json({ user: await publicUser(String(user._id)), token });
}

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  await audit(req, 'auth.logout');
  res.json({ ok: true });
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: await publicUser(req.userId!) });
}

async function publicUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw unauthorized();
  const accuracy = await getOverallAccuracy(userId);
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    employeeId: user.employeeId,
    role: user.role,
    isAdmin: user.isAdmin,
    experienceLevel: user.experienceLevel,
    streak: user.streak,
    bestStreak: user.bestStreak,
    accuracy,
    securityLevel: accuracy ? levelFor(accuracy) : 'Foundation',
  };
}
