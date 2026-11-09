import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv } from '../helpers.js';

let site, seo, sess, adm;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/x', FRONTEND_URL: 'https://msv-web.onrender.com' });
  site = await import('../../src/utils/site.js');
  seo = await import('../../src/utils/seo.js');
  sess = await import('../../src/utils/sessions.js');
  adm = await import('../../src/controllers/admin.js');
});

test('website address is normalised to a clean https origin', () => {
  assert.equal(site.normalizeSiteUrl('WWW.Example.com/'), 'https://www.example.com');
  assert.equal(site.normalizeSiteUrl('https://example.com/some/path?x=1'), 'https://example.com');
  assert.equal(site.normalizeSiteUrl('not a url'), '');
  assert.equal(site.normalizeSiteUrl('javascript:alert(1)'), '');
  assert.equal(site.siteBase({ seo: { canonicalBase: 'https://my.com/' } }), 'https://my.com');
  assert.equal(site.siteBase({}), 'https://msv-web.onrender.com');
});

test('sitemap uses the saved domain, escapes paths and de-duplicates', () => {
  const xml = seo.buildSitemap('https://my.com', [{ path: '/' }, { path: '/a&b', lastmod: '2026-01-05T10:00:00Z' }, { path: '/a&b' }]);
  assert.ok(xml.includes('<loc>https://my.com</loc>'));
  assert.ok(xml.includes('<loc>https://my.com/a&amp;b</loc><lastmod>2026-01-05</lastmod>'));
  assert.equal((xml.match(/<url>/g) || []).length, 2);
  assert.ok(seo.STATIC_PATHS.includes('/privacy-policy') && seo.STATIC_PATHS.includes('/cookie-policy'));
});

test('robots.txt blocks admin and points to the sitemap', () => {
  const r = seo.buildRobots('https://my.com');
  assert.match(r, /Disallow: \/admin/);
  assert.match(r, /Sitemap: https:\/\/my\.com\/sitemap\.xml/);
});

test('sessions: several devices, expiry pruning, and a grace window for the previous token', () => {
  const now = Date.now();
  let list = sess.withNewSession([], 'h1', new Date(now + 1000), now);
  list = sess.withNewSession(list, 'h2', new Date(now + 1000), now);
  assert.equal(sess.matchSession(list, 'h1', now).kind, 'current');
  assert.equal(sess.matchSession(list, 'h2', now).kind, 'current');
  assert.equal(sess.matchSession(list, 'h1', now + 2000), null); // expired
  const rotated = [{ hash: 'new', prevHash: 'old', prevUntil: new Date(now + 60000), expires: new Date(now + 1000) }];
  assert.equal(sess.matchSession(rotated, 'old', now).kind, 'previous');
  assert.equal(sess.matchSession(rotated, 'old', now + 61000), null);
  assert.equal(sess.matchSession(rotated, 'nope', now), null);
  let many = [];
  for (let i = 0; i < 25; i += 1) many = sess.withNewSession(many, `h${i}`, new Date(now + 1000), now);
  assert.equal(many.length, sess.MAX_SESSIONS);
});

test('customers are grouped by email (or phone) across enquiries and messages', () => {
  const d = (s) => new Date(s);
  const out = adm.buildCustomers(
    [{ _id: 1, name: 'Asha', email: 'Asha@x.com', phone: '98765 43210', reference: 'ENQ-1', itemName: 'Panel', status: 'NEW', createdAt: d('2026-01-01') },
     { _id: 2, name: 'Rahul', phone: '+91 91111 22222', reference: 'ENQ-2', itemName: 'Sofa', status: 'NEW', createdAt: d('2026-01-02') }],
    [{ _id: 3, name: 'Asha K', email: 'asha@x.com', reference: 'MSG-1', subject: 'Hello', status: 'NEW', createdAt: d('2026-01-03') }]
  );
  assert.equal(out.length, 2);
  const asha = out.find((c) => c.email.toLowerCase() === 'asha@x.com');
  assert.equal(asha.enquiries, 1); assert.equal(asha.messages, 1); assert.equal(asha.items.length, 2);
  assert.equal(asha.name, 'Asha K'); // most recent name wins
});
