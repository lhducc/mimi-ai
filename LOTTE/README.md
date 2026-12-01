# LOTTE Cinema — Research Sandbox

> **SANDBOX / NOT OFFICIAL.** A local study of cinema-booking workflows. It is not affiliated with or endorsed by LOTTE Cinema. Movie titles and cinema addresses come from public pages (see `docs/DATA_SOURCES.md`). Showtimes, prices, seats, promotions, payments and tickets are simulated. There is no real login, OTP or payment, and tickets are marked "DEMO TICKET — NOT VALID FOR CINEMA ADMISSION".

The stack is the same as NEMA, and NEMA's modules were reused and adapted. Frontend: React 19 + TypeScript + Vite + Tailwind 4 + TanStack Query + React Router + Leaflet. Backend: Java 21 + Spring Boot 3.4 + Spring Security + JPA + Flyway + PostgreSQL.

## Run (no Docker needed)
Ports: **frontend 5183, backend 8091** (LUMIO already uses 5181/8089). Embedded PostgreSQL listens on 54330 and stores its data in `backend/.lotte-pgdata`.

```powershell
cd LOTTE/backend; mvn -DskipTests package
$env:BACKEND_PORT=8091; $env:CORS_ORIGINS="http://localhost:5183"; java -jar target/lotte-sandbox-0.1.0.jar --spring.profiles.active=embedded
```
```powershell
cd LOTTE/frontend; npm install; npx vite --port 5183
```
The first start imports the data and generates about 15k simulated showtimes, which takes 1–3 minutes. Demo accounts: `admin@lotte.sandbox`, `staff@lotte.sandbox`, `customer@lotte.sandbox`, all with password `Demo@12345`. To use Docker Postgres instead, copy `.env.example` to `.env` and run `docker compose up -d`, then start the default profile.

## Data refresh
```powershell
python LOTTE/scripts/geocode_cinemas.py   # OSM coordinates via Photon (1 req/s); rejects ambiguous matches
python LOTTE/scripts/build_seed.py        # research-raw -> backend seed JSON
```
Then restart the backend, or call `POST /api/admin/import` as admin. The import is idempotent.

## Tests
```powershell
cd LOTTE/backend; mvn test                                   # 38 integration tests, real PostgreSQL
cd LOTTE/frontend; npm run check; npm run build
cd LOTTE/frontend; npx playwright test --project=desktop     # needs both servers running
cd LOTTE/frontend; npx playwright test --project=responsive  # 7 viewports -> docs/screenshots
```
