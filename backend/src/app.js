import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env, r2Enabled } from './config/env.js';
import { uploadsDir } from './config/storage.js';
import { publicRouter, adminRouter } from './routes/index.js';
import { sitemap, robots } from './controllers/public.js';
import { notFound, errorHandler, sanitize } from './middleware/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  // FRONTEND_URL may hold several origins; ignore trailing slashes and case (a common dashboard typo that breaks CORS)
  const norm = (s) => s.trim().replace(/\/+$/, '').toLowerCase();
  const allowed = env.frontendUrl.split(',').map(norm).filter(Boolean);
  app.use(cors({ origin: (o, cb) => (!o || allowed.includes(norm(o)) ? cb(null, true) : cb(null, false)), credentials: true }));

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitize);
  if (!env.isProd && process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: env.limits.api, standardHeaders: true, legacyHeaders: false }));

  if (!r2Enabled && !env.isProd) app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  // Used by Render's health check: 503 until MongoDB is connected
  app.get('/api/health', (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.status(db || process.env.NODE_ENV === 'test' ? 200 : 503).json({ ok: db, db: db ? 'connected' : 'disconnected' });
  });
  app.get('/sitemap.xml', sitemap);
  app.get('/robots.txt', robots);
  app.use('/api/admin', adminRouter);
  app.use('/api', publicRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
