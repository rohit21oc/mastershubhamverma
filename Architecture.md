# Architecture

## Overview
`frontend/` (React + Vite + TS + Tailwind) and `backend/` (Express + Mongoose) deploy independently and talk over REST (`/api`).

## Backend
`config/` env + db + storage, `models/` Mongoose schemas, `controllers/` + `routes/` per resource, `middleware/` auth, validation, errors, `utils/` helpers, `scripts/` seed.

Collections: admins, products, categories, services, projects, gallery_items, enquiries, contact_messages, faqs, site_settings, homepage_sections, media_assets, activity_logs.

## Auth
Access JWT (15m, Bearer header, held in memory/localStorage by frontend) + refresh JWT (7d, httpOnly cookie, rotated, hash stored in DB). Password reset via hashed expiring token. Login lockout after repeated failures. No public registration; SUPER_ADMIN created by `npm run seed`.

## CMS
Single `site_settings` document (brand, contact, header/footer, SEO, about) and `homepage_sections` (hero slides, section toggles/titles, featured picks). Public `/api/settings/public` and `/api/homepage` expose only public fields.

## Media
Admin requests upload → backend validates type/size → stores in Cloudflare R2 (S3 API, `@aws-sdk/client-s3`) when R2 env is set, else local `uploads/` for development. Only URLs are stored in MongoDB. `media_assets` tracks files and usage.

## Data flow
Browser → Cloudflare CDN → Pages (static) / API → Mongo Atlas / R2.

## Security
Helmet, CORS allowlist, rate limits, mongo-sanitize, zod validation, audit log of admin writes, secrets only in env.

## Deployment
Pages (build `npm run build`, dir `dist`), backend on Node host with env vars, R2 bucket with public domain.

## Deployment (Render)
`render.yaml`: `msv-api` (Node web service, `/api/health` returns 503 when MongoDB is down, SIGTERM graceful shutdown) + `msv-web` (static Vite build, SPA rewrite). Uploads go to Cloudflare R2 only in production (local disk disabled: 503). Auth cookie `SameSite` is configurable via `COOKIE_SAMESITE` (`none` cross-site default in production, `lax` for custom domains on one parent). Error handling: Zod/Multer/Cast errors -> 400, duplicate key -> 409, unknown -> 500 without stack/secrets.
