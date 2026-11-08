import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot, tinyPng } from '../helpers.js';

// Runs the app with NODE_ENV=production but WITHOUT R2 to prove the unsafe local-disk fallback is not used.
let t;
before(async () => {
  t = await boot('prod', { NODE_ENV: 'production', FRONTEND_URL: 'https://shop.example.com', PUBLIC_API_URL: 'https://api.example.com' });
  await t.login();
});
after(() => t.stop());

test('production cookie is Secure + HttpOnly + SameSite=None by default', async () => {
  const r = await t.call('/api/admin/auth/login', { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  assert.equal(r.status, 200);
  const c = r.headers.getSetCookie()[0];
  assert.match(c, /Secure/i); assert.match(c, /HttpOnly/i); assert.match(c, /SameSite=None/i);
});

test('production without R2: uploads are refused with 503 and nothing is written to disk', async () => {
  const f = new FormData(); f.append('files', new Blob([tinyPng], { type: 'image/png' }), 'a.png');
  const r = await t.call('/api/admin/media/upload', { method: 'POST', body: f });
  assert.equal(r.status, 503);
  assert.equal(await t.models.MediaAsset.countDocuments(), 0);
});

test('production does not serve /uploads and errors hide internals', async () => {
  assert.equal((await t.call('/uploads/anything.png', { token: null })).status, 404);
  const r = await t.call('/api/admin/products/%ZZ');
  assert.ok(r.status >= 400 && r.status < 500);
  assert.ok(!/at .*\.js:\d+|node_modules/.test(r.text));
});

test('health endpoint reports DB connected', async () => {
  const r = await t.call('/api/health', { token: null });
  assert.equal(r.status, 200);
  assert.equal(r.json.db, 'connected');
});
