# Memory

## Status
Initial full build on branch `feature/full-website-cms`: backend (Express/Mongoose), frontend (React/Vite/Tailwind), admin CMS.

## Decisions
- Single-document `site_settings` and `homepage_sections` for CMS.
- Refresh token in httpOnly cookie, rotated; access token Bearer.
- Media: R2 when configured, local `uploads/` fallback for dev. Server-side upload (multer) validated by type/size.
- Turnstile verified only when `TURNSTILE_SECRET_KEY` set; email only when SMTP/provider env set.

## Models
Admin, Category, Product, Service, Project, GalleryItem, Enquiry, ContactMessage, Faq, SiteSettings, HomepageSection, MediaAsset, ActivityLog.

## Endpoints
See `backend/src/routes/`. Public: products, categories, services, projects, gallery, faqs, settings/public, homepage, enquiries, contact. Admin under `/api/admin/*`.

## Env
See `backend/.env.example`, `frontend/.env.example`.

## Stack note
Built in plain JavaScript (ESM) for both apps, not TypeScript.

## Known gaps
- R2, email, Turnstile untested without real credentials.
- Backend tests are written (backend/test) but could not be run where this was built (MongoDB binary download blocked). Only no-database checks (401/400/404, NoSQL-operator rejection) and the frontend production build were verified.
- No Lighthouse or browser/responsive run yet.
- No real client images/content: add via admin.

## Next
Add client content, configure R2/Cloudflare, deploy, add tests.
