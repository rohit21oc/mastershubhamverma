// Shared test helpers. Never touches a real database: DB tests refuse any database whose name does not contain "test".
import { MongoMemoryServer } from 'mongodb-memory-server';

export function baseEnv(extra = {}) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret-1234',
    JWT_REFRESH_SECRET: 'test-refresh-secret-test-refresh-secret-1234',
    FRONTEND_URL: 'http://localhost:5173',
    API_RATE_LIMIT: '100000',
    FORM_RATE_LIMIT: '100000',
    LOGIN_RATE_LIMIT: '100000',
    ...extra,
  });
}

export function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

export const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

/**
 * Returns { uri, stop }. Uses TEST_MONGODB_URI (e.g. a dedicated Atlas test cluster/user) when set,
 * otherwise an in-memory MongoDB. Each test file gets its own database so files can run in parallel.
 */
export async function testDb(name) {
  const dbName = `msv_test_${name}`;
  if (process.env.TEST_MONGODB_URI) {
    const u = new URL(process.env.TEST_MONGODB_URI);
    u.pathname = `/${dbName}`;
    return { uri: u.toString(), dbName, stop: async () => {} };
  }
  const mongod = await MongoMemoryServer.create();
  const u = new URL(mongod.getUri());
  u.pathname = `/${dbName}`;
  return { uri: u.toString(), dbName, stop: () => mongod.stop() };
}

/** Boots the app against a fresh test database and creates one admin. */
export async function boot(name, extraEnv = {}) {
  const db = await testDb(name);
  if (!db.dbName.includes('test')) throw new Error('Refusing to run against a non-test database');
  baseEnv({ MONGODB_URI: db.uri, ...extraEnv });
  const mongoose = (await import('mongoose')).default;
  await mongoose.connect(db.uri);
  await mongoose.connection.dropDatabase();
  const models = await import('../src/models/index.js');
  const bcrypt = (await import('bcryptjs')).default;
  await Promise.all(Object.values(models).filter((m) => m?.syncIndexes).map((m) => m.syncIndexes()));
  const admin = await models.Admin.create({ name: 'Test Admin', email: 'admin@test.com', passwordHash: await bcrypt.hash('Passw0rd!123', 4), role: 'SUPER_ADMIN' });
  const { createApp } = await import('../src/app.js');
  const { server, base } = await listen(createApp());

  const state = { token: null };
  const call = async (path, { method = 'GET', body, token = state.token, headers = {}, raw } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
    if (raw) return res;
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, json, text, headers: res.headers };
  };
  const login = async (email = 'admin@test.com', password = 'Passw0rd!123') => {
    const r = await call('/api/admin/auth/login', { method: 'POST', body: { email, password }, token: null });
    if (r.status === 200) state.token = r.json.accessToken;
    return r;
  };
  const stop = async () => {
    server.close();
    if (db.dbName.includes('test')) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await db.stop();
  };
  return { call, login, state, stop, models, admin, base, mongoose };
}
