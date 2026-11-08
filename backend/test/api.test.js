import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
let mongod, server, base, token;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const { Admin, Category } = await import('../src/models/index.js');
  await Admin.create({ name: 'T', email: 'a@test.com', passwordHash: await bcrypt.hash('password123', 4), role: 'SUPER_ADMIN' });
  await Category.create({ name: 'Shattered Glass Art', slug: 'shattered-glass-art' });
  const { createApp } = await import('../src/app.js');
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server?.close(); await mongoose.disconnect(); await mongod?.stop(); });

const call = (path, opts = {}) =>
  fetch(base + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...opts.headers }, body: opts.body && JSON.stringify(opts.body) });

test('admin routes need auth', async () => {
  assert.equal((await call('/admin/products')).status, 401);
});

test('login fails with bad password, succeeds with right one', async () => {
  assert.equal((await call('/admin/auth/login', { method: 'POST', body: { email: 'a@test.com', password: 'nope' } })).status, 401);
  const r = await call('/admin/auth/login', { method: 'POST', body: { email: 'a@test.com', password: 'password123' } });
  assert.equal(r.status, 200);
  token = (await r.json()).accessToken;
  assert.ok(token);
});

test('product CRUD + public visibility + price hiding', async () => {
  const cats = await (await call('/categories')).json();
  const category = cats.items[0]._id;
  const created = await call('/admin/products', { method: 'POST', body: { name: 'Glass Panel', category, price: 5000, showPrice: false, isActive: true } });
  assert.equal(created.status, 201);
  const { item } = await created.json();
  assert.equal(item.slug, 'glass-panel');
  const pub = await (await call('/products/glass-panel')).json();
  assert.equal(pub.product.price, null);
  await call(`/admin/products/${item._id}`, { method: 'PUT', body: { showPrice: true } });
  assert.equal((await (await call('/products/glass-panel')).json()).product.price, 5000);
  await call(`/admin/products/${item._id}`, { method: 'DELETE' });
  assert.equal((await call('/products/glass-panel')).status, 404);
});

test('enquiry validation and creation, admin status update', async () => {
  const bad = await call('/enquiries', { method: 'POST', body: { type: 'SERVICE', name: 'X' } });
  assert.equal(bad.status, 400);
  const ok = await call('/enquiries', { method: 'POST', body: { type: 'SERVICE', name: 'Asha', phone: '9876543210', serviceType: 'Home Decoration' } });
  assert.equal(ok.status, 201);
  const { reference } = await ok.json();
  assert.match(reference, /^ENQ-/);
  const list = await (await call('/admin/enquiries')).json();
  assert.equal(list.items[0].status, 'NEW');
  const p = await call(`/admin/enquiries/${list.items[0]._id}`, { method: 'PATCH', body: { status: 'CONTACTED', note: 'called' } });
  assert.equal((await p.json()).item.status, 'CONTACTED');
  const csv = await fetch(`${base}/admin/enquiries/export.csv`, { headers: { Authorization: `Bearer ${token}` } });
  assert.match(await csv.text(), /ENQ-/);
});

test('settings update shows on public endpoint; bad embed URL rejected', async () => {
  const bad = await call('/admin/settings', { method: 'PUT', body: { contact: { mapsEmbedUrl: 'https://evil.com/x' } } });
  assert.equal(bad.status, 400);
  await call('/admin/settings', { method: 'PUT', body: { contact: { phones: ['+911234567890'] } } });
  const s = await (await call('/settings/public')).json();
  assert.deepEqual(s.settings.contact.phones, ['+911234567890']);
});

test('dashboard counts come from DB', async () => {
  const d = await (await call('/admin/dashboard')).json();
  assert.equal(d.counts.totalProducts, 0);
  assert.equal(d.counts.newEnquiries, 0);
});
