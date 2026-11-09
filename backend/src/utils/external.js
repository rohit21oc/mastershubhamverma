import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { HttpError } from './helpers.js';

let transporter;
const smtpOn = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
const brevoOn = () => Boolean(env.brevo.apiKey);
export const mailEnabled = () => brevoOn() || smtpOn();

// "Name <a@b.com>" or "a@b.com" -> { name, email }
export function parseSender(raw, fallbackName) {
  const m = String(raw || '').match(/^\s*(?:"?([^"<]*)"?\s*)?<([^>]+)>\s*$/);
  if (m) return { name: (m[1] || fallbackName || '').trim() || undefined, email: m[2].trim() };
  return { name: fallbackName || undefined, email: String(raw || '').trim() };
}

/**
 * Sends one email. Never throws. Returns { ok, provider, id?, error? }.
 * Uses the Brevo transactional API when BREVO_API_KEY is set, else SMTP, else reports "not configured".
 */
export async function sendMail({ to, toName, subject, text, html, replyTo, tags }) {
  if (!to) return { ok: false, error: 'No recipient' };
  const sender = parseSender(env.mail.from || env.smtp.from || env.smtp.user, env.mail.fromName);
  if (brevoOn()) {
    if (!sender.email) return { ok: false, provider: 'brevo', error: 'EMAIL_FROM is not set' };
    try {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.brevo.apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender,
          to: [{ email: to, ...(toName ? { name: toName } : {}) }],
          ...(replyTo ? { replyTo: { email: replyTo } } : {}),
          subject,
          textContent: text,
          ...(html ? { htmlContent: html } : {}),
          ...(tags?.length ? { tags } : {}),
        }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        console.error('[mail] brevo rejected:', r.status, data.message || '');
        return { ok: false, provider: 'brevo', error: `Brevo ${r.status}: ${data.message || 'request failed'}`.slice(0, 200) };
      }
      return { ok: true, provider: 'brevo', id: data.messageId };
    } catch (e) {
      console.error('[mail] brevo failed:', e.message);
      return { ok: false, provider: 'brevo', error: String(e.message).slice(0, 200) };
    }
  }
  if (!smtpOn()) return { ok: false, provider: 'none', error: 'Email is not configured (set BREVO_API_KEY)' };
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  try {
    await transporter.sendMail({ from: env.smtp.from || env.smtp.user, to, subject, text, html, replyTo });
    return { ok: true, provider: 'smtp' };
  } catch (e) {
    console.error('[mail] smtp failed:', e.message);
    return { ok: false, provider: 'smtp', error: String(e.message).slice(0, 200) };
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
