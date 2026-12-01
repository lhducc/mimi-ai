# CINESTAR Cinema Booking Sandbox

> **DEMO / SANDBOX.** This is a local educational reconstruction of a cinema ticketing experience. It is **not** an official
> cinema service and is not affiliated with any cinema chain. Every movie, showtime, payment and ticket is fictional demo data.
> No real payment, email or third-party login is used.

Full-stack app: React + TypeScript + Vite + Tailwind + TanStack Query + React Router on the frontend; Java 21 + Spring Boot 3.4 +
Spring Security + Spring Data JPA + Jakarta Validation + Flyway + PostgreSQL on the backend.

## What works

| Area | Status |
|---|---|
| Public cinema page (hero, 4 tabs, 2-column movie/showtime grid grouped by date) | ✅ data from API |
| Movie catalog: search, filter, details, showtimes per date | ✅ |
| Cinema list / cinema detail | ✅ |
| Register / login / logout / `me`, session cookie, protected routes, roles CUSTOMER/STAFF/ADMIN | ✅ |
| Interactive seat map (standard/VIP/couple, available/held/booked/selected, legend, keyboard, auto refresh) | ✅ |
| Concurrency-safe seat holds with server-side expiry (default 5 min) | ✅ PostgreSQL partial unique index |
| Concessions in the booking | ✅ |
| Demo payment simulator SUCCESS / FAILED / CANCELLED, idempotency key | ✅ |
| E-tickets with QR (random opaque code), My tickets, booking history | ✅ |
| Staff: verify / redeem tickets, booking lookup, today's showtimes | ✅ |
| Admin: dashboard (live DB metrics), movies, cinemas, halls + seat editor, showtimes, pricing, concessions, bookings | ✅ |
| Audit log, rate limiting on login/register/verify | ✅ |

Not implemented: password reset, promotions, real email, OpenAPI UI. See `docs/E2E_QA.md` → *Known gaps*.

## Quick start (no Docker needed)

Requirements: JDK 21, Maven 3.9+, Node 20+.

The `embedded` profile starts **real PostgreSQL binaries in-process** (zonky embedded-postgres), runs Flyway and seeds demo data.

```powershell
cd CINESTAR/backend
$env:BACKEND_PORT=8088; $env:CORS_ORIGINS="http://localhost:5180"
mvn spring-boot:run "-Dspring-boot.run.profiles=embedded"
```

```powershell
cd CINESTAR/frontend
npm install
$env:FRONTEND_PORT=5180; $env:API_TARGET="http://localhost:8088"
npm run dev
```

Open http://localhost:5180. (Defaults are 8080/5173; the commands above use 8088/5180 because those ports were taken on the dev machine.
Check with `netstat -ano | findstr LISTENING` before choosing.) Embedded data persists in `backend/.cinestar-pgdata` (git-ignored).

### With your local PostgreSQL (default profile)

Create the database once (`CREATE DATABASE cinema;`), then put the connection in `backend/src/main/resources/application.yml`:

```
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/cinema
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=<your password>
BACKEND_PORT=8088
CORS_ORIGINS=http://localhost:5180
```

`cd CINESTAR/backend; mvn spring-boot:run` — Flyway creates the schema and the seeder adds demo data.

### With Docker

```powershell
cd CINESTAR
# edit CINESTAR/.env (DB_* values are used by compose)
docker compose up -d postgres
cd backend; mvn spring-boot:run
```

The default profile reads `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` (defaults match `docker-compose.yml`, port 5433).

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@cinestar.local | Demo@12345 |
| Staff | staff@cinestar.local | Demo@12345 |
| Customer | customer@cinestar.local | Demo@12345 |

Created by `DemoSeeder` on startup when missing (`SEED_DEMO=false` disables). Passwords are BCrypt-hashed in the DB.

## Tests

```powershell
cd CINESTAR/backend;  mvn test                 # 10 integration tests on real PostgreSQL (embedded)
cd CINESTAR/frontend; npm run check            # TypeScript
cd CINESTAR/frontend; npx playwright install chromium; npm run e2e   # needs backend + dev server running (base URL E2E_BASE_URL, default :5180)
```

## Layout

```
CINESTAR/
  backend/   Spring Boot API (package-by-feature: auth, user, movie, cinema, showtime, concession, booking, ticket, admin, seed, security, common)
  frontend/  React app (pages/, components/, api/, auth/) + e2e/ Playwright specs
  docs/      architecture, schema, API, state machine, concurrency, design system, security, QA, visual comparison
  qa/screenshots/  reference vs local captures
  docker-compose.yml, .env (local settings, git-ignored)
```

## Skills, references and licences

- Reverse-engineering skills listed in the brief (Remaster, web-clone-skills, ui-ux-pro-max, playwright-mcp) were **not installed**:
  installing them means downloading and running third-party code, which was not approved in this session. Equivalent work was
  done with Playwright (already a project dependency) and the built-in browser: screenshots and DOM measurements are in
  `docs/REFERENCE_UI_ANALYSIS.md` / `docs/VISUAL_COMPARISON.md`.
- The reference repositories (CinemaHub, AntonBas/Cinema, CineBook) were **not cloned or copied**. All code here is written from
  scratch; the design follows well-known patterns (DB unique constraint for seat claims, idempotency keys, hold expiry).
- Fonts: Anton and Josefin Sans (SIL Open Font License, Google Fonts). Posters, the venue illustration and the logo are original
  CSS/SVG artwork. No images, logos or text from the reference site are included in the app.
- Screenshots in `qa/screenshots/reference-*.png` are captures of a public page for local visual comparison only; do not
  redistribute them.
