import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected');
  createApp().listen(env.port, () => console.log(`API listening on :${env.port}`));
}

main().catch((e) => {
  console.error('Startup failed:', e.message);
  process.exit(1);
});
