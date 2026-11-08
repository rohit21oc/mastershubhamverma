# PRD — MasterShubhamVerma

## Overview
Premium brand website + Admin CMS for **MasterShubhamVerma** ("Art. Craft. Living."). Showcase and lead-generation only: no cart, checkout or payments. Customers send *Request to Purchase* / service enquiries; the owner follows up manually.

## Business segments
1. Shattered Glass Art — products
2. Interiors & Decor — services
3. Handlooms & Handicrafts — products

## Public pages
Home, About, Shattered Glass Art, Handlooms & Handicrafts, Interiors & Decor, Product Details (`/products/:slug`), Service Details (`/services/:slug`), Projects, Gallery, Contact, FAQ, Privacy Policy.

## Admin (`/admin/login`, `/admin/dashboard`)
Dashboard (real counts), Homepage/hero slides, About, Products, Categories, Services, Projects, Gallery, Media Library, Enquiries (status, notes, CSV export, WhatsApp/call), Contact Messages, FAQ, Contact Info, Header & Footer, SEO, Account Settings.

## User journeys
- Visitor: browse → product detail → Request to Purchase → reference number + WhatsApp option.
- Visitor: interiors → service enquiry form.
- Owner: login → edit content/products/gallery → public site updates immediately.

## Functional requirements
All dynamic content from MongoDB. Enquiries get unique reference numbers, status NEW. Price shows "Price on Request" when hidden/absent.

## Non-functional
Responsive 360px–1920px, SEO meta, lazy loading, code splitting, accessibility.

## Security
bcrypt, JWT access + rotating refresh (httpOnly cookie), server-side authz, validation, rate limiting, Helmet, CORS allowlist, Mongo sanitization, audit logs, Turnstile (optional via env).

## Hosting
Frontend: Cloudflare Pages. Backend: Render/Railway/VPS. DB: MongoDB Atlas. Media: Cloudflare R2 (local disk fallback in dev).

## Non-functional (added in audit)
Hosting target: Render (API + static site), MongoDB Atlas, Cloudflare R2 (required for production uploads). Public APIs never expose enquiries, admin data, or hidden prices.
