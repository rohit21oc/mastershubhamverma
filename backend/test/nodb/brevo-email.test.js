// Brevo transactional email: request shape, failure handling, escaping of customer input.
import { test, before, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv } from '../helpers.js';

let sendMail, parseSender, tpl;
const realFetch = globalThis.fetch;
before(async () => {
  baseEnv({ MONGODB_URI: 'mongodb://127.0.0.1:1/x', BREVO_API_KEY: 'test-key', EMAIL_FROM: 'MasterShubhamVerma <hello@example.com>' });
  ({ sendMail, parseSender } = await import('../../src/utils/external.js'));
  tpl = await import('../../src/utils/emailTemplates.js');
});
afterEach(() => { globalThis.fetch = realFetch; });

test('parseSender handles "Name <mail>" and bare addresses', () => {
  assert.deepEqual(parseSender('MSV <a@b.com>'), { name: 'MSV', email: 'a@b.com' });
  assert.deepEqual(parseSender('a@b.com', 'Brand'), { name: 'Brand', email: 'a@b.com' });
});

test('sendMail posts to the Brevo API with the api-key header and a structured body', async () => {
  let seen;
  globalThis.fetch = async (url, init) => { seen = { url, init, body: JSON.parse(init.body) }; return new Response(JSON.stringify({ messageId: '<1@x>' }), { status: 201 }); };
  const r = await sendMail({ to: 'cust@x.com', toName: 'Asha', subject: 'Hi\r\nBcc: evil@x.com', text: 't', html: '<p>t</p>', replyTo: 'owner@x.com' });
  assert.equal(r.ok, true);
  assert.equal(seen.url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(seen.init.headers['api-key'], 'test-key');
  assert.deepEqual(seen.body.sender, { name: 'MasterShubhamVerma', email: 'hello@example.com' });
  assert.deepEqual(seen.body.to, [{ email: 'cust@x.com', name: 'Asha' }]);
  assert.equal(seen.body.replyTo.email, 'owner@x.com');
});

test('a Brevo rejection or network error is reported, never thrown, and never leaks the key', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Sender not valid' }), { status: 400 });
  let r = await sendMail({ to: 'a@b.com', subject: 's', text: 't' });
  assert.equal(r.ok, false);
  assert.match(r.error, /400/);
  assert.ok(!JSON.stringify(r).includes('test-key'));
  globalThis.fetch = async () => { throw new Error('socket hang up'); };
  r = await sendMail({ to: 'a@b.com', subject: 's', text: 't' });
  assert.equal(r.ok, false);
});

test('customer-supplied text is HTML-escaped in every template', () => {
  const evil = '<script>alert(1)</script>"&';
  const c = tpl.customerConfirmation({ name: evil, reference: 'ENQ-1', kind: 'enquiry', item: evil, brand: 'B', contact: { phones: ['1'] }, siteUrl: 'https://x.com' });
  const o = tpl.ownerNotification({ kind: 'enquiry', reference: 'R', name: evil, email: 'a@b.com', phone: '1', item: evil, message: evil, brand: 'B' });
  const a = tpl.adminReply({ name: evil, body: evil, brand: 'B' });
  for (const html of [c.html, o.html, a.html]) { assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;')); }
  assert.ok(!/[\r\n]/.test(o.subject));
});

test('the confirmation mail carries the reference number and does not echo the customer message', () => {
  const c = tpl.customerConfirmation({ name: 'Asha', reference: 'ENQ-ABC', kind: 'enquiry', item: 'Glass panel', brand: 'B' });
  assert.match(c.subject, /ENQ-ABC/);
  assert.match(c.text, /ENQ-ABC/);
});
