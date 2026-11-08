// Creates the initial SUPER_ADMIN, the two product categories, default settings and default homepage.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='strong-pass' ADMIN_NAME='Owner' npm run seed
// No product/service/contact data is invented here: the owner adds real content through the admin panel.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Admin, Category, SiteSettings, HomepageSection } from '../models/index.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) env vars.');
  process.exit(1);
}

await mongoose.connect(env.mongoUri);

if (!(await Admin.exists({ email: ADMIN_EMAIL.toLowerCase() }))) {
  await Admin.create({
    name: ADMIN_NAME || 'Owner',
    email: ADMIN_EMAIL,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
    role: 'SUPER_ADMIN',
  });
  console.log('SUPER_ADMIN created:', ADMIN_EMAIL);
} else {
  console.log('Admin already exists, skipped.');
}

for (const [i, c] of [
  { name: 'Shattered Glass Art', slug: 'shattered-glass-art' },
  { name: 'Handlooms & Handicrafts', slug: 'handlooms-handicrafts' },
].entries()) {
  await Category.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, order: i } }, { upsert: true });
}

await SiteSettings.updateOne(
  { key: 'main' },
  {
    $setOnInsert: {
      key: 'main',
      brandName: 'MasterShubhamVerma',
      tagline: 'Art. Craft. Living.',
      nav: [
        { label: 'Home', path: '/', visible: true },
        { label: 'About', path: '/about', visible: true },
        { label: 'Shattered Glass Art', path: '/shattered-glass-art', visible: true },
        { label: 'Handlooms & Handicrafts', path: '/handlooms-handicrafts', visible: true },
        { label: 'Interiors & Decor', path: '/interiors-decor', visible: true },
        { label: 'Gallery', path: '/gallery', visible: true },
        { label: 'Contact', path: '/contact', visible: true },
      ],
      footer: { description: 'Artistic creations, bespoke interiors and timeless handcrafted collections.', copyright: 'MasterShubhamVerma. All rights reserved.' },
    },
  },
  { upsert: true }
);

await HomepageSection.updateOne(
  { key: 'main' },
  {
    $setOnInsert: {
      key: 'main',
      slides: [
        {
          heading: 'Art That Transforms Spaces',
          description: 'Discover artistic creations, bespoke interiors and timeless handcrafted collections.',
          ctaText: 'Explore Collections',
          ctaLink: '/shattered-glass-art',
          cta2Text: 'Get in Touch',
          cta2Link: '/contact',
          isActive: true,
        },
      ],
    },
  },
  { upsert: true }
);

console.log('Seed complete.');
await mongoose.disconnect();
