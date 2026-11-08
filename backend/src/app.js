import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { env, r2Enabled } from './config/env.js';
import { uploadsDir } from './config/storage.js';
import { publicRouter, adminRouter } from './routes/index.js';
import { sitemap } from './controllers/public.js';
import { notFound, errorHandler, sanitize } from './middleware/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const allowed = env.frontendUrl.split(',').map((s) => s.trim());
  app.use(cors({ origin: (o, cb) => (!o || allowed.includes(o) ? cb(null, true) : cb(new Error('CORS blocked'))), credentials: true }));

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitize);
  if (!env.isProd && process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  if (!r2Enabled) app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.get('/sitemap.xml', sitemap);
  app.use('/api/admin', adminRouter);
  app.use('/api', publicRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
