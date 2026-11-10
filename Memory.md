# Memory

## Status
Initial full build on branch `feature/full-website-cms` (PR #1): backend (Express/Mongoose), frontend (React/Vite/Tailwind), admin CMS.

Pre-merge audit (local, **not pushed, awaiting owner approval**):
- Verified by running: `npm run test:nodb` 20/20 pass; frontend `npm run build` passes.
- Written but NOT executed (no MongoDB available in the build sandbox): `backend/test/db/*` (models, CRUD, enquiries, auth, CMS/uploads, production mode). MongoDB integration is therefore UNVERIFIED.
- R2: UNTESTED (no credentials). Not production-ready until a real upload round-trip passes.
- Turnstile real token flow, SMTP, browser/Lighthouse/E2E: not run.
- Bugs fixed in audit: Zod/Multer errors returned 500; CORS rejection threw 500; no duplicate-enquiry guard; reference collision unhandled; productId accepted any 24-char string; production could write uploads to ephemeral disk; weak/missing prod secrets not validated; health check ignored DB; no graceful shutdown; gallery reorder route missing.
- Render: `render.yaml` added.

## Update (post-deploy fixes, branch fix/render-routing-login-ui)
- CORS origin match ignores trailing slash/case in FRONTEND_URL.
- API client shows clear errors when the API is unreachable or VITE_API_URL is missing; ErrorBoundary stops white screens.
- Login redesigned (responsive, show/hide password); default SVG artwork in frontend/public/img; Categories have a cover image.
- Not verified against the live Render site.

## Update (landing redesign + admin fixes)
- Admin About/Contact/SEO crashed on first render (children read `d.doc.x` before data loaded); now null-safe, errors shown before spinner. Smoke-tested all 16 admin + 7 public routes with a mocked API: no crashes.
- Landing redesigned in an editorial style: info bar, bigger hero, 3 image-led segment cards, owner profile ("meet the maker"), process timeline, services list, visit-us map, richer footer (CTA band, collections, studio, find-us + map).
- Owner profile (settings.owner) editable in Admin > About us & owner; Google Maps field accepts a pasted <iframe> snippet. Starter text/images are placeholders (public/img/*.svg, OWNER_DEFAULT, process steps in components/Sections.jsx) to be edited by the owner.
- Fixed DB test typo (mapEmbedUrl -> mapsEmbedUrl). DB tests still unrun.

## Update (nav fit + admin flicker)
- Header: nav shows from 1280px, "Enquire now" only from 1536px (no overlap/wrapping); hamburger below 1280px. Measured at 1920/1536/1366/1280/1100.
- Admin/public menu clicks no longer blank the page: the route ErrorBoundary used `key={pathname}` which remounted the whole layout; it now resets via `resetKey`, and each layout wraps only its content in Suspense. Admin chunks are preloaded after the layout mounts. Sidebar stayed visible in 6 test navigations (mocked API).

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
- `requireRole` exists but no route restricts by role: every active admin has full rights.
- Rate limiting uses `trust proxy = 1`; behind Cloudflare + Render verify the client IP is correct.
- Media removed from a product stays in the media library until deleted there.
- Privacy page is a template, needs legal review.
- R2, email, Turnstile untested without real credentials.
- Backend tests are written (backend/test) but could not be run where this was built (MongoDB binary download blocked). Only no-database checks (401/400/404, NoSQL-operator rejection) and the frontend production build were verified.
- No Lighthouse or browser/responsive run yet.
- No real client images/content: add via admin.

## Next
Run `npm run test:db` against an Atlas TEST cluster, fix any failures, real R2 upload test, add content, deploy on Render.

## Studio theme integration (Nov 2026, branch fix/nav-admin-flicker, local commit only)
- Existing product/service architecture extended (no new parallel systems): Category `parent` (sub-collections), Product `artisan/origin/technique`, Service/Project `approach`, new `Artisan` + `Testimonial` models with admin CRUD and public GET endpoints.
- Routes: `/collections/:slug`, `/our-story` (`/about` redirects). Segment pages unchanged.
- Frontend: scoped `.site` theme (ivory/chocolate/terracotta/gold), fonts TikTok Sans / Brygada 1918 / Playwrite US Trad via Google Fonts (unverified in sandbox), CSS-only scroll-driven animations with prefers-reduced-motion fallback. New `components/Editorial.jsx`.
- Re-run `npm run seed` in backend to add new sub-collections and interior service titles (idempotent, `$setOnInsert`).
- Placeholders in code: OWNER_DEFAULT, process steps, section script phrases, default SVG art. Testimonials/artisans sections stay hidden until real data is added.
- Unverified: DB integration tests (need TEST_MONGODB_URI), R2 upload, Turnstile/SMTP, live Render, font rendering.

## Homepage animation system (CSS-only)
- Classes in `styles/index.css`: `title-reveal`, `reveal`, `reveal-side`, `reveal-right`, `stagger` (uses `--i`), `zoom-in`, `line-grow`, `pop`, `hero-exit`, `parallax`, `img-reveal`; hero plays `load-up`/`load-clip` once on load.
- All gated by `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`; unsupported browsers or reduced-motion users see the final static state.

## Brevo email, policies, keep-signed-in, SEO (branch feat/brevo-policies-seo)
- Email: Brevo transactional API (`BREVO_API_KEY`, `EMAIL_FROM` = sender verified in Brevo, `EMAIL_FROM_NAME`, `NOTIFY_EMAIL` = owner alert address). SMTP stays as fallback. Every enquiry/message sends an instant auto-reply to the customer (toggle + signature in Admin → Contact info) and an alert to the owner. Result (SENT/FAILED/SKIPPED) is stored per record. Limit: 3 auto-replies/hour per email.
- Admin: Enquiries and Messages show email log, "Reply by email", "Resend confirmation"; Messages have reference, status, notes; new Customers page (grouped by email/phone).
- Email + privacy consent are now required on all public forms.
- Policies: Admin → Privacy & Cookie Policy (blank = built-in default; review with a legal adviser). Cookie notice gates Google Maps until allowed.
- Login: "Keep me signed in" = 180-day cookie renewed on each refresh; otherwise 12 h. Multi-device sessions (`Admin.sessions`, max 10, 60 s grace for two tabs).
- SEO: set the domain in Admin → SEO & Website Address. It drives sitemap.xml, robots.txt, canonical, JSON-LD and email links. Search Console: set `VITE_GOOGLE_SITE_VERIFICATION` (HTML tag token) on the static site and redeploy. For a custom domain also set `FRONTEND_URL` and `COOKIE_SAMESITE=lax`.
- render.yaml rewrites `/sitemap.xml` and `/robots.txt` to `https://msv-api.onrender.com` (host is an assumption; fix to the real API host).
- Unverified: real Brevo send, DB integration tests, Render rewrites, iOS cookie persistence, Search Console acceptance.

## Personal-brand homepage (branch feat/personal-brand-home)
- Purpose: the site is first a personal brand (Master Shubham Verma); products/services come second.
- Homepage order: brand name + photo (left) + text (right) -> "Our Services" (3 boxes: Shattered Glass Art, Interiors & Decor, Handlooms & Handicrafts) -> The journey -> Records & recognition -> Signature works -> In the news -> existing collections, gallery, testimonials, FAQ, contact.
- Hero text comes from Admin > About us & owner (name, role, quote, bio, photo). Starter photo: /brand/portrait.webp. The old hero slides are no longer used on the homepage.
- Admin > Achievements & Press edits four lists stored in `settings.highlights` (achievements, works, press, journey). Empty list = starter content in `components/Brand.jsx` (taken from the owner's certificates, clippings and bio).
- Records shown are exactly what the certificates say: India Book of Records (Largest portrait of Lord Ganesha on car windshield glass, 29x40 in, 4 Feb 2022) and Asia Book of Records Grandmaster Certification (Ganesha on Glass Art, 12 Aug 2025). Do not write "world record" unless a certificate says so.
- Palette: maroon (#450B15) + gold (#D6B068 / #B8923A) on cream, from the brand plate. Logo = round plate (public/logo.webp). Images in frontend/public/brand/.
- Birth date shown as 21 March 1995 (India Book of Records certificate and the owner's bio). The Asia Book of Records certificate says 1994; ask the owner if it should be corrected on that certificate.
- Extra starter photos: Moments photo wall (`settings.highlights.moments`), Interiors box uses the "Shubham Interiors & Decor" brand card (contains phone, email and address; replace in Admin if needed).

## Blog + Hindi articles (Nov 2026)
- /blog page lists Hindi articles from `settings.highlights.articles` (starter content in frontend/src/components/articles.js, from the owner's newspaper clippings and the Bihar current-affairs exam page; images brand/news-*.webp). Admin > Achievements & Press > "Blog articles (Hindi)"; paragraphs separated by blank line; first 3 show on home (`Articles`).
- Home order: hero, records, works, moments, press, articles, Our Services (3 boxes), journey, then old collections. Blog nav entry is auto-added if a saved menu lacks it.
- Our Services = one nav dropdown + /our-services; hero supports multiple slides (Admin > Homepage); ABR achievement links to official listing (site date 24 Aug 2026 vs certificate photo 12 Aug 2025: owner to confirm).
- Our Story page: built-in Hindi story (frontend/src/components/story.js) shows while Admin about.description/story are empty. "A/अ" button (components/Translate.jsx) loads the Google Translate website widget only on click; on /blog and /our-story. Untested against real Google (sandbox blocks it).
- Fact check: Simon Berger is Swiss (newspaper clipping says Sweden). Owner-supplied claims not verified online: Doordarshan/news-channel interviews, "बिहार का बेटा", Vasudhaiva Kutumbakam project.
- Our Story rich editor: Admin > About us & owner has a visual editor (components/RichText.jsx: bold/italic/underline, H2/H3, colour, lists, align, link) saving `about.storyHtml`; the starter Hindi story is preloaded. Public /our-story renders it via DOMPurify (tags/styles whitelisted). Order: storyHtml > about.description/story > built-in starter.
- Website no longer emails customers (only owner alert); admin reply = mailto link.
