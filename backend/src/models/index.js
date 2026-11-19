import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const opts = { timestamps: true };
const seo = { title: String, description: String, ogImage: String };

export const Admin = model(
  'Admin',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true, select: false },
      role: { type: String, enum: ['SUPER_ADMIN', 'ADMIN'], default: 'ADMIN' },
      // one entry per signed-in browser; rotated on every refresh (see utils/sessions.js)
      sessions: { type: [new Schema({ hash: String, prevHash: String, prevUntil: Date, expires: Date }, { _id: false })], select: false },
      resetTokenHash: { type: String, select: false },
      resetTokenExpires: { type: Date, select: false },
      failedLogins: { type: Number, default: 0, select: false },
      lockUntil: { type: Date, select: false },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'admins'
);

export const Category = model(
  'Category',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      description: String,
      image: String,
      parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true }, // null = top-level segment
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'categories'
);

const imageSub = new Schema({ url: { type: String, required: true }, alt: String, mediaId: String }, { _id: true });

export const Product = model(
  'Product',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true, index: true },
      category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
      shortDescription: { type: String, default: '' },
      description: { type: String, default: '' },
      images: [imageSub],
      material: String,
      dimensions: String,
      artisan: String, // maker / artisan name (handlooms & handicrafts)
      origin: String,
      technique: String,
      colours: [String],
      specifications: [{ label: String, value: String, _id: false }],
      variations: [{ name: String, options: [String], _id: false }],
      price: { type: Number, min: 0 },
      showPrice: { type: Boolean, default: false },
      availability: { type: String, enum: ['IN_STOCK', 'MADE_TO_ORDER', 'OUT_OF_STOCK'], default: 'IN_STOCK' },
      isFeatured: { type: Boolean, default: false },
      isActive: { type: Boolean, default: true },
      deletedAt: { type: Date, default: null },
      seo,
    },
    opts
  ),
  'products'
);

export const Service = model(
  'Service',
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      shortDescription: String,
      description: String,
      features: [String],
      approach: String, // design approach
      images: [imageSub],
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
      deletedAt: { type: Date, default: null },
      seo,
    },
    opts
  ),
  'services'
);

export const Project = model(
  'Project',
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      category: { type: String, default: 'Residential' },
      location: String,
      description: String,
      approach: String,
      images: [imageSub],
      isFeatured: { type: Boolean, default: false },
      isActive: { type: Boolean, default: true },
      deletedAt: { type: Date, default: null },
      seo,
    },
    opts
  ),
  'projects'
);

export const GALLERY_CATEGORIES = ['Shattered Glass Art', 'Interiors', 'Handlooms', 'Handicrafts', 'General'];

export const GalleryItem = model(
  'GalleryItem',
  new Schema(
    {
      type: { type: String, enum: ['image', 'video'], default: 'image' },
      url: { type: String, required: true },
      title: String,
      description: String,
      alt: String,
      category: { type: String, enum: GALLERY_CATEGORIES, default: 'General' },
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'gallery_items'
);

const emailLog = [{ kind: String, to: String, subject: String, status: { type: String, enum: ['SENT', 'FAILED', 'SKIPPED'] }, error: String, at: { type: Date, default: Date.now }, _id: false }];

export const ENQUIRY_STATUSES = ['NEW', 'CONTACTED', 'IN_DISCUSSION', 'CONVERTED', 'CLOSED'];

export const Enquiry = model(
  'Enquiry',
  new Schema(
    {
      reference: { type: String, unique: true, index: true },
      type: { type: String, enum: ['PRODUCT', 'SERVICE'], required: true, index: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: String,
      productId: { type: Schema.Types.ObjectId, ref: 'Product' },
      itemName: String,
      quantity: Number,
      message: String,
      serviceType: String,
      propertyLocation: String,
      propertyType: String,
      area: String,
      budget: String,
      status: { type: String, enum: ENQUIRY_STATUSES, default: 'NEW', index: true },
      notes: [{ text: String, by: String, at: { type: Date, default: Date.now }, _id: false }],
      emails: emailLog, // confirmation / owner alert / replies, with delivery result
      consentAt: Date,
      isRead: { type: Boolean, default: false }, // new enquiries are unread until an admin opens them (older records have no flag and are not counted)
    },
    opts
  ),
  'enquiries'
);

export const ContactMessage = model(
  'ContactMessage',
  new Schema(
    {
      name: { type: String, required: true },
      email: String,
      phone: String,
      subject: String,
      message: { type: String, required: true },
      isRead: { type: Boolean, default: false },
      isArchived: { type: Boolean, default: false },
      reference: { type: String, index: { unique: true, sparse: true } },
      status: { type: String, enum: ENQUIRY_STATUSES, default: 'NEW', index: true },
      notes: [{ text: String, by: String, at: { type: Date, default: Date.now }, _id: false }],
      emails: emailLog,
      consentAt: Date,
    },
    opts
  ),
  'contact_messages'
);

export const Faq = model(
  'Faq',
  new Schema(
    {
      question: { type: String, required: true },
      answer: { type: String, required: true },
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'faqs'
);

export const Artisan = model(
  'Artisan',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      craft: String,
      origin: String,
      bio: String,
      photo: String,
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'artisans'
);

export const Testimonial = model(
  'Testimonial',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      location: String,
      text: { type: String, required: true },
      order: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    opts
  ),
  'testimonials'
);

export const SiteSettings = model(
  'SiteSettings',
  new Schema(
    {
      key: { type: String, default: 'main', unique: true },
      brandName: { type: String, default: 'MasterShubhamVerma' },
      tagline: { type: String, default: 'Art. Craft. Living.' },
      logo: String,
      favicon: String,
      contact: {
        phones: [String],
        whatsapp: String,
        email: String,
        address: String,
        mapsUrl: String,
        mapsEmbedUrl: String,
        openingHours: String,
      },
      social: { instagram: String, facebook: String, youtube: String, pinterest: String },
      owner: { name: String, role: String, bio: String, quote: String, heroQuote: String, heroText: String, heroTagline: String, heroChips: String, heroPlate: String, photo: String, visible: { type: Boolean, default: true },
        recognition: { title: String, detail: String, date: String, linkText: String, link: String } },
      nav: [{ label: String, path: String, visible: { type: Boolean, default: true }, _id: false }],
      footer: { description: String, copyright: String },
      about: {
        intro: String,
        description: String,
        vision: String,
        mission: String,
        story: String,
        storyHtml: String,
        ourStoryHtml: String,
        aboutHtml: String,
        image: String,
        visible: { type: Boolean, default: true },
      },
      // Policies are plain text: blank line = new paragraph, a line starting with "## " = heading. Empty = built-in default text.
      policies: { privacy: String, cookies: String, updatedAt: Date },
      // Personal-brand homepage lists. Each item: { image, title, org, date, detail }. Empty list = built-in starter content.
      highlights: {
        achievements: [{ image: String, title: String, org: String, date: String, detail: String, link: String, _id: false }],
        works: [{ image: String, title: String, org: String, date: String, detail: String, _id: false }],
        press: [{ image: String, title: String, org: String, date: String, detail: String, _id: false }],
        moments: [{ image: String, title: String, org: String, date: String, detail: String, _id: false }],
        articles: [{ image: String, title: String, org: String, date: String, detail: String, _id: false }],
        journey: [{ image: String, title: String, org: String, date: String, detail: String, _id: false }],
        news: [{ image: String, title: String, org: String, date: String, detail: String, link: String, _id: false }],
        videos: [{ image: String, title: String, org: String, date: String, detail: String, link: String, _id: false }],
      },
      notifications: { autoReply: { type: Boolean, default: true }, signature: String },
      seo: {
        home: seo,
        pages: { type: Map, of: new Schema({ title: String, description: String }, { _id: false }) },
        canonicalBase: String,
      },
    },
    opts
  ),
  'site_settings'
);

export const HomepageSection = model(
  'HomepageSection',
  new Schema(
    {
      key: { type: String, default: 'main', unique: true },
      slides: [
        {
          image: String,
          heading: String,
          description: String,
          ctaText: String,
          ctaLink: String,
          cta2Text: String,
          cta2Link: String,
          isActive: { type: Boolean, default: true },
        },
      ],
      sections: {
        type: Map,
        of: new Schema({ visible: { type: Boolean, default: true }, title: String, description: String, script: String }, { _id: false }),
      },
      featuredProducts: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
      featuredProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
    },
    opts
  ),
  'homepage_sections'
);

export const MediaAsset = model(
  'MediaAsset',
  new Schema(
    {
      key: { type: String, required: true, unique: true },
      url: { type: String, required: true },
      filename: String,
      mimeType: String,
      size: Number,
      folder: { type: String, default: 'gallery' },
      alt: String,
    },
    opts
  ),
  'media_assets'
);

export const ActivityLog = model(
  'ActivityLog',
  new Schema(
    {
      admin: { type: Schema.Types.ObjectId, ref: 'Admin' },
      adminEmail: String,
      action: String,
      entity: String,
      entityId: String,
      summary: String,
    },
    opts
  ),
  'activity_logs'
);
