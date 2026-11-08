import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv, listen } from '../helpers.js';

let server, base;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/msv_test_nodb', FORM_RATE_LIMIT: '3', LOGIN_RATE_LIMIT: '3', API_RATE_LIMIT: '100000' });
  const { createApp } = await import('../../src/app.js');
  ({ server, base } = await listen(createApp()));
});
after(() => server.close());

const post = (p, body) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('public form posts are limited per IP (429 after the limit)', async () => {
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await post('/api/contact', { name: 'x' })).status);
  assert.deepEqual(codes.slice(0, 3), [400, 400, 400]);
  assert.equal(codes[3], 429);
  assert.equal(codes[4], 429);
});

test('admin login attempts are limited per IP', async () => {
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await post('/api/admin/auth/login', { email: 'bad' })).status);
  assert.equal(codes[3], 429);
});
