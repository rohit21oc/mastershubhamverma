import { Enquiry, ContactMessage, SiteSettings } from '../models/index.js';
import { env } from '../config/env.js';
import { sendMail } from '../utils/external.js';
import { siteBase } from '../utils/site.js';
import { ownerNotification } from '../utils/emailTemplates.js';

const modelFor = (kind) => (kind === 'message' ? ContactMessage : Enquiry);

async function record(kind, id, entry) {
  try {
    await modelFor(kind).updateOne({ _id: id }, { $push: { emails: { ...entry, at: new Date() } } });
  } catch (e) {
    console.error('[mail] could not record result:', e.message);
  }
}

export const ownerEmail = (settings) => env.mail.notifyTo || env.smtp.notifyTo || settings?.contact?.email || '';

/**
 * Called right after a customer submits a form. Alerts the owner by email (nothing is ever sent to the customer from the website).
 * Never throws and never blocks the HTTP response: results are stored on the record so the admin can see failures.
 */
export async function notifyNew(kind, doc) {
  try {
    const settings = (await SiteSettings.findOne({ key: 'main' }).lean()) || {};
    const brand = settings.brandName || 'MasterShubhamVerma';
    const siteUrl = siteBase(settings);
    const item = kind === 'message' ? doc.subject : doc.itemName;

    // owner alert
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
