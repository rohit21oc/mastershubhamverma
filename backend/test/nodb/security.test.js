// Runs without any database: every check here is answered before MongoDB is touched.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { baseEnv, listen } from '../helpers.js';

let server, base;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/msv_test_nodb' });
  const { createApp } = await import('../../src/app.js');
  ({ server, base } = await listen(createApp()));
});
after(() => server.close());

const req = (p, o = {}) => fetch(base + p, { ...o, headers: { 'Content-Type': 'application/json', ...o.headers }, body: o.body && JSON.stringify(o.body) });

const ADMIN_ENDPOINTS = [
  ['GET', '/dashboard'], ['GET', '/products'], ['POST', '/products'], ['PUT', '/products/' + 'a'.repeat(24)], ['DELETE', '/products/' + 'a'.repeat(24)],
  ['GET', '/categories'], ['POST', '/categories'], ['GET', '/services'], ['POST', '/services'], ['GET', '/projects'], ['POST', '/projects'],
  ['GET', '/gallery'], ['POST', '/gallery'], ['GET', '/artisans'], ['POST', '/artisans'], ['GET', '/testimonials'], ['POST', '/testimonials'], ['DELETE', '/artisans/' + 'a'.repeat(24)], ['GET', '/faqs'], ['POST', '/faqs'], ['PUT', '/faqs/reorder'],
  ['GET', '/enquiries'], ['GET', '/enquiries/export.csv'], ['GET', '/enquiries/' + 'a'.repeat(24)], ['PATCH', '/enquiries/' + 'a'.repeat(24)], ['DELETE', '/enquiries/' + 'a'.repeat(24)],
  ['GET', '/messages'], ['PATCH', '/messages/' + 'a'.repeat(24)], ['DELETE', '/messages/' + 'a'.repeat(24)],
  ['GET', '/settings'], ['PUT', '/settings'], ['GET', '/homepage'], ['PUT', '/homepage'],
  ['GET', '/media'], ['POST', '/media/upload'], ['DELETE', '/media/' + 'a'.repeat(24)],
  ['GET', '/auth/me'], ['POST', '/auth/change-password'],
];

test('every admin endpoint rejects requests without a token (401)', async () => {
  for (const [method, path] of ADMIN_ENDPOINTS) {
    const r = await req('/api/admin' + path, { method, body: method === 'GET' || method === 'DELETE' ? undefined : {} });
    assert.equal(r.status, 401, `${method} ${path} -> ${r.status}`);
  }
});

test('forged, wrong-secret and expired tokens are rejected (401)', async () => {
  const forged = jwt.sign({ sub: 'a'.repeat(24) }, 'some-other-secret');
  const expired = jwt.sign({ sub: 'a'.repeat(24) }, process.env.JWT_ACCESS_SECRET, { expiresIn: -10 });
  const noneAlg = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"aaaaaaaaaaaaaaaaaaaaaaaa"}').toString('base64url')}.`;
  for (const t of [forged, expired, noneAlg, 'garbage']) {
    const r = await req('/api/admin/dashboard', { headers: { Authorization: `Bearer ${t}` } });
    assert.equal(r.status, 401);
  }
});

test('public users cannot read enquiries or contact messages through public routes', async () => {
  for (const p of ['/api/enquiries', '/api/contact', '/api/messages', '/api/admin/enquiries']) {
    const r = await req(p);
    assert.ok([401, 404].includes(r.status), `${p} -> ${r.status}`);
  }
});

test('NoSQL operator payloads are rejected or neutralised without reaching the database', async () => {
  const login = await req('/api/admin/auth/login', { method: 'POST', body: { email: { $gt: '' }, password: { $gt: '' } } });
  assert.equal(login.status, 400);
});

test('invalid public form submissions return 400 with field messages', async () => {
  const cases = [
    ['/api/enquiries', {}],
    ['/api/enquiries', { type: 'PRODUCT', name: 'A', phone: '1', productId: 'zzz' }],
    ['/api/enquiries', { type: 'PRODUCT', name: 'Asha', phone: '9876543210', productId: 'not-an-object-id-at-all!!' }],
    ['/api/enquiries', { type: 'SERVICE', name: 'Asha', phone: 'abc', serviceType: 'x' }],
    ['/api/enquiries', { type: 'SERVICE', name: 'Asha', phone: '9876543210', serviceType: 'Home', email: 'bad' }],
    ['/api/contact', { name: 'Asha', message: 'hi' }],
    ['/api/contact', { name: '', message: 'long enough message' }],
  ];
  for (const [p, body] of cases) {
    const r = await req(p, { method: 'POST', body });
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.ok((await r.json()).error);
  }
});

test('malformed JSON and unknown routes return clean errors', async () => {
  const r = await fetch(base + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(r.status, 400);
  assert.equal((await req('/api/does-not-exist')).status, 404);
});

test('CORS: allow-listed origin gets credentials headers, others get none', async () => {
  const ok = await req('/api/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(ok.headers.get('access-control-allow-credentials'), 'true');
  const bad = await req('/api/health', { headers: { Origin: 'https://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  const pre = await fetch(base + '/api/admin/dashboard', { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'GET' } });
  assert.equal(pre.headers.get('access-control-allow-origin'), null);
});

test('security headers are set and the framework is not advertised', async () => {
  const r = await req('/api/health');
  assert.equal(r.headers.get('x-powered-by'), null);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(r.headers.get('strict-transport-security'));
});

test('responses never contain secrets or stack traces', async () => {
  const r = await req('/api/admin/products', { headers: { Authorization: 'Bearer x' } });
  const t = await r.text();
  for (const s of [process.env.JWT_ACCESS_SECRET, 'at Object', 'node_modules']) assert.ok(!t.includes(s));
});

test('login responses do not reveal whether the email exists (validation only, no DB)', async () => {
  const r = await req('/api/admin/auth/login', { method: 'POST', body: { email: 'nobody', password: 'x' } });
  assert.equal(r.status, 400);
});
