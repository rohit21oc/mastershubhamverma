import { env } from '../config/env.js';

/** Normalises a user-entered website address: adds https://, drops path/query and trailing slash. Returns '' if invalid. */
export function normalizeSiteUrl(v) {
  let s = String(v ?? '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return '';
    return u.origin.toLowerCase();
  } catch {
    return '';
  }
}

/** The public website address: the domain saved in Admin > SEO, else the first FRONTEND_URL. */
export function siteBase(settings) {
  return normalizeSiteUrl(settings?.seo?.canonicalBase) || normalizeSiteUrl(env.frontendUrl.split(',')[0]);
}
