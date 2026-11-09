import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Admin, SiteSettings } from '../models/index.js';
import { HttpError, asyncHandler, sha256, audit } from '../utils/helpers.js';
import { sendMail } from '../utils/external.js';
import { siteBase } from '../utils/site.js';
import { withNewSession, matchSession, GRACE_MS } from '../utils/sessions.js';

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1), remember: z.boolean().optional() });
export const changePwSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(100) });
export const forgotSchema = z.object({ email: z.string().email() });
export const resetSchema = z.object({ token: z.string().min(10), newPassword: z.string().min(8).max(100) });

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const COOKIE = 'msv_refresh';

const DAY = 24 * 60 * 60 * 1000;
// "Keep me signed in": a persistent cookie that is renewed on every refresh, so an active admin stays signed in.
export const REMEMBER_DAYS = 180;
export const SESSION_HOURS = 12;

const baseCookie = {
  httpOnly: true,
  secure: env.isProd || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
  path: '/api/admin/auth',
};
export const cookieFor = (remember) => (remember ? { ...baseCookie, maxAge: REMEMBER_DAYS * DAY } : baseCookie); // no maxAge = browser-session cookie
const cookieOpts = baseCookie;

const signAccess = (admin) => jwt.sign({ sub: String(admin._id), role: admin.role }, env.accessSecret, { expiresIn: '15m' });
const signRefresh = (admin, remember) =>
  jwt.sign({ sub: String(admin._id), jti: crypto.randomUUID(), rem: remember ? 1 : 0 }, env.refreshSecret, { expiresIn: remember ? `${REMEMBER_DAYS}d` : `${SESSION_HOURS}h` });

const publicAdmin = (a) => ({ id: a._id, name: a.name, email: a.email, role: a.role });

const lifeMs = (remember) => (remember ? REMEMBER_DAYS * DAY : SESSION_HOURS * 60 * 60 * 1000);

/** New login: add a session so other devices stay signed in. */
async function startSession(admin, res, remember) {
  const refresh = signRefresh(admin, remember);
  const full = await Admin.findById(admin._id).select('+sessions');
  await Admin.updateOne({ _id: admin._id }, { sessions: withNewSession(full?.sessions, sha256(refresh), new Date(Date.now() + lifeMs(remember))) });
  res.cookie(COOKIE, refresh, cookieFor(remember));
  return signAccess(admin);
}

export const login = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash +failedLogins +lockUntil');
  if (!admin || !admin.isActive) {
    await bcrypt.compare(password, DUMMY_HASH); // keep timing similar for unknown accounts
    throw new HttpError(401, 'Invalid email or password');
  }
  if (admin.lockUntil && admin.lockUntil > new Date()) throw new HttpError(429, 'Too many attempts. Try again later.');
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) {
    const fails = (admin.failedLogins || 0) + 1;
    await Admin.updateOne(
      { _id: admin._id },
      fails >= MAX_FAILS ? { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MS) } : { failedLogins: fails }
    );
    throw new HttpError(401, 'Invalid email or password');
  }
  await Admin.updateOne({ _id: admin._id }, { failedLogins: 0, $unset: { lockUntil: 1 } });
  const accessToken = await startSession(admin, res, Boolean(remember));
  req.admin = admin;
  await audit(req, 'LOGIN', 'Admin', admin._id);
  res.json({ accessToken, admin: publicAdmin(admin) });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new HttpError(401, 'No session');
  let payload;
  try {
    payload = jwt.verify(token, env.refreshSecret);
  } catch {
    throw new HttpError(401, 'Session expired');
  }
  const admin = await Admin.findById(payload.sub).select('+sessions');
  const hit = admin?.isActive ? matchSession(admin.sessions, sha256(token)) : null;
  if (!hit) {
    res.clearCookie(COOKIE, cookieOpts);
    throw new HttpError(401, 'Session invalid');
  }
  // Another tab just refreshed with this same token: hand out an access token, the cookie was already renewed.
  if (hit.kind === 'previous') return res.json({ accessToken: signAccess(admin), admin: publicAdmin(admin) });
  const remember = payload.rem === 1;
  const next = signRefresh(admin, remember);
  const swapped = await Admin.updateOne(
    { _id: admin._id, 'sessions.hash': sha256(token) },
    { $set: { 'sessions.$.hash': sha256(next), 'sessions.$.prevHash': sha256(token), 'sessions.$.prevUntil': new Date(Date.now() + GRACE_MS), 'sessions.$.expires': new Date(Date.now() + lifeMs(remember)) } }
  );
  if (!swapped.modifiedCount) return res.json({ accessToken: signAccess(admin), admin: publicAdmin(admin) }); // lost a race to another tab
  res.cookie(COOKIE, next, cookieFor(remember));
  res.json({ accessToken: signAccess(admin), admin: publicAdmin(admin) });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const p = jwt.verify(token, env.refreshSecret);
      await Admin.updateOne({ _id: p.sub }, { $pull: { sessions: { hash: sha256(token) } } }); // sign out this browser only
    } catch {
      /* ignore */
    }
  }
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
});

export const me = (req, res) => res.json({ admin: publicAdmin(req.admin) });

export const changePassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, admin.passwordHash))) throw new HttpError(400, 'Current password is wrong');
  admin.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await admin.save();
  await Admin.updateOne({ _id: admin._id }, { sessions: [] }); // password changed: sign out everywhere
  await audit(req, 'CHANGE_PASSWORD', 'Admin', admin._id);
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findOne({ email: req.body.email.toLowerCase() });
  if (admin && admin.isActive) {
    const raw = crypto.randomBytes(32).toString('hex');
    await Admin.updateOne({ _id: admin._id }, { resetTokenHash: sha256(raw), resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) });
    const settings = await SiteSettings.findOne({ key: 'main' }).lean();
    const link = `${siteBase(settings)}/admin/reset-password?token=${raw}`;
    const { ok: sent } = await sendMail({ to: admin.email, subject: 'Reset your admin password', text: `Reset link (valid 30 minutes): ${link}` });
    if (!sent && !env.isProd) console.log('[dev] password reset link:', link);
  }
  res.json({ ok: true, message: 'If the email exists, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findOne({ resetTokenHash: sha256(req.body.token), resetTokenExpires: { $gt: new Date() } }).select(
    '+resetTokenHash +resetTokenExpires'
  );
  if (!admin) throw new HttpError(400, 'Reset link is invalid or expired');
  admin.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  admin.resetTokenHash = undefined;
  admin.resetTokenExpires = undefined;
  await admin.save();
  await Admin.updateOne({ _id: admin._id }, { sessions: [] });
  res.json({ ok: true });
});
