import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { HttpError } from '../utils/helpers.js';

export async function requireAdmin(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new HttpError(401, 'Authentication required');
    let payload;
    try {
      payload = jwt.verify(token, env.accessSecret);
    } catch {
      throw new HttpError(401, 'Session expired');
    }
    const admin = await Admin.findById(payload.sub);
    if (!admin || !admin.isActive) throw new HttpError(401, 'Account not available');
    req.admin = admin;
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.admin?.role) ? next() : next(new HttpError(403, 'Not allowed'));

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return next(new HttpError(400, details[0]?.message || 'Invalid input', details));
  }
  req[source] = result.data;
  next();
};

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'Route not found'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError' || err.name === 'ZodError' || err.name === 'MulterError') status = 400;
  if (err.name === 'ZodError') message = 'Invalid input';
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id';
  }
  if (err.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    message = 'File too large (max 25 MB)';
  }
  if (status >= 500) {
    console.error('[error]', err.message);
    if (env.isProd) message = 'Server error';
  }
  res.status(status).json({ error: message, details: err.details });
}

// Express 5 compatible NoSQL-injection guard: strips $-operators / dotted keys from bodies, rejects them in queries.
const dirty = (k) => k.startsWith('$') || k.includes('.');
function clean(v) {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).filter(([k]) => !dirty(k)).map(([k, x]) => [k, clean(x)]));
  }
  return v;
}
function hasDirty(v) {
  if (Array.isArray(v)) return v.some(hasDirty);
  if (v && typeof v === 'object') return Object.entries(v).some(([k, x]) => dirty(k) || hasDirty(x));
  return false;
}
export function sanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body);
  if (hasDirty(req.query)) return next(new HttpError(400, 'Invalid query'));
  next();
}
