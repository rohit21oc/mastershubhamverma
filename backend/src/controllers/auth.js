import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { HttpError, asyncHandler, sha256, audit } from '../utils/helpers.js';
import { sendMail } from '../utils/external.js';

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const changePwSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(100) });
export const forgotSchema = z.object({ email: z.string().email() });
export const resetSchema = z.object({ token: z.string().min(10), newPassword: z.string().min(8).max(100) });

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const COOKIE = 'msv_refresh';

const cookieOpts = {
  httpOnly: true,
  secure: env.isProd || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
  path: '/api/admin/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const signAccess = (admin) => jwt.sign({ sub: String(admin._id), role: admin.role }, env.accessSecret, { expiresIn: '15m' });
const signRefresh = (admin) => jwt.sign({ sub: String(admin._id), jti: crypto.randomUUID() }, env.refreshSecret, { expiresIn: '7d' });

const publicAdmin = (a) => ({ id: a._id, name: a.name, email: a.email, role: a.role });

async function issueTokens(admin, res) {
  const refresh = signRefresh(admin);
  await Admin.updateOne({ _id: admin._id }, { refreshTokenHash: sha256(refresh) });
  res.cookie(COOKIE, refresh, cookieOpts);
  return signAccess(admin);
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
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
  const accessToken = await issueTokens(admin, res);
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
  const admin = await Admin.findById(payload.sub).select('+refreshTokenHash');
  if (!admin || !admin.isActive || admin.refreshTokenHash !== sha256(token)) {
    if (admin) await Admin.updateOne({ _id: admin._id }, { $unset: { refreshTokenHash: 1 } }); // reuse detected
    res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
    throw new HttpError(401, 'Session invalid');
  }
  const accessToken = await issueTokens(admin, res);
  res.json({ accessToken, admin: publicAdmin(admin) });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const p = jwt.verify(token, env.refreshSecret);
      await Admin.updateOne({ _id: p.sub }, { $unset: { refreshTokenHash: 1 } });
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
  admin.refreshTokenHash = undefined;
  await admin.save();
  await audit(req, 'CHANGE_PASSWORD', 'Admin', admin._id);
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findOne({ email: req.body.email.toLowerCase() });
  if (admin && admin.isActive) {
    const raw = crypto.randomBytes(32).toString('hex');
    await Admin.updateOne({ _id: admin._id }, { resetTokenHash: sha256(raw), resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) });
    const link = `${env.frontendUrl}/admin/reset-password?token=${raw}`;
    const sent = await sendMail({ to: admin.email, subject: 'Reset your admin password', text: `Reset link (valid 30 minutes): ${link}` });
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
  admin.refreshTokenHash = undefined;
  await admin.save();
  res.json({ ok: true });
});
