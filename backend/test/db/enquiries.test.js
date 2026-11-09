import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../helpers.js';

let t, product, inactive;
before(async () => {
  t = await boot('enquiries');
  await t.login();
  const cat = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Glass' } })).json.item;
  product = (await t.call('/api/admin/products', { method: 'POST', body: { name: 'Vase', category: cat._id } })).json.item;
  inactive = (await t.call('/api/admin/products', { method: 'POST', body: { name: 'Gone', category: cat._id, isActive: false } })).json.item;
});
after(() => t.stop());

const pe = (o = {}) => ({ type: 'PRODUCT', name: 'Riya', phone: '9876543210', email: 'riya@example.com', consent: true, productId: product._id, quantity: 2, message: 'hello', ...o });
const se = (o = {}) => ({ type: 'SERVICE', name: 'Amit', phone: '9876500000', email: 'amit@example.com', consent: true, serviceType: 'Home Decoration', propertyLocation: 'Patna', ...o });
const post = (body) => t.call('/api/enquiries', { method: 'POST', body, token: null });

test('valid product enquiry is saved with reference, NEW status and product association', async () => {
  const r = await post(pe());
  assert.equal(r.status, 201);
  assert.match(r.json.reference, /^ENQ-/);
  const row = await t.models.Enquiry.findOne({ reference: r.json.reference }).lean();
  assert.equal(row.status, 'NEW');
  assert.equal(String(row.productId), product._id);
  assert.equal(row.itemName, 'Vase');
  assert.equal(row.quantity, 2);
  assert.equal(row.phone, '9876543210');
});

test('references are unique across many enquiries', async () => {
  const refs = new Set();
  for (let i = 0; i < 15; i += 1) {
    const r = await post(pe({ phone: `98765432${String(i).padStart(2, '0')}`, message: `m${i}` }));
    assert.equal(r.status, 201);
    refs.add(r.json.reference);
  }
  assert.equal(refs.size, 15);
});

test('invalid enquiries are rejected and nothing is stored', async () => {
  const before = await t.models.Enquiry.countDocuments();
  for (const bad of [
    pe({ name: '' }), pe({ phone: 'abc' }), pe({ email: 'nope' }), pe({ productId: 'xyz' }), pe({ quantity: 0 }),
    pe({ message: 'x'.repeat(2001) }), se({ serviceType: '' }), { type: 'OTHER' }, {},
    pe({ productId: { $ne: null } }), pe({ name: { $gt: '' } }),
  ]) assert.equal((await post(bad)).status, 400, JSON.stringify(bad).slice(0, 80));
  assert.equal(await t.models.Enquiry.countDocuments(), before);
});

test('nonexistent, inactive and deleted products cannot be enquired about', async () => {
  assert.equal((await post(pe({ productId: 'a'.repeat(24) }))).status, 404);
  assert.equal((await post(pe({ productId: inactive._id }))).status, 404);
  const cat = (await t.call('/api/admin/categories', { method: 'POST', body: { name: 'Other' } })).json.item;
  const p = (await t.call('/api/admin/products', { method: 'POST', body: { name: 'Temp', category: cat._id } })).json.item;
  await t.call(`/api/admin/products/${p._id}`, { method: 'DELETE' });
  assert.equal((await post(pe({ productId: p._id }))).status, 404);
});

test('duplicate resubmission within 10 minutes returns the original reference, no second row', async () => {
  const body = pe({ phone: '9000000001', message: 'dup test' });
  const a = await post(body);
  const b = await post(body);
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(b.json.reference, a.json.reference);
  assert.equal(await t.models.Enquiry.countDocuments({ phone: '9000000001' }), 1);
});

test('service enquiry is saved', async () => {
  const r = await post(se());
  assert.equal(r.status, 201);
  const row = await t.models.Enquiry.findOne({ reference: r.json.reference }).lean();
  assert.equal(row.type, 'SERVICE');
  assert.equal(row.itemName, 'Home Decoration');
  assert.equal(row.propertyLocation, 'Patna');
  assert.equal(row.status, 'NEW');
});

test('contact message is saved; invalid ones rejected', async () => {
  const r = await t.call('/api/contact', { method: 'POST', token: null, body: { name: 'Sam', email: 'sam@example.com', consent: true, message: 'Hi there team' } });
  assert.equal(r.status, 201);
  assert.match(r.json.reference, /^MSG-/);
  const row = await t.models.ContactMessage.findOne({ name: 'Sam' }).lean();
  assert.equal(row.message, 'Hi there team');
  assert.equal(row.isRead, false);
  for (const bad of [{ name: 'S', message: 'Hi there' }, { name: 'Sam', message: 'x' }, { name: 'Sam', message: 'Hi there', email: 'bad', consent: true }, { name: 'Sam', message: 'Hi there', email: 'sam@example.com' }])
    assert.equal((await t.call('/api/contact', { method: 'POST', token: null, body: bad })).status, 400);
});

test('public cannot read or modify enquiries / messages', async () => {
  for (const [m, p] of [['GET', '/api/admin/enquiries'], ['GET', '/api/admin/messages'], ['GET', '/api/admin/enquiries/export.csv'], ['PATCH', '/api/admin/enquiries/' + 'a'.repeat(24)]])
    assert.equal((await t.call(p, { method: m, token: null })).status, 401);
});

test('admin: list, filter, status change, notes, delete', async () => {
  const all = await t.call('/api/admin/enquiries?limit=100');
  assert.equal(all.status, 200);
  assert.ok(all.json.total >= 18);
  const svc = await t.call('/api/admin/enquiries?type=SERVICE');
  assert.ok(svc.json.items.every((e) => e.type === 'SERVICE'));
  const found = await t.call('/api/admin/enquiries?search=Amit');
  assert.ok(found.json.total >= 1);
  const id = found.json.items[0]._id;
  const up = await t.call(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: { status: 'CONTACTED', note: 'Called back' } });
  assert.equal(up.json.item.status, 'CONTACTED');
  assert.equal(up.json.item.notes[0].text, 'Called back');
  assert.equal((await t.call('/api/admin/enquiries?status=CONTACTED')).json.total, 1);
  assert.equal((await t.call(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: { status: 'WON' } })).status, 400);
  assert.equal((await t.call(`/api/admin/enquiries/${id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await t.call(`/api/admin/enquiries/${id}`)).status, 404);
});

test('admin: contact messages read / archive / delete', async () => {
  const m = (await t.call('/api/admin/messages')).json.items[0];
  const r = await t.call(`/api/admin/messages/${m._id}`, { method: 'PATCH', body: { isRead: true, isArchived: true } });
  assert.equal(r.json.item.isArchived, true);
  assert.equal((await t.call('/api/admin/messages')).json.total, 0);
  assert.equal((await t.call('/api/admin/messages?archived=true')).json.total, 1);
  assert.equal((await t.call(`/api/admin/messages/${m._id}`, { method: 'DELETE' })).status, 200);
});

test('CSV export neutralises spreadsheet formulas and escapes quotes', async () => {
  await post(se({ name: '=HYPERLINK("x")', phone: '9111111111', message: 'say "hi", ok' }));
  const res = await t.call('/api/admin/enquiries/export.csv', { raw: true });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  const csv = await res.text();
  assert.ok(csv.startsWith('reference,type,status'));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"say ""hi"", ok"'));
});

test('public responses never expose enquiry data or private fields', async () => {
  const r = await t.call('/api/products/vase', { token: null });
  assert.ok(!/passwordHash|refreshTokenHash|9876543210/.test(r.text));
  const s = await t.call('/api/settings/public', { token: null });
  assert.ok(!/passwordHash|SECRET|smtp/i.test(s.text));
});

test('notifications count unread enquiries and messages; opening (marking read) removes them', async () => {
  const before = (await t.call('/api/admin/notifications')).json;
  const r = await post(se({ email: 'notif@example.com', name: 'Notif' }));
  const c = await t.call('/api/contact', { method: 'POST', token: null, body: { name: 'Notif', email: 'notif@example.com', consent: true, message: 'Is this available this week?' } });
  assert.equal(c.status, 201);
  const mid = (await t.call('/api/admin/notifications')).json;
  assert.equal(mid.enquiries, before.enquiries + 1);
  assert.equal(mid.messages, before.messages + 1);
  assert.equal(mid.total, mid.enquiries + mid.messages);
  assert.ok(mid.latest.some((x) => x.kind === 'enquiry' && x.reference === r.json.reference));
  const enq = await t.models.Enquiry.findOne({ reference: r.json.reference }).lean();
  const msg = await t.models.ContactMessage.findOne({ reference: c.json.reference }).lean();
  assert.equal((await t.call(`/api/admin/enquiries/${enq._id}`, { method: 'PATCH', body: { isRead: true } })).status, 200);
  assert.equal((await t.call(`/api/admin/messages/${msg._id}`, { method: 'PATCH', body: { isRead: true } })).status, 200);
  const after = (await t.call('/api/admin/notifications')).json;
  assert.equal(after.enquiries, before.enquiries);
  assert.equal(after.messages, before.messages);
  assert.equal((await t.call('/api/admin/notifications', { token: null })).status, 401);
});
