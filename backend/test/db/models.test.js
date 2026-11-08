import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../helpers.js';

let t, M;
before(async () => { t = await boot('models'); M = t.models; });
after(() => t.stop());

test('connection is up and unreachable servers fail with an error, not a hang', async () => {
  assert.equal(t.mongoose.connection.readyState, 1);
  const other = new t.mongoose.Mongoose();
  await assert.rejects(other.connect('mongodb://127.0.0.1:1/msv_test_x', { serverSelectionTimeoutMS: 500 }));
});

test('unique indexes exist on slugs, admin email and enquiry reference', async () => {
  const has = async (Model, key) => (await Model.collection.indexes()).some((i) => i.unique && Object.keys(i.key).join() === key);
  assert.ok(await has(M.Product, 'slug'));
  assert.ok(await has(M.Category, 'slug'));
  assert.ok(await has(M.Service, 'slug'));
  assert.ok(await has(M.Project, 'slug'));
  assert.ok(await has(M.Admin, 'email'));
  assert.ok(await has(M.Enquiry, 'reference'));
  assert.ok(await has(M.SiteSettings, 'key'));
});

test('duplicate slug / email / reference are rejected by the database (E11000)', async () => {
  const cat = await M.Category.create({ name: 'C', slug: 'c' });
  await assert.rejects(M.Category.create({ name: 'C2', slug: 'c' }), (e) => e.code === 11000);
  await M.Product.create({ name: 'P', slug: 'p', category: cat._id });
  await assert.rejects(M.Product.create({ name: 'P2', slug: 'p', category: cat._id }), (e) => e.code === 11000);
  await assert.rejects(M.Admin.create({ name: 'x', email: 'ADMIN@test.com', passwordHash: 'h' }), (e) => e.code === 11000); // lower-cased
  await M.Enquiry.create({ reference: 'R1', type: 'SERVICE', name: 'a', phone: '123456789' });
  await assert.rejects(M.Enquiry.create({ reference: 'R1', type: 'SERVICE', name: 'a', phone: '123456789' }), (e) => e.code === 11000);
});

test('schema validation: required fields and enums', async () => {
  await assert.rejects(M.Product.create({}), { name: 'ValidationError' });
  await assert.rejects(M.Enquiry.create({ reference: 'R2', type: 'OTHER', name: 'a', phone: '1' }), { name: 'ValidationError' });
  await assert.rejects(M.Enquiry.create({ reference: 'R3', type: 'SERVICE', name: 'a', phone: '1', status: 'WON' }), { name: 'ValidationError' });
  await assert.rejects(M.GalleryItem.create({ url: 'x', category: 'Nope' }), { name: 'ValidationError' });
  await assert.rejects(M.ContactMessage.create({ name: 'a' }), { name: 'ValidationError' });
});

test('timestamps are set and updatedAt moves on update', async () => {
  const f = await M.Faq.create({ question: 'q?', answer: 'a' });
  assert.ok(f.createdAt && f.updatedAt);
  await new Promise((r) => setTimeout(r, 15));
  f.answer = 'b';
  await f.save();
  assert.ok(f.updatedAt > f.createdAt);
});

test('product.category is a real reference that can be populated', async () => {
  const cat = await M.Category.create({ name: 'Rel', slug: 'rel' });
  const p = await M.Product.create({ name: 'Linked', slug: 'linked', category: cat._id });
  const found = await M.Product.findById(p._id).populate('category');
  assert.equal(found.category.name, 'Rel');
});

test('enquiry defaults: status NEW', async () => {
  const e = await M.Enquiry.create({ reference: 'R9', type: 'SERVICE', name: 'a', phone: '123456789' });
  assert.equal(e.status, 'NEW');
});

test('admin secrets are not selected by default', async () => {
  const a = await M.Admin.findOne({ email: 'admin@test.com' });
  assert.equal(a.passwordHash, undefined);
  assert.equal(a.refreshTokenHash, undefined);
});
