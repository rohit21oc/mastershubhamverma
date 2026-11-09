import { z } from 'zod';
import {
  Product, Category, Service, Project, GalleryItem, Faq, SiteSettings, HomepageSection, Enquiry, ContactMessage, Artisan, Testimonial,
} from '../models/index.js';
import { asyncHandler, HttpError, pageParams, escapeRegex, referenceNumber } from '../utils/helpers.js';
import { notifyNew } from '../services/notify.js';
import { siteBase } from '../utils/site.js';
import { buildSitemap, buildRobots, STATIC_PATHS } from '../utils/seo.js';
import { env } from '../config/env.js';

const live = { isActive: true, deletedAt: null };

const productCard = 'name slug category shortDescription images material price showPrice availability isFeatured artisan origin';

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 12);
  const q = { ...live };
  if (req.query.category) {
    // a top-level category (segment) also includes the products of its sub-collections
    const cat = await Category.findOne({ slug: String(req.query.category), isActive: true });
    if (!cat) q.category = null;
    else {
      const kids = await Category.find({ parent: cat._id, isActive: true }).select('_id').lean();
      q.category = kids.length ? { $in: [cat._id, ...kids.map((k) => k._id)] } : cat._id;
    }
  }
  if (req.query.featured === 'true') q.isFeatured = true;
  if (req.query.search) q.name = new RegExp(escapeRegex(req.query.search), 'i');
  const [items, total] = await Promise.all([
    Product.find(q).select(productCard).populate('category', 'name slug').sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(q),
  ]);
  res.json({ items: items.map(maskPrice), total, page, pages: Math.ceil(total / limit) });
});

const maskPrice = (p) => (p.showPrice && p.price != null ? p : { ...p, price: null });

export const getProduct = asyncHandler(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, ...live })
    .populate({ path: 'category', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).lean();
  if (!p) throw new HttpError(404, 'Product not found');
  const related = await Product.find({ ...live, category: p.category._id, _id: { $ne: p._id } })
    .select(productCard).populate('category', 'name slug').limit(4).lean();
  res.json({ product: maskPrice(p), related: related.map(maskPrice) });
});

export const listCategories = asyncHandler(async (_req, res) => {
  res.json({ items: await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean() });
});

export const listServices = asyncHandler(async (_req, res) => {
  res.json({ items: await Service.find(live).sort({ order: 1, createdAt: 1 }).lean() });
});
export const getService = asyncHandler(async (req, res) => {
  const s = await Service.findOne({ slug: req.params.slug, ...live }).lean();
  if (!s) throw new HttpError(404, 'Service not found');
  res.json({ service: s });
});

export const listProjects = asyncHandler(async (req, res) => {
  const q = { ...live };
  if (req.query.featured === 'true') q.isFeatured = true;
  res.json({ items: await Project.find(q).sort({ createdAt: -1 }).lean() });
});
export const getProject = asyncHandler(async (req, res) => {
  const p = await Project.findOne({ slug: req.params.slug, ...live }).lean();
  if (!p) throw new HttpError(404, 'Project not found');
  res.json({ project: p });
});

export const listGallery = asyncHandler(async (req, res) => {
  const q = { isActive: true };
  if (req.query.category) q.category = String(req.query.category);
  res.json({ items: await GalleryItem.find(q).sort({ order: 1, createdAt: -1 }).lean() });
});

export const listArtisans = asyncHandler(async (_req, res) => {
  res.json({ items: await Artisan.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean() });
});
export const listTestimonials = asyncHandler(async (_req, res) => {
  res.json({ items: await Testimonial.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean() });
});

export const listFaqs = asyncHandler(async (_req, res) => {
  res.json({ items: await Faq.find({ isActive: true }).sort({ order: 1 }).lean() });
});

export const publicSettings = asyncHandler(async (_req, res) => {
  const s = (await SiteSettings.findOne({ key: 'main' }).lean()) || {};
  res.json({ settings: s });
});

export const publicHomepage = asyncHandler(async (_req, res) => {
  const h = (await HomepageSection.findOne({ key: 'main' }).lean()) || { slides: [], sections: {} };
  const [fp, fj] = await Promise.all([
    h.featuredProducts?.length
      ? Product.find({ _id: { $in: h.featuredProducts }, ...live }).select(productCard).populate('category', 'name slug').lean()
      : Product.find({ ...live, isFeatured: true }).select(productCard).populate('category', 'name slug').limit(8).lean(),
    h.featuredProjects?.length
      ? Project.find({ _id: { $in: h.featuredProjects }, ...live }).lean()
      : Project.find({ ...live, isFeatured: true }).limit(6).lean(),
  ]);
  res.json({
    slides: (h.slides || []).filter((s) => s.isActive),
    sections: h.sections || {},
    featuredProducts: fp.map(maskPrice),
    featuredProjects: fj,
  });
});

const phone = z.string().trim().regex(/^[0-9+\-\s()]{7,18}$/, 'Enter a valid phone number');
// Email is required so the customer can get an instant confirmation; consent to the privacy policy is required too.
const reqEmail = z.string().trim().toLowerCase().email('Enter a valid email').max(160);
const consent = z.literal(true, { error: 'Please accept the privacy policy' });

export const enquirySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('PRODUCT'),
    name: z.string().trim().min(2).max(100),
    phone,
    email: reqEmail,
    consent,
    productId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid product'),
    quantity: z.coerce.number().int().min(1).max(10000).default(1),
    message: z.string().trim().max(2000).optional(),
    turnstileToken: z.string().optional(),
  }),
  z.object({
    type: z.literal('SERVICE'),
    name: z.string().trim().min(2).max(100),
    phone,
    email: reqEmail,
    consent,
    serviceType: z.string().trim().min(2).max(120),
    propertyLocation: z.string().trim().max(200).optional(),
    propertyType: z.string().trim().max(100).optional(),
    area: z.string().trim().max(60).optional(),
    budget: z.string().trim().max(60).optional(),
    message: z.string().trim().max(3000).optional(),
    turnstileToken: z.string().optional(),
  }),
]);

export const createEnquiry = asyncHandler(async (req, res) => {
  const { turnstileToken, consent: _c, ...data } = req.body;
  if (data.type === 'PRODUCT') {
    const product = await Product.findOne({ _id: data.productId, ...live }).select('name');
    if (!product) throw new HttpError(404, 'Product not found');
    data.itemName = product.name;
  } else {
    data.itemName = data.serviceType;
  }

  // Same person re-sending the same request within 10 minutes (double click / refresh): return the original reference.
  const dup = await Enquiry.findOne({
    phone: data.phone, email: data.email, type: data.type, itemName: data.itemName, message: data.message || undefined,
    createdAt: { $gt: new Date(Date.now() - 10 * 60 * 1000) },
  }).select('reference');
  if (dup) return res.status(200).json({ reference: dup.reference, duplicate: true, message: 'We already have this request.' });

  let enquiry;
  for (let attempt = 0; attempt < 3 && !enquiry; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      enquiry = await Enquiry.create({ ...data, reference: referenceNumber('ENQ'), status: 'NEW', consentAt: new Date() });
    } catch (e) {
      if (e.code !== 11000 || attempt === 2) throw e; // reference collision: try a new one
    }
  }
  notifyNew('enquiry', enquiry); // instant confirmation + owner alert, runs in the background
  res.status(201).json({ reference: enquiry.reference, message: 'Enquiry received. We will contact you soon.', emailed: Boolean(enquiry.email) });
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: reqEmail,
  consent,
  phone: z.union([z.literal(''), phone]).optional(),
  subject: z.string().trim().max(150).optional(),
  message: z.string().trim().min(5).max(3000),
  turnstileToken: z.string().optional(),
});

export const createContact = asyncHandler(async (req, res) => {
  const { turnstileToken, consent: _c, ...data } = req.body;
  if (!data.phone) delete data.phone;
  // double click / refresh: return the original instead of sending the customer a second confirmation
  const dup = await ContactMessage.findOne({ email: data.email, message: data.message, createdAt: { $gt: new Date(Date.now() - 10 * 60 * 1000) } }).select('reference');
  if (dup) return res.status(200).json({ reference: dup.reference, duplicate: true, message: 'We already have this message.' });
  let m;
  for (let attempt = 0; attempt < 3 && !m; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      m = await ContactMessage.create({ ...data, reference: referenceNumber('MSG'), status: 'NEW', consentAt: new Date() });
    } catch (e) {
      if (e.code !== 11000 || attempt === 2) throw e;
    }
  }
  notifyNew('message', m);
  res.status(201).json({ reference: m.reference, message: 'Message sent. Thank you!', emailed: true });
});

export const sitemap = asyncHandler(async (_req, res) => {
  const settings = await SiteSettings.findOne({ key: 'main' }).lean();
  const base = siteBase(settings);
  const [products, services, projects, cats] = await Promise.all([
    Product.find(live).select('slug updatedAt').lean(),
    Service.find(live).select('slug updatedAt').lean(),
    Project.find(live).select('slug updatedAt').lean(),
    Category.find({ isActive: true, parent: { $ne: null } }).select('slug updatedAt').lean(),
  ]);
  const entries = [
    ...STATIC_PATHS.map((path) => ({ path })),
    ...cats.map((c) => ({ path: `/collections/${c.slug}`, lastmod: c.updatedAt })),
    ...products.map((p) => ({ path: `/products/${p.slug}`, lastmod: p.updatedAt })),
    ...services.map((s) => ({ path: `/services/${s.slug}`, lastmod: s.updatedAt })),
    ...projects.map((p) => ({ path: `/projects/${p.slug}`, lastmod: p.updatedAt })),
  ];
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(buildSitemap(base, entries));
});

export const robots = asyncHandler(async (_req, res) => {
  const settings = await SiteSettings.findOne({ key: 'main' }).lean();
  res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(buildRobots(siteBase(settings)));
});
