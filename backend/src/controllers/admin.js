import { z } from 'zod';
import {
  Product, Category, Service, Project, GalleryItem, Enquiry, ContactMessage, Faq, SiteSettings,
  HomepageSection, MediaAsset, ActivityLog, Artisan, Testimonial, ENQUIRY_STATUSES, GALLERY_CATEGORIES,
} from '../models/index.js';
import { asyncHandler, HttpError, pageParams, escapeRegex, uniqueSlug, audit } from '../utils/helpers.js';
import { saveFile, deleteFile, ALLOWED_MIME } from '../config/storage.js';
import { uploadsEnabled } from '../config/env.js';
import { normalizeSiteUrl } from '../utils/site.js';
import { sendReply, resendConfirmation } from '../services/notify.js';

/* ---------- generic CRUD factory ---------- */
function crud({ Model, name, nameField, slugged, soft, searchFields = [], sort = { createdAt: -1 }, populate, beforeSave }) {
  const baseFilter = soft ? { deletedAt: null } : {};
  return {
    list: asyncHandler(async (req, res) => {
      const { page, limit, skip } = pageParams(req.query);
      const q = { ...baseFilter };
      if (req.query.search && searchFields.length) {
        const rx = new RegExp(escapeRegex(req.query.search), 'i');
        q.$or = searchFields.map((f) => ({ [f]: rx }));
      }
      for (const f of ['category', 'isActive', 'isFeatured']) {
        if (req.query[f] !== undefined && req.query[f] !== '') q[f] = req.query[f] === 'true' ? true : req.query[f] === 'false' ? false : req.query[f];
      }
      let cur = Model.find(q).sort(sort).skip(skip).limit(limit);
      if (populate) cur = cur.populate(populate);
      const [items, total] = await Promise.all([cur.lean(), Model.countDocuments(q)]);
      res.json({ items, total, page, pages: Math.ceil(total / limit) });
    }),
    get: asyncHandler(async (req, res) => {
      let cur = Model.findOne({ _id: req.params.id, ...baseFilter });
      if (populate) cur = cur.populate(populate);
      const item = await cur.lean();
      if (!item) throw new HttpError(404, `${name} not found`);
      res.json({ item });
    }),
    create: asyncHandler(async (req, res) => {
      const data = { ...req.body };
      if (beforeSave) await beforeSave(data);
      if (slugged) data.slug = await uniqueSlug(Model, data.slug || data[nameField]);
      const item = await Model.create(data);
      await audit(req, 'CREATE', name, item._id, item[nameField]);
      res.status(201).json({ item });
    }),
    update: asyncHandler(async (req, res) => {
      const existing = await Model.findOne({ _id: req.params.id, ...baseFilter });
      if (!existing) throw new HttpError(404, `${name} not found`);
      const data = { ...req.body };
      if (beforeSave) await beforeSave(data);
      if (slugged && data.slug && data.slug !== existing.slug) data.slug = await uniqueSlug(Model, data.slug, existing._id);
      else delete data.slug;
      existing.set(data);
      await existing.save();
      await audit(req, 'UPDATE', name, existing._id, existing[nameField]);
      res.json({ item: existing });
    }),
    remove: asyncHandler(async (req, res) => {
      const existing = await Model.findOne({ _id: req.params.id, ...baseFilter });
      if (!existing) throw new HttpError(404, `${name} not found`);
      if (soft) {
        existing.deletedAt = new Date();
        existing.isActive = false;
        await existing.save();
      } else {
        await existing.deleteOne();
      }
      await audit(req, 'DELETE', name, existing._id, existing[nameField]);
      res.json({ ok: true });
    }),
  };
}

/* ---------- schemas ---------- */
const img = z.object({ url: z.string().min(1), alt: z.string().optional(), mediaId: z.string().optional() });
const seoS = z.object({ title: z.string().optional(), description: z.string().optional(), ogImage: z.string().optional() }).optional();
const str = z.string().trim();

export const productSchema = z.object({
  name: str.min(2).max(150),
  slug: str.optional(),
  category: z.string().length(24),
  shortDescription: str.max(300).optional(),
  description: str.max(10000).optional(),
  images: z.array(img).max(20).optional(),
  material: str.optional(),
  dimensions: str.optional(),
  artisan: str.max(120).optional(),
  origin: str.max(120).optional(),
  technique: str.max(200).optional(),
  colours: z.array(str).optional(),
  specifications: z.array(z.object({ label: str, value: str })).optional(),
  variations: z.array(z.object({ name: str, options: z.array(str) })).optional(),
  price: z.coerce.number().min(0).nullable().optional(),
  showPrice: z.boolean().optional(),
  availability: z.enum(['IN_STOCK', 'MADE_TO_ORDER', 'OUT_OF_STOCK']).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  seo: seoS,
});
export const categorySchema = z.object({
  name: str.min(2).max(100), slug: str.optional(), description: str.optional(), image: str.optional(),
  parent: z.union([z.literal(''), z.string().length(24)]).nullable().optional(),
  order: z.coerce.number().optional(), isActive: z.boolean().optional(),
});
export const serviceSchema = z.object({
  title: str.min(2).max(150), slug: str.optional(), shortDescription: str.max(300).optional(), description: str.optional(),
  features: z.array(str).optional(), approach: str.max(3000).optional(), images: z.array(img).optional(), order: z.coerce.number().optional(),
  isActive: z.boolean().optional(), seo: seoS,
});
export const projectSchema = z.object({
  title: str.min(2).max(150), slug: str.optional(), category: str.optional(), location: str.optional(), description: str.optional(), approach: str.max(3000).optional(),
  images: z.array(img).optional(), isFeatured: z.boolean().optional(), isActive: z.boolean().optional(), seo: seoS,
});
export const galleryItemSchema = z.object({
  type: z.enum(['image', 'video']).optional(), url: str.min(1), title: str.optional(), description: str.optional(), alt: str.optional(),
  category: z.enum(GALLERY_CATEGORIES).optional(), order: z.coerce.number().optional(), isActive: z.boolean().optional(),
});
export const artisanSchema = z.object({
  name: str.min(2).max(120), craft: str.max(120).optional(), origin: str.max(120).optional(), bio: str.max(3000).optional(),
  photo: str.optional(), order: z.coerce.number().optional(), isActive: z.boolean().optional(),
});
export const testimonialSchema = z.object({
  name: str.min(2).max(120), location: str.max(120).optional(), text: str.min(5).max(1500),
  order: z.coerce.number().optional(), isActive: z.boolean().optional(),
});
export const faqSchema = z.object({
  question: str.min(3), answer: str.min(2), order: z.coerce.number().optional(), isActive: z.boolean().optional(),
});

export const products = crud({
  Model: Product, name: 'Product', nameField: 'name', slugged: true, soft: true,
  searchFields: ['name', 'shortDescription'], populate: { path: 'category', select: 'name slug' },
  beforeSave: (d) => { if (d.price === null) d.price = undefined; },
});
export const categories = crud({
  Model: Category, name: 'Category', nameField: 'name', slugged: true, sort: { order: 1, name: 1 },
  beforeSave: (d) => { if (d.parent === '') d.parent = null; },
});
export const artisans = crud({ Model: Artisan, name: 'Artisan', nameField: 'name', sort: { order: 1, createdAt: 1 } });
export const testimonials = crud({ Model: Testimonial, name: 'Testimonial', nameField: 'name', sort: { order: 1, createdAt: -1 } });
export const services = crud({ Model: Service, name: 'Service', nameField: 'title', slugged: true, soft: true, sort: { order: 1 } });
export const projects = crud({ Model: Project, name: 'Project', nameField: 'title', slugged: true, soft: true, searchFields: ['title', 'location'] });
export const gallery = crud({ Model: GalleryItem, name: 'GalleryItem', nameField: 'title', sort: { order: 1, createdAt: -1 } });
export const faqs = crud({ Model: Faq, name: 'FAQ', nameField: 'question', sort: { order: 1 } });

// category cannot be deleted while products use it
const origCatRemove = categories.remove;
categories.remove = asyncHandler(async (req, res, next) => {
  if (await Product.exists({ category: req.params.id, deletedAt: null })) throw new HttpError(409, 'Category has products. Move or delete them first.');
  if (await Category.exists({ parent: req.params.id })) throw new HttpError(409, 'Category has sub-collections. Move or delete them first.');
  return origCatRemove(req, res, next);
});

export const reorder = (Model) =>
  asyncHandler(async (req, res) => {
    const ids = z.object({ ids: z.array(z.string().length(24)) }).parse(req.body).ids;
    await Model.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { order: i } } })));
    await audit(req, 'REORDER', Model.modelName, '', `${ids.length} items`);
    res.json({ ok: true });
  });

/* ---------- enquiries ---------- */
export const enquiryPatchSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  note: str.max(2000).optional(),
  isRead: z.boolean().optional(),
});

export const listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query);
  const q = enquiryFilter(req.query);
  const [items, total] = await Promise.all([
    Enquiry.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Enquiry.countDocuments(q),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

function enquiryFilter(query) {
  const q = {};
  if (query.status) q.status = String(query.status);
  if (query.type) q.type = String(query.type);
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    q.$or = [{ name: rx }, { phone: rx }, { email: rx }, { reference: rx }];
  }
  if (query.from || query.to) {
    q.createdAt = {};
    if (query.from) q.createdAt.$gte = new Date(query.from);
    if (query.to) q.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }
  return q;
}

export const getEnquiry = asyncHandler(async (req, res) => {
  const item = await Enquiry.findById(req.params.id).lean();
  if (!item) throw new HttpError(404, 'Enquiry not found');
  res.json({ item });
});

export const patchEnquiry = asyncHandler(async (req, res) => {
  const e = await Enquiry.findById(req.params.id);
  if (!e) throw new HttpError(404, 'Enquiry not found');
  const { status, note, isRead } = req.body;
  if (typeof isRead === 'boolean') e.isRead = isRead;
  if (status && status !== e.status) {
    await audit(req, 'STATUS', 'Enquiry', e._id, `${e.status} → ${status}`);
    e.status = status;
  }
  if (note) e.notes.push({ text: note, by: req.admin.email });
  await e.save();
  res.json({ item: e });
});

export const deleteEnquiry = asyncHandler(async (req, res) => {
  const e = await Enquiry.findByIdAndDelete(req.params.id);
  if (!e) throw new HttpError(404, 'Enquiry not found');
  await audit(req, 'DELETE', 'Enquiry', e._id, e.reference);
  res.json({ ok: true });
});

const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // CSV injection guard
  return `"${s.replace(/"/g, '""')}"`;
};

export const exportEnquiries = asyncHandler(async (req, res) => {
  const items = await Enquiry.find(enquiryFilter(req.query)).sort({ createdAt: -1 }).limit(5000).lean();
  const cols = ['reference', 'type', 'status', 'name', 'phone', 'email', 'itemName', 'quantity', 'serviceType', 'propertyLocation', 'propertyType', 'area', 'budget', 'message', 'createdAt'];
  const csv = [cols.join(','), ...items.map((i) => cols.map((c) => csvCell(i[c] instanceof Date ? i[c].toISOString() : i[c])).join(','))].join('\n');
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="enquiries.csv"' }).send(csv);
});

/* ---------- contact messages ---------- */
export const listMessages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query);
  const q = { isArchived: req.query.archived === 'true' };
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    q.$or = [{ name: rx }, { email: rx }, { phone: rx }, { reference: rx }, { message: rx }];
  }
  const [items, total] = await Promise.all([
    ContactMessage.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ContactMessage.countDocuments(q),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});
export const messagePatchSchema = z.object({ isRead: z.boolean().optional(), isArchived: z.boolean().optional(), status: z.enum(ENQUIRY_STATUSES).optional(), note: str.max(2000).optional() });
export const patchMessage = asyncHandler(async (req, res) => {
  const { note, ...rest } = req.body;
  const upd = { ...rest };
  if (note) upd.$push = { notes: { text: note, by: req.admin.email, at: new Date() } };
  const m = await ContactMessage.findByIdAndUpdate(req.params.id, upd, { new: true });
  if (!m) throw new HttpError(404, 'Message not found');
  res.json({ item: m });
});

/* ---------- email: reply to a customer / resend confirmation ---------- */
export const replySchema = z.object({ subject: str.max(150).optional(), body: z.string().trim().min(2).max(5000) });
const emailKinds = { enquiries: ['enquiry', Enquiry], messages: ['message', ContactMessage] };
export const replyTo = (collection) => asyncHandler(async (req, res) => {
  const [kind, Model] = emailKinds[collection];
  const doc = await Model.findById(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  const r = await sendReply(kind, doc, req.body, req.admin.email);
  if (!r.ok) throw new HttpError(502, `Email was not sent: ${r.error}`);
  if (kind === 'message') await ContactMessage.updateOne({ _id: doc._id }, { isRead: true, ...(doc.status === 'NEW' ? { status: 'CONTACTED' } : {}) });
  else await Enquiry.updateOne({ _id: doc._id }, { isRead: true, ...(doc.status === 'NEW' ? { status: 'CONTACTED' } : {}) });
  await audit(req, 'EMAIL_REPLY', kind === 'message' ? 'ContactMessage' : 'Enquiry', doc._id, doc.reference);
  res.json({ item: await Model.findById(doc._id).lean() });
});
export const resendTo = (collection) => asyncHandler(async (req, res) => {
  const [kind, Model] = emailKinds[collection];
  const doc = await Model.findById(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  const r = await resendConfirmation(kind, doc);
  if (!r.ok) throw new HttpError(502, `Email was not sent: ${r.error}`);
  res.json({ item: await Model.findById(doc._id).lean() });
});

/* ---------- customers: everyone who has enquired or written, grouped by email/phone ---------- */
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);
export const buildCustomers = (enquiries, messages) => {
  const map = new Map();
  const add = (kind, d) => {
    const key = d.email ? `e:${String(d.email).toLowerCase()}` : d.phone ? `p:${digits(d.phone)}` : `i:${d._id}`;
    let c = map.get(key);
    if (!c) { c = { key, name: d.name, email: d.email || '', phone: d.phone || '', enquiries: 0, messages: 0, lastAt: d.createdAt, items: [] }; map.set(key, c); }
    if (!c.email && d.email) c.email = d.email;
    if (!c.phone && d.phone) c.phone = d.phone;
    c[kind === 'enquiry' ? 'enquiries' : 'messages'] += 1;
    if (d.createdAt > c.lastAt) { c.lastAt = d.createdAt; c.name = d.name; }
    c.items.push({ kind, id: String(d._id), reference: d.reference, label: kind === 'enquiry' ? d.itemName : d.subject || 'Message', status: d.status, createdAt: d.createdAt });
  };
  enquiries.forEach((d) => add('enquiry', d));
  messages.forEach((d) => add('message', d));
  return [...map.values()].map((c) => ({ ...c, items: c.items.sort((a, b) => b.createdAt - a.createdAt) })).sort((a, b) => b.lastAt - a.lastAt);
};
export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query);
  const sel = 'name email phone reference status createdAt itemName subject';
  const [enq, msg] = await Promise.all([Enquiry.find().select(sel).limit(5000).lean(), ContactMessage.find().select(sel).limit(5000).lean()]);
  let all = buildCustomers(enq, msg);
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    all = all.filter((c) => rx.test(c.name) || rx.test(c.email) || rx.test(c.phone));
  }
  res.json({ items: all.slice(skip, skip + limit), total: all.length, page, pages: Math.ceil(all.length / limit) });
});
export const deleteMessage = asyncHandler(async (req, res) => {
  const m = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!m) throw new HttpError(404, 'Message not found');
  await audit(req, 'DELETE', 'ContactMessage', m._id);
  res.json({ ok: true });
});

/* ---------- settings & homepage ---------- */
export const settingsSchema = z.object({
  brandName: str.optional(), tagline: str.optional(), logo: str.optional(), favicon: str.optional(),
  contact: z.object({
    phones: z.array(str).optional(), whatsapp: str.optional(), email: z.union([z.literal(''), z.string().email()]).optional(),
    address: str.optional(), mapsUrl: str.optional(), mapsEmbedUrl: str.optional(), openingHours: str.optional(),
  }).optional(),
  social: z.object({ instagram: str.optional(), facebook: str.optional(), youtube: str.optional(), pinterest: str.optional() }).optional(),
  owner: z.object({ name: str.max(120).optional(), role: str.max(120).optional(), bio: str.max(4000).optional(), quote: str.max(300).optional(), photo: str.optional(), visible: z.boolean().optional(),
    recognition: z.object({ title: str.max(160).optional(), detail: str.max(600).optional(), date: str.max(60).optional(), linkText: str.max(80).optional(), link: z.union([z.literal(''), z.string().max(500).regex(/^https?:\/\//i, 'Link must start with http:// or https://')]).optional() }).optional() }).optional(),
  nav: z.array(z.object({ label: str, path: str, visible: z.boolean() })).optional(),
  policies: z.object({ privacy: z.string().max(40000).optional(), cookies: z.string().max(40000).optional() }).optional(),
  highlights: z.object(Object.fromEntries(['achievements', 'works', 'moments', 'press', 'articles', 'journey'].map((k) => [k, z.array(z.object({
    image: str.max(600).optional(), title: str.max(200).optional(), org: str.max(160).optional(), date: str.max(80).optional(), detail: str.max(k === 'articles' ? 8000 : 1200).optional(),
    link: z.union([z.literal(''), z.string().url().max(500)]).optional(),
  })).max(24).optional()]))).optional(),
  notifications: z.object({ autoReply: z.boolean().optional(), signature: str.max(300).optional() }).optional(),
  footer: z.object({ description: str.optional(), copyright: str.optional() }).optional(),
  about: z.object({
    intro: str.optional(), description: str.optional(), vision: str.optional(), mission: str.optional(),
    story: str.optional(), image: str.optional(), visible: z.boolean().optional(),
  }).optional(),
  seo: z.object({
    home: seoS, canonicalBase: str.max(200).optional(),
    pages: z.record(z.object({ title: str.optional(), description: str.optional() })).optional(),
  }).optional(),
});

export const getSettings = asyncHandler(async (_req, res) => {
  res.json({ settings: (await SiteSettings.findOne({ key: 'main' }).lean()) || {} });
});
export const putSettings = asyncHandler(async (req, res) => {
  // rejects embed URLs that are not Google Maps, so no arbitrary iframes/scripts reach the public site
  const embed = req.body.contact?.mapsEmbedUrl;
  if (embed && !/^https:\/\/www\.google\.com\/maps\/embed/.test(embed)) throw new HttpError(400, 'Maps embed URL must start with https://www.google.com/maps/embed');
  // the website address is stored as a clean https origin; it drives the sitemap, canonical links and email links
  if (typeof req.body.seo?.canonicalBase === 'string') {
    const raw = req.body.seo.canonicalBase.trim();
    const clean = normalizeSiteUrl(raw);
    if (raw && !clean) throw new HttpError(400, 'Enter a valid website address, e.g. https://www.yourdomain.com');
    req.body.seo.canonicalBase = clean;
  }
  if (req.body.policies) req.body.policies.updatedAt = new Date();
  const flat = {};
  const walk = (obj, prefix = '') => {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, `${prefix}${k}.`);
      else flat[`${prefix}${k}`] = v;
    }
  };
  walk(req.body);
  const s = await SiteSettings.findOneAndUpdate({ key: 'main' }, { $set: flat }, { upsert: true, new: true });
  await audit(req, 'UPDATE', 'SiteSettings', s._id, Object.keys(req.body).join(','));
  res.json({ settings: s });
});

export const homepageSchema = z.object({
  slides: z.array(z.object({
    image: str.optional(), heading: str.optional(), description: str.optional(), ctaText: str.optional(), ctaLink: str.optional(),
    cta2Text: str.optional(), cta2Link: str.optional(), isActive: z.boolean().optional(),
  })).optional(),
  sections: z.record(z.object({ visible: z.boolean().optional(), title: str.optional(), description: str.optional() })).optional(),
  featuredProducts: z.array(z.string().length(24)).optional(),
  featuredProjects: z.array(z.string().length(24)).optional(),
});
export const getHomepage = asyncHandler(async (_req, res) => {
  res.json({ homepage: (await HomepageSection.findOne({ key: 'main' }).lean()) || { slides: [], sections: {}, featuredProducts: [], featuredProjects: [] } });
});
export const putHomepage = asyncHandler(async (req, res) => {
  const h = await HomepageSection.findOneAndUpdate({ key: 'main' }, { $set: req.body }, { upsert: true, new: true, setDefaultsOnInsert: true });
  await audit(req, 'UPDATE', 'Homepage', h._id);
  res.json({ homepage: h });
});

/* ---------- media ---------- */
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!uploadsEnabled) throw new HttpError(503, 'File storage is not configured. Set the R2_* environment variables.');
  const files = req.files || [];
  if (!files.length) throw new HttpError(400, 'No files uploaded');
  const folder = req.body.folder || 'gallery';
  for (const f of files) {
    if (!ALLOWED_MIME.includes(f.mimetype)) throw new HttpError(400, `Unsupported file type: ${f.mimetype}`);
    if (!magicOk(f)) throw new HttpError(400, `File content does not match type: ${f.originalname}`);
  }
  // validate everything first, then upload to storage in parallel
  const out = await Promise.all(
    files.map(async (f) => {
      const { key, url } = await saveFile({ buffer: f.buffer, mimeType: f.mimetype, folder });
      return MediaAsset.create({ key, url, filename: f.originalname, mimeType: f.mimetype, size: f.size, folder });
    })
  );
  await audit(req, 'UPLOAD', 'Media', '', `${out.length} file(s)`);
  res.status(201).json({ items: out });
});

function magicOk({ buffer: b, mimetype }) {
  const hex = b.subarray(0, 12).toString('hex');
  if (mimetype === 'image/jpeg') return hex.startsWith('ffd8ff');
  if (mimetype === 'image/png') return hex.startsWith('89504e47');
  if (mimetype === 'image/gif') return hex.startsWith('47494638');
  if (mimetype === 'image/webp') return b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP';
  if (mimetype === 'video/mp4') return b.subarray(4, 8).toString() === 'ftyp';
  if (mimetype === 'video/webm') return hex.startsWith('1a45dfa3');
  return false;
}

export const listMedia = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 24);
  const q = {};
  if (req.query.folder) q.folder = String(req.query.folder);
  if (req.query.search) q.filename = new RegExp(escapeRegex(req.query.search), 'i');
  const [items, total] = await Promise.all([MediaAsset.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), MediaAsset.countDocuments(q)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

async function mediaInUse(url) {
  const checks = await Promise.all([
    Product.exists({ 'images.url': url }), Service.exists({ 'images.url': url }), Project.exists({ 'images.url': url }),
    GalleryItem.exists({ url }), HomepageSection.exists({ 'slides.image': url }),
    SiteSettings.exists({ $or: [{ logo: url }, { favicon: url }, { 'about.image': url }] }), Category.exists({ image: url }),
  ]);
  return checks.some(Boolean);
}

export const deleteMedia = asyncHandler(async (req, res) => {
  const m = await MediaAsset.findById(req.params.id);
  if (!m) throw new HttpError(404, 'Media not found');
  if (await mediaInUse(m.url)) throw new HttpError(409, 'This file is in use. Remove it from its content first.');
  await deleteFile(m.key);
  await m.deleteOne();
  await audit(req, 'DELETE', 'Media', m._id, m.filename);
  res.json({ ok: true });
});

/* ---------- dashboard ---------- */
export const dashboard = asyncHandler(async (_req, res) => {
  const [totalProducts, activeProducts, totalServices, totalProjects, totalGallery, newEnquiries, pendingEnquiries, totalMessages, recentEnquiries, recentProducts, recentActivity] =
    await Promise.all([
      Product.countDocuments({ deletedAt: null }),
      Product.countDocuments({ deletedAt: null, isActive: true }),
      Service.countDocuments({ deletedAt: null }),
      Project.countDocuments({ deletedAt: null }),
      GalleryItem.countDocuments(),
      Enquiry.countDocuments({ status: 'NEW' }),
      Enquiry.countDocuments({ status: { $in: ['NEW', 'CONTACTED', 'IN_DISCUSSION'] } }),
      ContactMessage.countDocuments(),
      Enquiry.find().sort({ createdAt: -1 }).limit(5).lean(),
      Product.find({ deletedAt: null }).sort({ createdAt: -1 }).limit(5).select('name slug images isActive createdAt').lean(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);
  res.json({
    counts: { totalProducts, activeProducts, totalServices, totalProjects, totalGallery, newEnquiries, pendingEnquiries, totalMessages },
    recentEnquiries, recentProducts, recentActivity,
  });
});

/* ---------- notifications: unread counts + the latest unread items (bell icon and menu counters) ---------- */
export const notifications = asyncHandler(async (_req, res) => {
  const unreadEnq = { isRead: false };
  const unreadMsg = { isRead: false, isArchived: false };
  const [enquiries, messages, e, m] = await Promise.all([
    Enquiry.countDocuments(unreadEnq),
    ContactMessage.countDocuments(unreadMsg),
    Enquiry.find(unreadEnq).sort({ createdAt: -1 }).limit(6).select('name itemName type reference createdAt').lean(),
    ContactMessage.find(unreadMsg).sort({ createdAt: -1 }).limit(6).select('name subject reference createdAt').lean(),
  ]);
  const latest = [
    ...e.map((x) => ({ kind: 'enquiry', id: String(x._id), title: x.name, detail: x.itemName || x.type, reference: x.reference, at: x.createdAt })),
    ...m.map((x) => ({ kind: 'message', id: String(x._id), title: x.name, detail: x.subject || 'New message', reference: x.reference, at: x.createdAt })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 8);
  res.set('Cache-Control', 'no-store');
  res.json({ enquiries, messages, total: enquiries + messages, latest });
});
