// FRONTEND_URL typed with a trailing slash / capitals in the Render dashboard must still match the browser's Origin.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv, listen } from '../helpers.js';

let server, base;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/msv_test_nodb', FRONTEND_URL: 'https://Shop.Example.com/, https://www.example.com' });
  const { createApp } = await import('../../src/app.js');
  ({ server, base } = await listen(createApp()));
});
after(() => server.close());

test('origins match regardless of trailing slash, case and list spacing', async () => {
  for (const o of ['https://shop.example.com', 'https://www.example.com']) {
    const r = await fetch(`${base}/api/health`, { headers: { Origin: o } });
    assert.equal(r.headers.get('access-control-allow-origin'), o);
  }
  const bad = await fetch(`${base}/api/health`, { headers: { Origin: 'https://shop.example.com.evil.io' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});
