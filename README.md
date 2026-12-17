# Amplivo — Digital Marketing Agency Platform

**Project 02 of the 10-website full-stack portfolio.** A complete digital marketing
agency website with a real database, customer accounts, quotation tracking and a
full admin panel — built entirely on free tiers (no paid services, no card).

> **Live site:** https://amplivo-agency.pages.dev
> **Live API:** https://amplivo-api.aq043518.workers.dev/api/health

## Demo accounts

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| Admin | `admin@amplivo.demo` | `Admin@123` | `/admin` |
| Customer | `demo@amplivo.demo` | `Demo@1234` | `/dashboard` |

The login page has one-click buttons that fill these in. Demo content (services,
case studies, testimonials, inquiries) is seeded demo data for portfolio purposes.

## What is built

**Public website**
- Homepage: gradient hero with floating result cards, services marquee, live stats
  from the API, featured services, "why us", case studies, pricing preview,
  testimonials, CTA band
- About page: story, 5-step process, values, testimonials
- Services: search, category filter chips, sort (price/title/newest), pagination;
  service detail pages with features, deliverables, starting price, related services
- Pricing: 3 database-driven tiers (Launch / Growth / Scale), what's-included,
  FAQ accordion; each plan deep-links into the quotation form pre-selected
- Portfolio / case studies: search, industry filter, sort, pagination; detail pages
  with challenge → solution → results and related case studies
- Contact + quotation forms (tabbed): stored as inquiries with `type`
  (`contact` / `quote`), service/plan/budget/company/website fields, reference
  number on success

**Customer accounts**
- Register / login (PBKDF2 password hashing, HMAC-SHA256 JWT, 7-day expiry)
- Dashboard: real stats (quotes, messages, open, accepted), own inquiries only
  with search + type/status filters + pagination, live status badges, admin notes,
  profile editing

**Admin panel** (`/admin`, responsive sidebar)
- Overview: real counts for users/services/plans/cases/testimonials/inquiries,
  average rating, inquiries-by-status bars, latest inquiries, activity log
- CRUD with search + pagination + delete confirmations for **services, pricing
  plans, case studies, testimonials** (modal forms, list fields, visibility and
  featured/popular toggles)
- Inquiries: search, filter by type/status, status workflow
  `new → in_review → quoted → accepted → closed`, customer-visible admin note,
  detail view, delete
- Users: search, role filter, promote/demote admin↔customer, activate/deactivate,
  delete (self-demotion/deactivation/deletion blocked server-side)

**Engineering**
- Server-side validation on every write, RBAC (`admin` / `user`), 401/403
  enforcement, per-IP auth rate limiting, security headers, CORS
- Toasts, loading skeletons, empty states, delete-confirmation modals
- Fully responsive (verified 1440px + 390px, no horizontal overflow), SEO meta +
  Open Graph, Unsplash images with graceful fallback
- Design: deep violet-black + violet→coral gradients, lime accents, Sora display
  type, marquee strip — deliberately unlike Project 01 (Keyhaven)

## Tech stack (100% free)

| Layer | Tech |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide icons + React Router |
| API | Cloudflare Workers + Hono (TypeScript) |
| Database | Cloudflare D1 (SQLite) — migrations + seed SQL |
| Auth | WebCrypto PBKDF2 (100k iterations) + HMAC-SHA256 JWT |
| Hosting | Cloudflare Pages (frontend) + Workers (API), free tier |

## Database tables

`users`, `services`, `pricing_plans`, `case_studies`, `testimonials`,
`inquiries` (type/status workflow, optional user/service/plan links),
`activity_log` — see `migrations/0001_init.sql`. Seed (`db/seed.sql`): 2 demo
accounts, 8 services, 3 pricing tiers, 6 case studies, 6 testimonials,
4 sample inquiries.

## API summary

```
GET  /api/health | /api/meta
POST /api/auth/register | /api/auth/login | /api/auth/logout
GET|PATCH /api/auth/me
GET  /api/services?search&category&sort&page&limit   GET /api/services/:slug
GET  /api/pricing?search&sort                        GET /api/portfolio?search&industry&sort&page
GET  /api/portfolio/:slug                            GET /api/testimonials?search&min_rating
POST /api/inquiries            (contact + quote, optional auth)
GET  /api/me/inquiries         GET /api/me/stats     (auth, own data only)
GET  /api/admin/stats                                (admin)
GET|POST /api/admin/services | /pricing | /portfolio | /testimonials
PUT|DELETE /api/admin/{services|pricing|portfolio|testimonials}/:id
GET  /api/admin/inquiries      PATCH|DELETE /api/admin/inquiries/:id
GET  /api/admin/users          PATCH|DELETE /api/admin/users/:id
```

## Run locally (no Cloudflare account needed)

```bash
cd frontend && npm install
cd ../worker && npm install
cp .dev.vars.example .dev.vars          # local JWT secret
npx wrangler d1 migrations apply amplivo-db --local
npx wrangler d1 execute amplivo-db --local --file=../db/seed.sql
npx wrangler dev --local --port 8787    # API
cd ../frontend && npm run dev           # web on :5173 (proxies /api)
```

## Verify

```bash
npm run typecheck        # frontend + worker TypeScript
cd frontend && npm run build
node scripts/api-test.mjs http://127.0.0.1:8787   # 65 automated API tests
node scripts/screenshots.mjs http://127.0.0.1:5173 # 1440/390 screenshots + overflow checks
```

Latest results (2026-12-16): typecheck clean, production build succeeds,
**65/65 API tests pass** (auth, 401/403, catalog search/filter/sort/pagination,
quote+contact creation, ownership isolation, admin CRUD ×4 entities, inquiry
status workflow, user management, deletes), 10/10 screenshot overflow checks
pass. Evidence in `evidence/` (`api-test-results.txt`, `screenshot-checks.txt`,
PNGs). Live deployment verified: frontend HTTP 200 (incl. SPA deep links),
`/api/health` ok, demo admin + customer login on the live API, live counts
8 services / 3 plans / 6 case studies / 6 testimonials.

## Deployment (free Cloudflare)

- D1 database `amplivo-db` created; migration + seed applied via D1 query API
- Worker `amplivo-api` bundled with esbuild, deployed via API with D1 binding
  `DB` and `JWT_SECRET` as a Worker secret (never committed)
- Frontend built with `VITE_API_URL=https://amplivo-api.aq043518.workers.dev`,
  Pages project `amplivo-agency` created and direct-upload deployed with
  `_redirects` SPA fallback

## GitHub status

Repository creation was attempted via the GitHub connector
(`create_repository` → `amplivo-digital-marketing-agency`) and returned
**403 "Resource not accessible by integration"**; a search confirms no such
repository exists yet. This is the known GitHub App permission blocker — it
clears when the account owner selects **All repositories** in the Muse GitHub
App settings, after which this folder can be pushed as-is. The code is **not**
on GitHub yet; the source manifest below is the exact push list.

## Source manifest (files to push)

```
.gitignore  README.md  package.json
db/seed.sql
migrations/0001_init.sql
scripts/api-test.mjs  scripts/screenshots.mjs
frontend/index.html  frontend/package.json  frontend/package-lock.json
frontend/tsconfig.json  frontend/vite.config.ts  frontend/public/_redirects
frontend/src/main.tsx  frontend/src/App.tsx  frontend/src/index.css
frontend/src/lib/api.ts  frontend/src/context/AppContext.tsx
frontend/src/components/layout.tsx  frontend/src/components/ui.tsx  frontend/src/components/cards.tsx
frontend/src/pages/Home.tsx  frontend/src/pages/About.tsx  frontend/src/pages/Services.tsx
frontend/src/pages/Pricing.tsx  frontend/src/pages/Work.tsx  frontend/src/pages/Contact.tsx
frontend/src/pages/Auth.tsx  frontend/src/pages/Dashboard.tsx  frontend/src/pages/Admin.tsx
worker/package.json  worker/package-lock.json  worker/tsconfig.json
worker/wrangler.toml  worker/.dev.vars.example  worker/src/index.ts
evidence/ (screenshots + test results)
```
(Excluded: `node_modules/`, `dist/`, `.wrangler/`, `.dev.vars` — see `.gitignore`.)

## Limitations

- Demo seed content (clients, results, testimonials) is illustrative portfolio
  data, clearly labelled; replace via the admin panel for real use
- No email sending (free tier): quotation replies are tracked via status +
  admin note in the customer dashboard instead of email notifications
- Images are hot-linked Unsplash URLs with an on-error fallback image
- JWTs are stateless (logout is client-side token removal; 7-day expiry)
