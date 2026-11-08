import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../helpers.js';

let t, glass, loom;
before(async () => {
  t = await boot('crud');
  await t.login();
  glass = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Shattered Glass Art' } })).json.item;
  loom = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Handlooms & Handicrafts' } })).json.item;
});
after(() => t.stop());

const prod = (o = {}) => ({ name: 'Glass Panel', category: glass._id, shortDescription: 'short', description: 'long', ...o });

test('categories: create, read, update, delete', async () => {
  assert.equal(glass.slug, 'shattered-glass-art');
  assert.equal(loom.slug, 'handlooms-and-handicrafts');
  const list = await t.call('/api/admin/categories');
  assert.equal(list.json.total, 2);
  assert.equal((await t.call(`/api/admin/categories/${glass._id}`)).json.item.name, 'Shattered Glass Art');
  const up = await t.call(`/api/admin/categories/${loom._id}`, { method: 'PUT', body: { description: 'Textiles' } });
  assert.equal(up.json.item.description, 'Textiles');
  const tmp = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Temp' } })).json.item;
  assert.equal((await t.call(`/api/admin/categories/${tmp._id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await t.call(`/api/admin/categories/${tmp._id}`)).status, 404);
  const pub = await t.call('/api/categories', { token: null });
  assert.deepEqual(pub.json.items.map((c) => c.slug).sort(), ['handlooms-and-handicrafts', 'shattered-glass-art']);
});

test('products: create / read / update / delete (soft) with public visibility', async () => {
  const c = await t.call('/api/admin/products', { method: 'POST', body: prod({ images: [{ url: 'https://cdn.example/a.jpg', alt: 'A' }], material: 'Glass', price: 4500, showPrice: false }) });
  assert.equal(c.status, 201);
  const p = c.json.item;
  assert.equal(p.slug, 'glass-panel');
  assert.equal((await t.call(`/api/admin/products/${p._id}`)).json.item.material, 'Glass');

  const pub = await t.call('/api/products/glass-panel', { token: null });
  assert.equal(pub.status, 200);
  assert.equal(pub.json.product.price, null, 'hidden price must not leak');
  assert.equal(pub.json.product.images[0].url, 'https://cdn.example/a.jpg');
  assert.equal(pub.json.product.category.slug, 'shattered-glass-art');

  const up = await t.call(`/api/admin/products/${p._id}`, { method: 'PUT', body: { description: 'New description', showPrice: true } });
  assert.equal(up.status, 200);
  const pub2 = await t.call('/api/products/glass-panel', { token: null });
  assert.equal(pub2.json.product.description, 'New description');
  assert.equal(pub2.json.product.price, 4500);

  assert.equal((await t.call(`/api/admin/products/${p._id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await t.call('/api/products/glass-panel', { token: null })).status, 404);
  assert.equal((await t.call(`/api/admin/products/${p._id}`)).status, 404);
  const row = await t.models.Product.findById(p._id);
  assert.ok(row.deletedAt, 'soft-deleted, not removed');
});

test('products: slugs stay unique, even against soft-deleted rows', async () => {
  const a = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Moon Tile' }) })).json.item;
  const b = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Moon Tile' }) })).json.item;
  const c = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Other', slug: 'moon-tile' }) })).json.item;
  assert.equal(a.slug, 'moon-tile');
  assert.equal(b.slug, 'moon-tile-2');
  assert.equal(c.slug, 'moon-tile-3');
  await t.call(`/api/admin/products/${a._id}`, { method: 'DELETE' });
  const d = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Moon Tile' }) })).json.item;
  assert.ok(!['moon-tile'].includes(d.slug));
});

test('products: validation, bad ids and category relationship', async () => {
  assert.equal((await t.call('/api/admin/products', { method: 'POST', body: { name: 'x' } })).status, 400);
  assert.equal((await t.call('/api/admin/products', { method: 'POST', body: { name: 'No Cat Exists', category: 'z'.repeat(24) } })).status, 400);
  assert.equal((await t.call('/api/admin/products/not-an-id')).status, 400);
  assert.equal((await t.call('/api/admin/products/' + 'a'.repeat(24))).status, 404);
  const made = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Rel Item' }) })).json.item;
  const listed = await t.call('/api/admin/products?search=Rel');
  assert.equal(listed.json.items[0].category.name, 'Shattered Glass Art', 'category is populated');
  // a category in use cannot be deleted; after the product is removed it can
  assert.equal((await t.call(`/api/admin/categories/${glass._id}`, { method: 'DELETE' })).status, 409);
  const tmpCat = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Tmp Cat' } })).json.item;
  const inTmp = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'In Tmp', category: tmpCat._id }) })).json.item;
  assert.equal((await t.call(`/api/admin/categories/${tmpCat._id}`, { method: 'DELETE' })).status, 409);
  await t.call(`/api/admin/products/${inTmp._id}`, { method: 'DELETE' });
  assert.equal((await t.call(`/api/admin/categories/${tmpCat._id}`, { method: 'DELETE' })).status, 200);
  void made;
});

test('catalogue filtering: products appear only in their own category, inactive ones are hidden', async () => {
  await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Loom Shawl', category: loom._id, isFeatured: true }) });
  await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Hidden Loom', category: loom._id, isActive: false }) });
  const looms = await t.call('/api/products?category=handlooms-and-handicrafts', { token: null });
  assert.deepEqual(looms.json.items.map((p) => p.name), ['Loom Shawl']);
  const glassList = await t.call('/api/products?category=shattered-glass-art', { token: null });
  assert.ok(glassList.json.items.every((p) => p.category.slug === 'shattered-glass-art'));
  assert.equal((await t.call('/api/products?category=unknown', { token: null })).json.total, 0);
  assert.equal((await t.call('/api/products?search=shawl', { token: null })).json.total, 1);
  assert.equal((await t.call('/api/products?featured=true', { token: null })).json.items[0].name, 'Loom Shawl');
  // operator-looking query keys are plain strings with Express 5's simple parser and must not act as filters
  const inj = await t.call('/api/products?category[$ne]=shattered-glass-art', { token: null });
  assert.equal(inj.status, 200);
  assert.ok(inj.json.items.some((p) => p.category.slug === 'shattered-glass-art'), 'ignored, not inverted');
  // detail page returns related items from the same category only
  const detail = await t.call('/api/products/loom-shawl', { token: null });
  assert.ok(detail.json.related.every((p) => p.category.slug === 'handlooms-and-handicrafts'));
});

test('services: CRUD and public detail', async () => {
  const s = (await t.call('/api/admin/services', { method: 'POST', body: { title: 'Home Decoration', features: ['A', 'B'] } })).json.item;
  assert.equal(s.slug, 'home-decoration');
  await t.call(`/api/admin/services/${s._id}`, { method: 'PUT', body: { shortDescription: 'We decorate' } });
  const pub = await t.call('/api/services/home-decoration', { token: null });
  assert.equal(pub.json.service.shortDescription, 'We decorate');
  assert.deepEqual(pub.json.service.features, ['A', 'B']);
  await t.call(`/api/admin/services/${s._id}`, { method: 'PUT', body: { isActive: false } });
  assert.equal((await t.call('/api/services/home-decoration', { token: null })).status, 404);
  await t.call(`/api/admin/services/${s._id}`, { method: 'DELETE' });
  assert.equal((await t.call(`/api/admin/services/${s._id}`)).status, 404);
});

test('services: reorder', async () => {
  const mk = async (title) => (await t.call('/api/admin/services', { method: 'POST', body: { title } })).json.item._id;
  const [a, b, c] = [await mk('Svc A'), await mk('Svc B'), await mk('Svc C')];
  const r = await t.call('/api/admin/services/reorder', { method: 'PUT', body: { ids: [c, a, b] } });
  assert.equal(r.status, 200);
  const titles = (await t.call('/api/services', { token: null })).json.items.map((s) => s.title).filter((x) => x.startsWith('Svc'));
  assert.deepEqual(titles, ['Svc C', 'Svc A', 'Svc B']);
});

test('projects: CRUD, featured flag and public detail', async () => {
  const p = (await t.call('/api/admin/projects', { method: 'POST', body: { title: 'Sunrise Villa', category: 'Residential', location: 'Patna', isFeatured: true, images: [{ url: 'https://cdn.example/v.jpg' }] } })).json.item;
  assert.equal(p.slug, 'sunrise-villa');
  assert.equal((await t.call('/api/projects?featured=true', { token: null })).json.items.length, 1);
  await t.call(`/api/admin/projects/${p._id}`, { method: 'PUT', body: { description: 'Updated' } });
  assert.equal((await t.call('/api/projects/sunrise-villa', { token: null })).json.project.description, 'Updated');
  await t.call(`/api/admin/projects/${p._id}`, { method: 'DELETE' });
  assert.equal((await t.call('/api/projects/sunrise-villa', { token: null })).status, 404);
});

test('gallery: add, edit, category filter, ordering, visibility, delete', async () => {
  const add = async (o) => (await t.call('/api/admin/gallery', { method: 'POST', body: { type: 'image', ...o } })).json.item;
  const a = await add({ url: 'https://cdn.example/1.jpg', title: 'One', category: 'Interiors' });
  const b = await add({ url: 'https://cdn.example/2.jpg', title: 'Two', category: 'Handlooms' });
  const c = await add({ url: 'https://cdn.example/3.jpg', title: 'Three', category: 'Interiors' });
  const v = await add({ url: 'https://www.youtube.com/watch?v=abcdefghijk', type: 'video', title: 'Film', category: 'General' });
  assert.equal(v.type, 'video');

  assert.equal((await t.call('/api/gallery?category=Interiors', { token: null })).json.items.length, 2);
  assert.equal((await t.call('/api/gallery', { token: null })).json.items.length, 4);

  await t.call(`/api/admin/gallery/${b._id}`, { method: 'PUT', body: { title: 'Two (edited)', alt: 'alt text' } });
  const edited = (await t.call('/api/gallery?category=Handlooms', { token: null })).json.items[0];
  assert.equal(edited.title, 'Two (edited)');
  assert.equal(edited.alt, 'alt text');

  const order = await t.call('/api/admin/gallery/reorder', { method: 'PUT', body: { ids: [c._id, a._id, b._id, v._id] } });
  assert.equal(order.status, 200);
  assert.deepEqual((await t.call('/api/gallery', { token: null })).json.items.map((g) => g.title), ['Three', 'One', 'Two (edited)', 'Film']);

  await t.call(`/api/admin/gallery/${a._id}`, { method: 'PUT', body: { isActive: false } });
  assert.equal((await t.call('/api/gallery?category=Interiors', { token: null })).json.items.length, 1);
  assert.equal((await t.call(`/api/admin/gallery/${c._id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await t.call('/api/gallery?category=Interiors', { token: null })).json.items.length, 0);
  assert.equal((await t.call('/api/admin/gallery', { method: 'POST', body: { url: 'x', category: 'Bogus' } })).status, 400);
});

test('faq: create, update, delete, reorder, visibility', async () => {
  const mk = async (q) => (await t.call('/api/admin/faqs', { method: 'POST', body: { question: q, answer: 'Answer' } })).json.item;
  const [a, b, c] = [await mk('First?'), await mk('Second?'), await mk('Third?')];
  await t.call(`/api/admin/faqs/${b._id}`, { method: 'PUT', body: { answer: 'Changed' } });
  assert.equal((await t.call('/api/admin/faqs/' + b._id)).json.item.answer, 'Changed');
  assert.equal((await t.call('/api/admin/faqs/reorder', { method: 'PUT', body: { ids: [c._id, a._id, b._id] } })).status, 200);
  assert.deepEqual((await t.call('/api/faqs', { token: null })).json.items.map((f) => f.question), ['Third?', 'First?', 'Second?']);
  await t.call(`/api/admin/faqs/${a._id}`, { method: 'PUT', body: { isActive: false } });
  assert.equal((await t.call('/api/faqs', { token: null })).json.items.length, 2);
  assert.equal((await t.call(`/api/admin/faqs/${c._id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await t.call('/api/faqs', { token: null })).json.items.length, 1);
  assert.equal((await t.call('/api/admin/faqs/reorder', { method: 'PUT', body: { ids: ['bad'] } })).status, 400);
});

test('admin writes are recorded in the audit log and shown on the dashboard', async () => {
  const d = await t.call('/api/admin/dashboard');
  assert.equal(d.status, 200);
  assert.ok(d.json.counts.totalProducts >= 1);
  assert.ok(d.json.recentActivity.length > 0);
  const actions = await t.models.ActivityLog.distinct('action');
  for (const a of ['CREATE', 'UPDATE', 'DELETE', 'REORDER']) assert.ok(actions.includes(a), a);
});

test('category tree: a segment lists the products of its sub-collections; sub-collection lists only its own', async () => {
  const sub = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Glass Sculptures', parent: glass._id } })).json.item;
  assert.equal(String(sub.parent), glass._id);
  const p = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Tall Sculpture', category: sub._id }) })).json.item;
  const seg = await t.call('/api/products?category=shattered-glass-art', { token: null });
  assert.ok(seg.json.items.some((x) => x._id === p._id), 'segment includes child products');
  const own = await t.call('/api/products?category=glass-sculptures', { token: null });
  assert.deepEqual(own.json.items.map((x) => x._id), [p._id]);
  assert.equal((await t.call(`/api/admin/categories/${glass._id}`, { method: 'DELETE' })).status, 409, 'cannot delete a category that has sub-collections');
  const detail = await t.call('/api/products/tall-sculpture', { token: null });
  assert.equal(detail.json.product.category.parent.slug, 'shattered-glass-art');
});

test('product artisan/origin/technique and service approach are saved and public', async () => {
  const p = (await t.call('/api/admin/products', { method: 'POST', body: prod({ name: 'Loom Throw', category: loom._id, artisan: 'A. Maker', origin: 'Bihar', technique: 'Handwoven' }) })).json.item;
  const pub = await t.call(`/api/products/${p.slug}`, { token: null });
  assert.equal(pub.json.product.artisan, 'A. Maker');
  assert.equal(pub.json.product.technique, 'Handwoven');
  const s = (await t.call('/api/admin/services', { method: 'POST', body: { title: 'Space Planning', approach: 'We start with how you live.' } })).json.item;
  assert.equal((await t.call(`/api/services/${s.slug}`, { token: null })).json.service.approach, 'We start with how you live.');
});

test('artisans and testimonials: admin CRUD, hidden when inactive, 401 without login', async () => {
  const a = (await t.call('/api/admin/artisans', { method: 'POST', body: { name: 'Weaver One', craft: 'Handloom', origin: 'Bihar' } })).json.item;
  assert.equal((await t.call('/api/artisans', { token: null })).json.items.length, 1);
  await t.call(`/api/admin/artisans/${a._id}`, { method: 'PUT', body: { isActive: false } });
  assert.equal((await t.call('/api/artisans', { token: null })).json.items.length, 0);
  const x = (await t.call('/api/admin/testimonials', { method: 'POST', body: { name: 'Client', text: 'Lovely work.' } })).json.item;
  assert.equal((await t.call('/api/testimonials', { token: null })).json.items[0].text, 'Lovely work.');
  assert.equal((await t.call('/api/admin/testimonials', { method: 'POST', token: null, body: { name: 'x', text: 'hello there' } })).status, 401);
  await t.call(`/api/admin/testimonials/${x._id}`, { method: 'DELETE' });
  assert.equal((await t.call('/api/testimonials', { token: null })).json.items.length, 0);
});
