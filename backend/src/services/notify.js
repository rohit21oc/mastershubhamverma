import { Enquiry, ContactMessage, SiteSettings } from '../models/index.js';
import { env } from '../config/env.js';
import { sendMail } from '../utils/external.js';
import { siteBase } from '../utils/site.js';
import { customerConfirmation, ownerNotification, adminReply, oneLine } from '../utils/emailTemplates.js';

const PER_EMAIL_PER_HOUR = 3; // stops the form being used to spam someone else's inbox

const modelFor = (kind) => (kind === 'message' ? ContactMessage : Enquiry);

async function record(kind, id, entry) {
  try {
    await modelFor(kind).updateOne({ _id: id }, { $push: { emails: { ...entry, at: new Date() } } });
  } catch (e) {
    console.error('[mail] could not record result:', e.message);
  }
}

async function recentAutoReplies(email) {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const q = { email, emails: { $elemMatch: { kind: 'CONFIRMATION', status: 'SENT', at: { $gt: since } } } };
  const [a, b] = await Promise.all([Enquiry.countDocuments(q), ContactMessage.countDocuments(q)]);
  return a + b;
}

export const ownerEmail = (settings) => env.mail.notifyTo || env.smtp.notifyTo || settings?.contact?.email || '';

/**
 * Called right after a customer submits a form. Sends the customer an instant confirmation and alerts the owner.
 * Never throws and never blocks the HTTP response: results are stored on the record so the admin can see failures.
 */
export async function notifyNew(kind, doc) {
  try {
    const settings = (await SiteSettings.findOne({ key: 'main' }).lean()) || {};
    const brand = settings.brandName || 'MasterShubhamVerma';
    const siteUrl = siteBase(settings);
    const item = kind === 'message' ? doc.subject : doc.itemName;

    // 1) customer confirmation
    const wantsAuto = settings.notifications?.autoReply !== false;
    if (!doc.email) {
      await record(kind, doc._id, { kind: 'CONFIRMATION', status: 'SKIPPED', error: 'No email given' });
    } else if (!wantsAuto) {
      await record(kind, doc._id, { kind: 'CONFIRMATION', to: doc.email, status: 'SKIPPED', error: 'Auto-reply is turned off' });
    } else if ((await recentAutoReplies(doc.email)) >= PER_EMAIL_PER_HOUR) {
      await record(kind, doc._id, { kind: 'CONFIRMATION', to: doc.email, status: 'SKIPPED', error: 'Too many auto-replies to this address in the last hour' });
    } else {
      const mail = customerConfirmation({ name: doc.name, reference: doc.reference, kind, item, brand, contact: settings.contact, siteUrl });
      const r = await sendMail({ to: doc.email, toName: doc.name, ...mail, replyTo: ownerEmail(settings) || undefined, tags: ['auto-reply'] });
      await record(kind, doc._id, { kind: 'CONFIRMATION', to: doc.email, subject: mail.subject, status: r.ok ? 'SENT' : 'FAILED', error: r.error });
    }

    // 2) owner alert
    const to = ownerEmail(settings);
    if (to) {
      const details =
        kind === 'enquiry'
          ? { Type: doc.type, Quantity: doc.quantity, 'Property location': doc.propertyLocation, 'Property type': doc.propertyType, Area: doc.area, Budget: doc.budget }
          : {};
      const mail = ownerNotification({
        kind, reference: doc.reference, name: doc.name, email: doc.email, phone: doc.phone, item, message: doc.message, details, brand,
        adminUrl: siteUrl ? `${siteUrl}/admin/${kind === 'message' ? 'messages' : 'enquiries'}` : '',
      });
      const r = await sendMail({ to, ...mail, replyTo: doc.email || undefined, tags: ['owner-alert'] });
      await record(kind, doc._id, { kind: 'OWNER', to, subject: mail.subject, status: r.ok ? 'SENT' : 'FAILED', error: r.error });
    }
  } catch (e) {
    console.error('[mail] notifyNew failed:', e.message);
  }
}

/** Admin writes to the customer from the dashboard. Returns { ok, error }. */
export async function sendReply(kind, doc, { subject, body }, adminEmail) {
  const settings = (await SiteSettings.findOne({ key: 'main' }).lean()) || {};
  const brand = settings.brandName || 'MasterShubhamVerma';
  if (!doc.email) return { ok: false, error: 'This customer did not give an email address' };
  const mail = adminReply({ name: doc.name, body, brand, signature: settings.notifications?.signature, contact: settings.contact });
  const subj = oneLine(subject || `Re: your ${kind === 'message' ? 'message' : 'enquiry'} ${doc.reference || ''}`.trim());
  const r = await sendMail({ to: doc.email, toName: doc.name, subject: subj, ...mail, replyTo: ownerEmail(settings) || undefined, tags: ['admin-reply'] });
  await record(kind, doc._id, { kind: `REPLY by ${adminEmail}`, to: doc.email, subject: subj, status: r.ok ? 'SENT' : 'FAILED', error: r.error });
  return r;
}

/** Re-sends the confirmation (admin button), ignoring the hourly throttle. */
export async function resendConfirmation(kind, doc) {
  const settings = (await SiteSettings.findOne({ key: 'main' }).lean()) || {};
  const brand = settings.brandName || 'MasterShubhamVerma';
  if (!doc.email) return { ok: false, error: 'This customer did not give an email address' };
  const mail = customerConfirmation({ name: doc.name, reference: doc.reference, kind, item: kind === 'message' ? doc.subject : doc.itemName, brand, contact: settings.contact, siteUrl: siteBase(settings) });
  const r = await sendMail({ to: doc.email, toName: doc.name, ...mail, replyTo: ownerEmail(settings) || undefined, tags: ['auto-reply'] });
  await record(kind, doc._id, { kind: 'CONFIRMATION', to: doc.email, subject: mail.subject, status: r.ok ? 'SENT' : 'FAILED', error: r.error });
  return r;
}
