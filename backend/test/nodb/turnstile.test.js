// Separate process: Turnstile is configured, so forms must carry a token. The check runs before any DB access.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv, listen } from '../helpers.js';

let server, base;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/msv_test_nodb', TURNSTILE_SECRET_KEY: 'test-secret' });
  const { createApp } = await import('../../src/app.js');
  ({ server, base } = await listen(createApp()));
});
after(() => server.close());

const post = (p, body) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('valid enquiry and contact bodies without a Turnstile token are rejected', async () => {
  const e = await post('/api/enquiries', { type: 'SERVICE', name: 'Asha', phone: '9876543210', serviceType: 'Home Decoration' });
  assert.equal(e.status, 400);
  assert.match((await e.json()).error, /Spam check/);
  const c = await post('/api/contact', { name: 'Asha', message: 'Hello there, a question' });
  assert.equal(c.status, 400);
});
// Not covered here: a real token round-trip with Cloudflare (needs network + a Turnstile test secret).
