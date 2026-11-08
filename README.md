# MasterShubhamVerma — Website + Admin CMS

Premium brand website for **Shattered Glass Art**, **Interiors & Decor** and **Handlooms & Handicrafts**, with an admin dashboard so the owner can manage everything without a developer. Product/service pages generate purchase and service **enquiries** (no cart or payments).

- `frontend/` React + Vite + Tailwind (JavaScript/JSX), Motion, React Hook Form + Zod
- `backend/` Node.js + Express 5 + MongoDB (Mongoose), JWT auth, Cloudflare R2 uploads
- Docs: `PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`

> Note: the build uses plain JavaScript (ESM), not TypeScript.

## Run locally

```bash
# 1. backend
cd backend
cp .env.example .env        # set MONGODB_URI and the two JWT secrets
npm install
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='choose-a-strong-one' ADMIN_NAME='Owner' npm run seed
npm run dev                 # http://localhost:5000

# 2. frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Admin panel: `http://localhost:5173/admin/login`. There is no public sign-up; the first admin is created by `npm run seed`.

All content (products, photos, contact details, homepage, FAQ, SEO) is added through the admin panel. The seed only creates the admin, the two product categories, a default hero slide and the menu.

## Uploads
Without R2 variables, files are saved to `backend/uploads` (development only). Set the `R2_*` variables to store media in Cloudflare R2; only URLs are saved in MongoDB.

## Tests
`cd backend && npm test` runs API tests against `mongodb-memory-server` (needs to download a MongoDB binary on first run).

## Deploy
- **Frontend** — Cloudflare Pages: build `npm run build`, output `dist`, env `VITE_API_URL` (your API URL), `VITE_SITE_URL`, `VITE_TURNSTILE_SITE_KEY`.
- **Backend** — Render / Railway / VPS: `npm start`, set every variable from `backend/.env.example`. `FRONTEND_URL` must be the exact frontend origin (CORS + cookies). Use HTTPS; cookies are `Secure; SameSite=None` in production.
- **Database** — MongoDB Atlas. **Media** — R2 bucket with a public domain in `R2_PUBLIC_URL`.
- **Cloudflare** — DNS + SSL/TLS Full (strict) + CDN in front of both; add a Turnstile site and set both keys to enable spam checks; optional SMTP variables enable email notifications.
- Sitemap is served by the API at `/sitemap.xml`; point your domain's `/sitemap.xml` to it or submit that URL in Search Console.
