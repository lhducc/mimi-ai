# CGV Cinema (sandbox)

Full-stack cinema booking sandbox with its **own brand**. Its customer journey and business rules were studied
from public pages of a large Vietnamese cinema chain (see `docs/research/`), but no name, logo, colours, images or text of that
chain are used. It does not connect to any real cinema account, member system or payment gateway.

Built from the NEMA codebase (same repo, separate folder) and fully isolated from it:

| | NEMA | CGV |
|---|---|---|
| Folder | `NEMA/` | `CGV/` |
| Backend | 8088 | **8089** |
| Frontend | 5173 / 5180 | **5181** |
| Database | `cinema` | **`cgv`** |
| Session cookie | `NEMA_SESSION` | **`CGV_SESSION`** |
| Settings | `NEMA/.env` | **`application.yml`** |

Stack: React 19 + TypeScript + Vite + Tailwind 4 + TanStack Query + React Router + Leaflet · Java 21 + Spring Boot 3.4 +
Spring Security (session cookie) + JPA/JdbcTemplate + Flyway + PostgreSQL · springdoc OpenAPI · JUnit on real PostgreSQL · Playwright.

## Features

- Movie catalogue (53 reference titles + fictional special screenings), cinemas with map/GPS/nearest/directions (from NEMA).
- Booking: movie-first, cinema-first, seat map (standard / VIP / couple, held / booked / blocked), server-side seat holds with
  expiry, concurrency-safe (partial unique index), demo payment success / failure / cancel with idempotency key, QR e-tickets,
  staff ticket redemption.
- **New in CGV:** ticket types (adult / student-U22 / child / senior), vouchers (percent / fixed, min order, max discount,
  total and per-user limits, weekday-only, min tier, movie/cinema scope), membership tiers with points (earn on paid amount,
  spend 1 point = 1,000đ), automatic tier upgrade, refunds (until 60 min before showtime, reverses points / voucher / spend),
  in-app notifications, Membership and Promotions pages, admin voucher management, Swagger UI.

## Run locally

Requirements: JDK 21, Maven 3.9+, Node 20+, a local PostgreSQL.

1. Create the database once: `CREATE DATABASE cgv;`
2. Put local settings in `backend/src/main/resources/application.yml`:

```
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/cgv
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=<your password>
BACKEND_PORT=8089
FRONTEND_PORT=5181
API_TARGET=http://localhost:8089
CORS_ORIGINS=http://localhost:5181
HOLD_MINUTES=8
SEED_DEMO=true
app.rate-limit-per-minute=300
```

3. Start:

```powershell
cd CGV/backend; mvn spring-boot:run
```

```powershell
cd CGV/frontend; npm install; npm run dev
```

- App: http://localhost:5181 · API docs: http://localhost:8089/swagger-ui.html
- Flyway applies `V1`–`V10`; `DemoSeeder` adds accounts, a 3-days-back / 14-days-ahead schedule, ~1,700 bookings and 50 welcome points per demo customer.

Demo accounts (local only, password `Demo@12345`): `admin@cgv.local`, `staff@cgv.local`, `customer@cgv.local`,
`customer01…40@cgv.local`. Demo vouchers: `CGV20`, `WEDNESDAY`, `GOLD50K` (Gold+), `EXPIRED10` and `LIMIT1` (test cases).

## Tests

```powershell
cd CGV/backend; mvn test
```

```powershell
cd CGV/frontend; npx playwright install chromium; npm run e2e
```

The backend tests start embedded PostgreSQL binaries (not H2). The E2E suite needs the backend and the dev server running
and uses one worker, because tests share the seeded data.

Results 2026-11-25: backend **40/40**, Playwright **21 passed, 2 skipped** (viewport-specific), `tsc` and `vite build` OK.
Details: `docs/QA_REPORT.md`.

## Data honesty

- Movies marked `data_origin = REFERENCE`: title, genres, duration, release date from a public listing on 2026-11-25 (source
  stored per row). Age rating is `NA` (published only inside poster images there); unknown durations are `NULL`.
  No posters, synopses or ratings were copied; posters are generated artwork.
- Cinemas, halls, prices, showtimes, bookings, F&B, vouchers and tiers are **CGV sandbox data**, not a real chain's
  inventory or prices. Showtimes for reference titles are simulated.
