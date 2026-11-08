import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot, tinyPng } from '../helpers.js';

let t;
before(async () => { t = await boot('cms'); await t.login(); });
after(() => t.stop());

const upload = (buf, name, type) => {
  const f = new FormData();
  f.append('files', new Blob([buf], { type }), name);
  return t.call('/api/admin/media/upload', { method: 'POST', body: f });
};

test('site settings: admin edit is visible on the public API, bad map embed rejected', async () => {
  const put = await t.call('/api/admin/settings', { method: 'PUT', body: { brandName: 'MSV Test', contact: { phone: '+91 99999 00000', whatsapp: '919999900000' } } });
  assert.equal(put.status, 200);
  const pub = await t.call('/api/settings/public', { token: null });
  assert.equal(pub.json.settings.brandName, 'MSV Test');
  assert.equal(pub.json.settings.contact.phone, '+91 99999 00000');
  await t.call('/api/admin/settings', { method: 'PUT', body: { contact: { email: 'a@b.co' } } });
  const again = await t.call('/api/settings/public', { token: null });
  assert.equal(again.json.settings.contact.phone, '+91 99999 00000', 'partial update does not wipe sibling fields');
  assert.equal(again.json.settings.contact.email, 'a@b.co');
  const bad = await t.call('/api/admin/settings', { method: 'PUT', body: { contact: { mapsEmbedUrl: 'https://evil.example/x' } } });
  assert.equal(bad.status, 400);
  const good = await t.call('/api/admin/settings', { method: 'PUT', body: { contact: { mapsEmbedUrl: 'https://www.google.com/maps/embed?pb=1' } } });
  assert.equal(good.status, 200);
});

test('homepage: slides edited in admin appear publicly; inactive slides hidden; featured items resolve', async () => {
  const cat = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'HP' } })).json.item;
  const p = (await t.call('/api/admin/products', { method: 'POST', body: { name: 'HP Item', category: cat._id } })).json.item;
  const put = await t.call('/api/admin/homepage', { method: 'PUT', body: {
    slides: [{ heading: 'Hello', description: 'd', isActive: true }, { heading: 'Hidden', description: 'd', isActive: false }],
    featuredProducts: [p._id],
  } });
  assert.equal(put.status, 200);
  const pub = await t.call('/api/homepage', { token: null });
  assert.deepEqual(pub.json.slides.map((s) => s.heading), ['Hello']);
  assert.equal(pub.json.featuredProducts[0].name, 'HP Item');
  await t.call(`/api/admin/products/${p._id}`, { method: 'DELETE' });
  assert.equal((await t.call('/api/homepage', { token: null })).json.featuredProducts.length, 0, 'deleted product disappears');
});

test('upload: unauthenticated, wrong type, spoofed content, oversize', async () => {
  const f = new FormData(); f.append('files', new Blob([tinyPng], { type: 'image/png' }), 'a.png');
  assert.equal((await t.call('/api/admin/media/upload', { method: 'POST', body: f, token: null })).status, 401);
  assert.equal((await upload(Buffer.from('<?php echo 1;'), 'x.php', 'application/x-php')).status, 400);
  assert.equal((await upload(Buffer.from('<script>alert(1)</script>'), 'x.png', 'image/png')).status, 400, 'png mime but html bytes');
  const big = Buffer.concat([tinyPng, Buffer.alloc(26 * 1024 * 1024)]);
  const r = await upload(big, 'big.png', 'image/png');
  assert.ok([400, 413].includes(r.status), `oversize rejected (got ${r.status})`);
  assert.equal(await t.models.MediaAsset.countDocuments(), 0);
});

test('upload: valid PNG is stored in local dev fallback, listed, protected while in use, deletable after', async () => {
  const r = await upload(tinyPng, 'pixel.png', 'image/png');
  assert.equal(r.status, 201);
  const asset = r.json.items[0];
  assert.ok(asset.url);
  assert.equal((await t.call('/api/admin/media')).json.total, 1);
  const served = await fetch(asset.url.startsWith('http') ? asset.url : t.base + asset.url);
  assert.equal(served.status, 200);

  const cat = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Media' } })).json.item;
  const p = (await t.call('/api/admin/products', { method: 'POST', body: { name: 'With Image', category: cat._id, images: [{ url: asset.url, mediaId: asset._id }] } })).json.item;
  assert.equal((await t.call(`/api/admin/media/${asset._id}`, { method: 'DELETE' })).status, 409);
  await t.call(`/api/admin/products/${p._id}`, { method: 'PUT', body: { images: [] } });
  assert.equal((await t.call(`/api/admin/media/${asset._id}`, { method: 'DELETE' })).status, 200);
  assert.equal(await t.models.MediaAsset.countDocuments(), 0);
});

test('R2: skipped unless real test credentials are provided (nothing here proves R2 works without them)', { skip: !process.env.TEST_R2_ACCOUNT_ID && 'no R2 test credentials supplied — R2 integration is UNTESTED' }, () => {
  assert.fail('Add a real R2 round-trip here when credentials exist');
});
