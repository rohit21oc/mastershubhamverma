// Production configuration handling, checked in child processes so each gets a clean environment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GOOD = {
  NODE_ENV: 'production', MONGODB_URI: 'mongodb://127.0.0.1:1/x', FRONTEND_URL: 'https://site.example',
  JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40),
};
const run = (env, code = "const m = await import('./src/config/env.js'); console.log(JSON.stringify({ up: m.uploadsEnabled, r2: m.r2Enabled, ss: m.env.cookieSameSite }))") =>
  spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });

test('production refuses to start without required variables', () => {
  for (const missing of ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'FRONTEND_URL']) {
    const { [missing]: _drop, ...env } = GOOD;
    const r = run(env);
    assert.notEqual(r.status, 0, missing);
    assert.match(r.stderr, new RegExp(`Missing required env var: ${missing}`));
  }
});

test('production refuses short JWT secrets', () => {
  const r = run({ ...GOOD, JWT_ACCESS_SECRET: 'short' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /at least 32/);
});

test('production without R2 disables uploads (no ephemeral disk fallback); with R2 enables them', () => {
  const off = JSON.parse(run(GOOD).stdout);
  assert.equal(off.up, false);
  assert.equal(off.ss, 'none');
  const on = JSON.parse(run({ ...GOOD, R2_ACCOUNT_ID: 'a', R2_ACCESS_KEY_ID: 'b', R2_SECRET_ACCESS_KEY: 'c', R2_BUCKET_NAME: 'd', R2_PUBLIC_URL: 'https://cdn.example' }).stdout);
  assert.equal(on.up, true);
  assert.equal(on.r2, true);
});

test('COOKIE_SAMESITE can be switched to lax for same-domain deployments', () => {
  assert.equal(JSON.parse(run({ ...GOOD, COOKIE_SAMESITE: 'lax' }).stdout).ss, 'lax');
});

test('development falls back to local storage and defaults', () => {
  const r = JSON.parse(run({ NODE_ENV: 'development' }).stdout);
  assert.equal(r.up, true);
});

test('server fails fast with a clear message when MongoDB is unreachable', () => {
  const r = spawnSync(process.execPath, ['src/server.js'], { cwd: root, env: { PATH: process.env.PATH, ...GOOD, PORT: '0' }, encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Startup failed/);
});

test('health endpoint reports 503 when the database is not connected (production mode)', async () => {
  const code = `
    const { createApp } = await import('./src/app.js');
    const s = createApp().listen(0, async () => {
      const r = await fetch('http://127.0.0.1:' + s.address().port + '/api/health');
      console.log(r.status, JSON.stringify(await r.json())); s.close();
    });`;
  const r = run(GOOD, code);
  assert.match(r.stdout, /^503 .*disconnected/);
});
