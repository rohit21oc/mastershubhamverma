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
- `npm run test:nodb` — 20 tests that need no database (auth guards, validation, CORS, headers, rate limits, production env checks). Verified passing.
- `npm run test:db` — DB integration tests (models/indexes, CRUD, enquiries, auth/refresh/reset, uploads, production mode). They use `mongodb-memory-server` **or** a dedicated test cluster: set `TEST_MONGODB_URI` to an Atlas *test* user/cluster (the suite creates `msv_test_*` databases and drops them; it refuses names without "test"). **Never point it at production.**
- `npm test` runs both. Status of these DB tests: written, **not yet executed** (see Memory.md).
- R2 is tested only if real test credentials exist; otherwise it is reported as untested.

## Deploy on Render (recommended path)
1. Push the repo, then in Render choose **New → Blueprint** and select it. `render.yaml` creates `msv-api` (web service, health check `/api/health`) and `msv-web` (static site).
2. Fill the secret variables Render asks for: `MONGODB_URI` (Atlas), `FRONTEND_URL` (the exact `msv-web` URL / your domain), `PUBLIC_API_URL`, the two `JWT_*` secrets (>= 32 chars; Render can generate them), and the `R2_*` set. On `msv-web` set `VITE_API_URL` to the API URL.
3. **R2 is required in production.** Render's disk is wiped on every deploy, so without `R2_*` the API disables uploads (503) instead of losing files.
4. Create the first admin once from the Render Shell: `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed`.
5. Cookies: with the site and API on two different `*.onrender.com` hosts the login cookie is cross-site (`SameSite=None`), which Safari/Brave may block. Use **custom domains on one parent** (`www.example.com` + `api.example.com`) and set `COOKIE_SAMESITE=lax`.
6. Free plan sleeps after inactivity (first request is slow); use a paid plan for a business site. In Atlas allow Render's outbound IPs (or `0.0.0.0/0` with a strong DB password).

## Deploy (other hosts)
- **Frontend** — Cloudflare Pages: build `npm run build`, output `dist`, env `VITE_API_URL` (your API URL), `VITE_SITE_URL`, `VITE_TURNSTILE_SITE_KEY`.
- **Backend** — Render / Railway / VPS: `npm start`, set every variable from `backend/.env.example`. `FRONTEND_URL` must be the exact frontend origin (CORS + cookies). Use HTTPS; cookies are `Secure; SameSite=None` in production.
- **Database** — MongoDB Atlas. **Media** — R2 bucket with a public domain in `R2_PUBLIC_URL`.
- **Cloudflare** — DNS + SSL/TLS Full (strict) + CDN in front of both; add a Turnstile site and set both keys to enable spam checks; optional SMTP variables enable email notifications.
- Sitemap is served by the API at `/sitemap.xml`; point your domain's `/sitemap.xml` to it or submit that URL in Search Console.
