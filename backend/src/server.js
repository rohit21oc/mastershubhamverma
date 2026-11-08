import mongoose from 'mongoose';
import { env, r2Enabled } from './config/env.js';
import { createApp } from './app.js';

async function main() {
  if (env.isProd && !r2Enabled) {
    console.warn('[warn] R2_* is not configured. Image uploads are disabled in production (local disk is ephemeral on Render).');
  }
  // fail fast with a clear message if Atlas is unreachable or the credentials are wrong
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected');
  mongoose.connection.on('disconnected', () => console.error('[db] disconnected'));
  mongoose.connection.on('reconnected', () => console.log('[db] reconnected'));

  const server = createApp().listen(env.port, '0.0.0.0', () => console.log(`API listening on :${env.port}`));

  // Render sends SIGTERM on every deploy: stop accepting requests, then close the DB
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((e) => {
  console.error('Startup failed:', e.message);
  process.exit(1);
});
