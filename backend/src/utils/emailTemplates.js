// Plain, table-free HTML emails. Every piece of customer-supplied text is escaped.
export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Header values must be single-line.
export const oneLine = (v, max = 150) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

const paragraphs = (text) =>
  String(text ?? '')
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');

function layout({ brand, bodyHtml, footer }) {
  return `<!doctype html><html><body style="margin:0;background:#f3ebdd;font-family:Arial,Helvetica,sans-serif;color:#331917">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#ffffff;border-top:4px solid #b86f54;padding:28px 26px">
<p style="margin:0 0 22px;font-size:13px;letter-spacing:.2em;font-weight:bold;text-transform:uppercase">${esc(brand)}</p>
${bodyHtml}
</div>
<p style="margin:14px 4px 0;font-size:12px;color:#6b5a55;line-height:1.5">${footer}</p>
</div></body></html>`;
}

const contactLines = (c = {}) =>
  [c.phones?.[0] && `Phone: ${c.phones[0]}`, c.whatsapp && `WhatsApp: +${String(c.whatsapp).replace(/\D/g, '')}`, c.email && `Email: ${c.email}`, c.address && `Visit us: ${c.address}`].filter(Boolean);

/** Immediate acknowledgement sent to the customer. */
export function customerConfirmation({ name, reference, kind, item, brand, contact, siteUrl }) {
  const subject = `We received your ${kind === 'message' ? 'message' : 'enquiry'} (${reference})`;
  const lines = contactLines(contact);
  const textLines = [
    `Hello ${oneLine(name, 80)},`,
    '',
    `Thank you for contacting ${brand}. We have received your ${kind === 'message' ? 'message' : 'enquiry'}${item ? ` about "${oneLine(item)}"` : ''}.`,
    `Reference number: ${reference}`,
    '',
    'Our team will get back to you as soon as possible. Please keep your reference number handy.',
    ...(lines.length ? ['', 'You can also reach us here:', ...lines] : []),
    '',
    'If you did not make this request, you can ignore this email.',
    '',
    brand,
    ...(siteUrl ? [siteUrl] : []),
  ];
  const html = layout({
    brand,
    bodyHtml: `<p style="margin:0 0 14px">Hello ${esc(oneLine(name, 80))},</p>
<p style="margin:0 0 14px">Thank you for contacting <strong>${esc(brand)}</strong>. We have received your ${kind === 'message' ? 'message' : 'enquiry'}${item ? ` about <strong>${esc(oneLine(item))}</strong>` : ''}.</p>
<p style="margin:0 0 18px;padding:12px 14px;background:#f3ebdd">Reference number<br><strong style="font-size:18px;letter-spacing:.06em">${esc(reference)}</strong></p>
<p style="margin:0 0 14px">Our team will get back to you as soon as possible.</p>
${lines.length ? `<p style="margin:18px 0 6px;font-weight:bold">You can also reach us here</p><p style="margin:0 0 14px;line-height:1.7">${lines.map(esc).join('<br>')}</p>` : ''}`,
    footer: `If you did not make this request, you can ignore this email.${siteUrl ? ` · <a href="${esc(siteUrl)}" style="color:#6b5a55">${esc(siteUrl)}</a>` : ''}`,
  });
  return { subject, text: textLines.join('\n'), html };
}

/** Notification to the business owner when a new enquiry/message arrives. */
export function ownerNotification({ kind, reference, name, email, phone, item, message, details = {}, adminUrl, brand }) {
  const subject = oneLine(`New ${kind} ${reference}: ${name}${item ? ` · ${item}` : ''}`);
  const rows = [['Reference', reference], ['Name', name], ['Phone', phone], ['Email', email], [kind === 'message' ? 'Subject' : 'For', item], ...Object.entries(details)].filter(([, v]) => v);
  const text = [...rows.map(([k, v]) => `${k}: ${v}`), '', message ? `Message:\n${message}` : '', adminUrl ? `\nOpen in admin: ${adminUrl}` : ''].join('\n');
  const html = layout({
    brand,
    bodyHtml: `<p style="margin:0 0 14px;font-weight:bold">New ${esc(kind)} received</p>
<p style="margin:0 0 14px;line-height:1.8">${rows.map(([k, v]) => `<span style="color:#6b5a55">${esc(k)}:</span> ${esc(v)}`).join('<br>')}</p>
${message ? `<p style="margin:0 0 6px;color:#6b5a55">Message</p><div style="padding:12px 14px;background:#f3ebdd">${paragraphs(message)}</div>` : ''}
${adminUrl ? `<p style="margin:18px 0 0"><a href="${esc(adminUrl)}" style="color:#b86f54">Open in admin</a></p>` : ''}`,
    footer: 'Replying to this email writes to the customer directly.',
  });
  return { subject, text, html };
}

/** A reply written by the admin from the dashboard. */
export function adminReply({ name, body, brand, signature, contact }) {
  const lines = contactLines(contact);
  const text = [`Hello ${oneLine(name, 80)},`, '', body, '', signature || brand, ...(lines.length ? ['', ...lines] : [])].join('\n');
  const html = layout({
    brand,
    bodyHtml: `<p style="margin:0 0 14px">Hello ${esc(oneLine(name, 80))},</p>${paragraphs(body)}<p style="margin:18px 0 0">${esc(signature || brand)}</p>`,
    footer: lines.map(esc).join(' · '),
  });
  return { text, html };
}
