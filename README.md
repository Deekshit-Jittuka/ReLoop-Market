# ReLoop Market

A B2B marketplace where suppliers list surplus reusable materials and buyers request them, with transparent reservation, handover confirmation and independent verification. Built for the TechForChange 2026 Hackathon.

There is **no payment or checkout**. Parties agree terms and arrange handover themselves; the platform keeps quantities and confirmations trustworthy.

## Problem
Useful surplus (wood offcuts, packaging, metal stock, furniture, equipment) is often discarded because suppliers and reuse partners have no reliable way to find each other, agree on quantities and prove that an exchange happened.

## Features
- Public site: home, browse/search/filter/paginate materials, material details, how it works, about.
- Roles: **Supplier**, **Buyer**, **Network Verifier** (verifier accounts cannot self-register; one is seeded).
- Supplier: listings with multi-image upload, draft/publish, edit, delete, mark unavailable; accept / reject / counter-offer requests; schedule collection; confirm handover.
- Buyer: browse, request a quantity, accept or decline counter-offers, cancel, confirm handover, report problems.
- Verifier: review flagged listings, resolve disputes (set final quantity), verify exchanges, audit trail.
- Safe reservation: accepted quantity is reserved under a database row lock (100 listed, 40 accepted -> 60 left; concurrent accepts cannot over-reserve).
- Status machines for requests and exchanges validated in one place (illegal transition -> HTTP 409).
- Circularity report (Recharts) that keeps **listed, requested, exchanged, verified** quantities separate. No carbon-savings claims.
- Notifications, activity log, JWT auth, role-based access control, global error handling, Swagger UI.

## Tech stack
React 18 + Vite, React Router, Axios, Bootstrap 5, Recharts · Java 17, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA/Hibernate, Bean Validation · MySQL 8 (H2 for tests).

## Project layout
```
reloop-backend/    Spring Boot API (controller -> service -> repository, DTO records)
reloop-frontend/   React app
database/          create_database.sql
```

## Run it locally
Prerequisites: JDK 17+, Maven 3.9+, Node 18+, MySQL 8.

1. **Database** (optional; the app also creates it automatically):
   `mysql -u root -p < database/create_database.sql`
2. **Backend**
   ```
   cd reloop-backend
   export DB_USERNAME=root DB_PASSWORD=your_mysql_password
   export JWT_SECRET=$(openssl rand -base64 48)
   mvn spring-boot:run
   ```
   Alternatively copy `local.properties.example` to `local.properties` (git-ignored) and fill it in.
   API on http://localhost:8080 · Swagger UI at http://localhost:8080/swagger-ui.html
3. **Frontend**
   ```
   cd reloop-frontend
   npm install
   npm run dev
   ```
   App on http://localhost:5173 (the dev server proxies `/api` and `/uploads` to port 8080).

### Configuration (environment variables)
| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | local `reloop_market` | JDBC URL |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / empty | MySQL login |
| `JWT_SECRET` | random per start (with warning) | Set a fixed 32+ byte secret for real use |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Frontend origins |
| `UPLOAD_DIR` | `uploads` | Image storage |
| `SEED_DEMO_DATA` | `true` | Seed demo users, listings and exchanges |
| `DEMO_PASSWORD`, `VERIFIER_EMAIL`, `VERIFIER_PASSWORD` | see below | Seed credentials |

Never commit secrets. `.env`, `local.properties` and `uploads/` are in `.gitignore`. Passwords are stored as BCrypt hashes.

## Demo accounts (created only by the seeder; change before any real deployment)
| Role | Email | Password |
|---|---|---|
| Legacy supplier demo | supplier1@reloop.demo, supplier2@reloop.demo | Demo@1234 |
| Legacy buyer demo | buyer1@reloop.demo, buyer2@reloop.demo | Demo@1234 |
| Verifier | verifier@reloop.demo | Verifier@1234 |

Set `SEED_DEMO_DATA=false` to skip demo data (categories and the verifier are always seeded).

## Demo flow
Organization lists material -> another organization requests 40 of 100 kg -> listing organization accepts (60 kg remains) -> supplier schedules collection -> both confirm handover -> verifier verifies -> reports update.

## Tests
`cd reloop-backend && mvn test` runs an end-to-end MockMvc workflow test (auth, RBAC, listings, reservation, handover, verification, counter-offer, cancel/release, dispute, report numbers) and a concurrency test (two parallel accepts of 60 on a 100 listing: exactly one succeeds).

## Main API groups
`/api/auth/*`, `/api/profile`, `/api/public/*`, `/api/categories`, `/api/listings/*`, `/api/requests/*`, `/api/exchanges/*`, `/api/verifier/*`, `/api/dashboard/summary`, `/api/reports/circularity`, `/api/notifications/*`. Full, always-current docs: Swagger UI.

## Troubleshooting
- *Cannot connect to MySQL*: check `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` and that MySQL is running.
- *Everyone is logged out after backend restart*: set a fixed `JWT_SECRET`.
- *Images do not show*: the backend must be running; uploads are served from `/uploads/**`.
- *CORS error*: add your frontend origin to `CORS_ALLOWED_ORIGINS`.
- *Port 8080/5173 in use*: set `server.port` or `npm run dev -- --port 5174`.

## Sustainability
Supports UN SDG 12 (Responsible Consumption and Production) and SDG 9 (Industry, Innovation and Infrastructure). The platform reports only counted quantities; it does not estimate carbon or other environmental savings.

## Privacy and organization safeguards

- Organization identity is currently inferred from the normalized organization name on each account profile because this project does not yet have a separate organization entity or verified organization registry. For production onboarding, introduce a canonical organization record and verified membership/invitation flow to prevent spelling variants or impersonation.
- Phone numbers are intentionally omitted from request and exchange party response DTOs. Do not add phone fields to public listing, request, or exchange DTOs without an explicit privacy review.

## Known limitations
- Forgot-password is an information dialog only (no email service).
- Schema is managed by Hibernate `ddl-auto=update`, not migration scripts.
- One counter-offer round per request.

## Organization accounts

New public registrations create an `ORGANIZATION` account. Every organization can publish and manage its own material listings, browse and request materials from other organizations, respond to incoming requests, and manage exchanges. Marketplace search excludes the signed-in organization's own listings, and the backend rejects requests against a listing owned by the requester. Existing legacy `SUPPLIER` and `BUYER` accounts remain supported for compatibility.
