import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { HttpError } from './helpers.js';

let transporter;
const smtpOn = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

export async function sendMail({ to, subject, text }) {
  if (!smtpOn() || !to) return false;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  try {
    await transporter.sendMail({ from: env.smtp.from || env.smtp.user, to, subject, text });
    return true;
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return false;
  }
}

// Verifies Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
export async function turnstileGuard(req, _res, next) {
  if (!env.turnstileSecret) return next();
  try {
    const token = req.body?.turnstileToken;
    if (!token) throw new HttpError(400, 'Spam check required');
    const body = new URLSearchParams({ secret: env.turnstileSecret, response: token, remoteip: req.ip });
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = await r.json();
    if (!data.success) throw new HttpError(400, 'Spam check failed');
    next();
  } catch (e) {
    next(e);
  }
}
