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
