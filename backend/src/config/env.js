import dotenv from 'dotenv';
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

function required(name, fallbackDev, { minLength = 0 } = {}) {
  const v = process.env[name];
  if (v) {
    if (isProd && v.length < minLength) throw new Error(`${name} must be at least ${minLength} characters in production`);
    return v;
  }
  if (!isProd && fallbackDev) return fallbackDev;
  throw new Error(`Missing required env var: ${name}`);
}

const num = (name, def) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : def;
};

export const env = {
  isProd,
  port: num('PORT', 5000),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/mastershubhamverma'),
  accessSecret: required('JWT_ACCESS_SECRET', 'dev-access-secret-change-me', { minLength: 32 }),
  refreshSecret: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me', { minLength: 32 }),
  frontendUrl: required('FRONTEND_URL', 'http://localhost:5173'),
  publicApiUrl: process.env.PUBLIC_API_URL || `http://localhost:${num('PORT', 5000)}`,
  r2: {
    accountId: process.env.R2_ACCOUNT_ID,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET_NAME,
    publicUrl: process.env.R2_PUBLIC_URL,
  },
  // 'none' (default in production) works when the site and API are on different domains (e.g. two *.onrender.com hosts).
  // Use 'lax' when both share a parent domain (www.example.com + api.example.com): Safari blocks cross-site cookies.
  cookieSameSite: ['none', 'lax', 'strict'].includes(process.env.COOKIE_SAMESITE) ? process.env.COOKIE_SAMESITE : isProd ? 'none' : 'lax',
  turnstileSecret: process.env.TURNSTILE_SECRET_KEY,
  // Brevo (https://www.brevo.com) transactional email API. When BREVO_API_KEY is set it is used; otherwise SMTP below (if configured).
  // EMAIL_FROM must be a sender/domain verified in Brevo.
  brevo: { apiKey: process.env.BREVO_API_KEY },
  mail: {
    from: process.env.EMAIL_FROM,
    fromName: process.env.EMAIL_FROM_NAME,
    notifyTo: process.env.NOTIFY_EMAIL,
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: num('SMTP_PORT', 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM,
    notifyTo: process.env.NOTIFY_EMAIL,
  },
  limits: {
    api: num('API_RATE_LIMIT', 300), // requests / minute / IP
    forms: num('FORM_RATE_LIMIT', 20), // public enquiry + contact posts / 15 min / IP
    login: num('LOGIN_RATE_LIMIT', 30), // admin auth posts / 15 min / IP
  },
};

export const r2Enabled = Boolean(
  env.r2.accountId && env.r2.accessKeyId && env.r2.secretAccessKey && env.r2.bucket && env.r2.publicUrl
);

// Uploads need durable storage. Local disk is only allowed outside production because
// hosts such as Render wipe the filesystem on every deploy/restart.
export const uploadsEnabled = r2Enabled || !isProd;
