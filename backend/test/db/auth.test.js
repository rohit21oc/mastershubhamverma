import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { boot } from '../helpers.js';

let t;
before(async () => { t = await boot('auth'); });
after(() => t.stop());

const A = '/api/admin/auth';
const refreshCookie = (res) => (res.headers.getSetCookie?.() || [])[0]?.split(';')[0];

test('login succeeds, returns access token and a hardened refresh cookie', async () => {
  const r = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'ADMIN@test.com', password: 'Passw0rd!123' } });
  assert.equal(r.status, 200);
  assert.ok(r.json.accessToken);
  assert.equal(r.json.admin.email, 'admin@test.com');
  assert.ok(!('passwordHash' in r.json.admin));
  const c = (r.headers.getSetCookie() || [])[0];
  assert.match(c, /HttpOnly/i);
  assert.match(c, /SameSite=Lax/i);
  assert.match(c, /Path=\/api\/admin\/auth/);
  assert.ok(!r.text.includes('refresh'), 'refresh token is never in the body');
  const me = await t.call(`${A}/me`, { token: r.json.accessToken });
  assert.equal(me.status, 200);
});

test('wrong password / unknown email give the same 401 message', async () => {
  const a = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'wrong-pass-1' } });
  const b = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'nobody@test.com', password: 'wrong-pass-1' } });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.json.message ?? a.json.error, b.json.message ?? b.json.error);
});

test('access token: expired, tampered, wrong secret and deactivated admin are refused', async () => {
  const ok = (await t.login()).json.accessToken;
  const payload = jwt.decode(ok);
  const secret = process.env.JWT_ACCESS_SECRET;
  const expired = jwt.sign({ sub: payload.sub, role: payload.role }, secret, { expiresIn: -10 });
  assert.equal((await t.call(`${A}/me`, { token: expired })).status, 401);
  assert.equal((await t.call(`${A}/me`, { token: ok.slice(0, -3) + 'abc' })).status, 401);
  assert.equal((await t.call(`${A}/me`, { token: jwt.sign({ sub: payload.sub }, 'x'.repeat(40)) })).status, 401);
  // a refresh-secret token must not work as an access token
  assert.equal((await t.call(`${A}/me`, { token: jwt.sign({ sub: payload.sub }, process.env.JWT_REFRESH_SECRET) })).status, 401);
  await t.models.Admin.updateOne({ _id: payload.sub }, { isActive: false });
  assert.equal((await t.call(`${A}/me`, { token: ok })).status, 401);
  assert.equal((await t.login()).status, 401);
  await t.models.Admin.updateOne({ _id: payload.sub }, { isActive: true });
});

test('refresh rotates the token; the previous token only works inside the short grace window (two tabs)', async () => {
  const login = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  const c1 = refreshCookie(login);
  const r1 = await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: c1 } });
  assert.equal(r1.status, 200);
  assert.ok(r1.json.accessToken);
  const c2 = refreshCookie(r1);
  assert.notEqual(c1, c2);
  // a second tab still holding the old cookie must NOT be logged out
  const second = await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: c1 } });
  assert.equal(second.status, 200);
  const after2 = await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: c2 } });
  assert.equal(after2.status, 200, 'the rotated session stays valid');
  assert.equal((await t.call(`${A}/refresh`, { method: 'POST', token: null })).status, 401);
  assert.equal((await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: 'x=1' } })).status, 401);
});

test('signing in on a second device does not sign out the first', async () => {
  const a = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  const b = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  assert.equal((await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: refreshCookie(a) } })).status, 200);
  assert.equal((await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: refreshCookie(b) } })).status, 200);
});

test('"keep me signed in" sets a long persistent cookie; otherwise a session cookie', async () => {
  const keep = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123', remember: true } });
  const ck = (keep.headers.getSetCookie() || [])[0];
  assert.match(ck, /Max-Age=\d{7,}/i);
  const plain = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  assert.ok(!/Max-Age|Expires/i.test((plain.headers.getSetCookie() || [])[0]));
  // the remembered session survives a refresh and keeps its long lifetime
  const r = await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: refreshCookie(keep) } });
  assert.equal(r.status, 200);
  assert.match((r.headers.getSetCookie() || [])[0], /Max-Age=\d{7,}/i);
});

test('logout invalidates the refresh token', async () => {
  const login = await t.call(`${A}/login`, { method: 'POST', token: null, body: { email: 'admin@test.com', password: 'Passw0rd!123' } });
  const c = refreshCookie(login);
  const out = await t.call(`${A}/logout`, { method: 'POST', token: null, headers: { Cookie: c } });
  assert.equal(out.status, 200);
  assert.equal((await t.call(`${A}/refresh`, { method: 'POST', token: null, headers: { Cookie: c } })).status, 401);
});

test('change password: wrong current rejected, weak rejected, success revokes sessions and swaps the password', async () => {
  const tok = (await t.login()).json.accessToken;
  assert.equal((await t.call(`${A}/change-password`, { method: 'POST', token: tok, body: { currentPassword: 'nope-nope', newPassword: 'NewPassw0rd!1' } })).status, 400);
  assert.equal((await t.call(`${A}/change-password`, { method: 'POST', token: tok, body: { currentPassword: 'Passw0rd!123', newPassword: 'short' } })).status, 400);
  assert.equal((await t.call(`${A}/change-password`, { method: 'POST', token: null, body: { currentPassword: 'a', newPassword: 'b'.repeat(9) } })).status, 401);
  const ok = await t.call(`${A}/change-password`, { method: 'POST', token: tok, body: { currentPassword: 'Passw0rd!123', newPassword: 'NewPassw0rd!1' } });
  assert.equal(ok.status, 200);
  assert.equal((await t.login('admin@test.com', 'Passw0rd!123')).status, 401);
  assert.equal((await t.login('admin@test.com', 'NewPassw0rd!1')).status, 200);
  const raw = await t.models.Admin.findOne({ email: 'admin@test.com' }).select('+passwordHash');
  assert.ok(raw.passwordHash.startsWith('$2'), 'bcrypt hash, never plaintext');
});

test('forgot / reset password: generic answer, single-use, expiring token', async () => {
  const known = await t.call(`${A}/forgot-password`, { method: 'POST', token: null, body: { email: 'admin@test.com' } });
  const unknown = await t.call(`${A}/forgot-password`, { method: 'POST', token: null, body: { email: 'ghost@test.com' } });
  assert.equal(known.status, 200);
  assert.deepEqual(known.json, unknown.json, 'does not reveal whether the account exists');

  // the raw token is only ever emailed/logged; hash a known one in directly to test the reset half
  const crypto = await import('node:crypto');
  const raw = 'r'.repeat(64);
  const h = crypto.createHash('sha256').update(raw).digest('hex');
  await t.models.Admin.updateOne({ email: 'admin@test.com' }, { resetTokenHash: h, resetTokenExpires: new Date(Date.now() + 60000) });
  assert.equal((await t.call(`${A}/reset-password`, { method: 'POST', token: null, body: { token: raw, newPassword: 'short' } })).status, 400);
  assert.equal((await t.call(`${A}/reset-password`, { method: 'POST', token: null, body: { token: raw, newPassword: 'ResetPassw0rd!1' } })).status, 200);
  assert.equal((await t.call(`${A}/reset-password`, { method: 'POST', token: null, body: { token: raw, newPassword: 'ResetPassw0rd!2' } })).status, 400, 'single use');
  assert.equal((await t.login('admin@test.com', 'ResetPassw0rd!1')).status, 200);

  await t.models.Admin.updateOne({ email: 'admin@test.com' }, { resetTokenHash: h, resetTokenExpires: new Date(Date.now() - 1000) });
  assert.equal((await t.call(`${A}/reset-password`, { method: 'POST', token: null, body: { token: raw, newPassword: 'ResetPassw0rd!3' } })).status, 400, 'expired');
  assert.equal((await t.call(`${A}/reset-password`, { method: 'POST', token: null, body: { token: 'q'.repeat(64), newPassword: 'ResetPassw0rd!3' } })).status, 400);
});

test('account locks after 5 failed attempts, even for the correct password', async () => {
  await t.models.Admin.create({ name: 'L', email: 'lock@test.com', passwordHash: await (await import('bcryptjs')).default.hash('Passw0rd!123', 4), role: 'EDITOR' }).catch(() => {});
  for (let i = 0; i < 5; i += 1) assert.equal((await t.login('lock@test.com', 'bad-password-' + i)).status, 401);
  assert.equal((await t.login('lock@test.com', 'Passw0rd!123')).status, 429);
});

test('NoSQL operator objects in login are rejected', async () => {
  for (const body of [{ email: { $ne: null }, password: { $ne: null } }, { email: 'admin@test.com', password: { $gt: '' } }])
    assert.equal((await t.call(`${A}/login`, { method: 'POST', token: null, body })).status, 400);
});

test('role model: only role values from the enum can exist', async () => {
  await assert.rejects(t.models.Admin.create({ name: 'x', email: 'r@test.com', passwordHash: 'h', role: 'GOD' }), { name: 'ValidationError' });
});
