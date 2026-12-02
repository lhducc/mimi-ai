# QA results (2026-11-25)

## Backend: `mvn test` on embedded real PostgreSQL — 10/10 passed
- register / login / me / logout; invalid login; validation field errors
- role checks: 401 anonymous, 403 customer and staff on admin, 200 admin
- admin movie CRUD + archive on delete; hall overlap (110 min start → 409, 115 min → OK); past showtime → 400
- second customer blocked from a held seat; seat map shows HELD, not `mine`
- **8 threads race for one seat → exactly one hold**, seven `SEAT_UNAVAILABLE`
- expired hold released lazily and by the sweep; paying an expired hold → 409
- payment FAILED keeps the hold; missing Idempotency-Key → 400; other customer → 404; SUCCESS three times with the same key and once with a
  new key → still exactly 2 tickets; concession totals
- staff verify VALID → redeem → ALREADY_USED; unknown code NOT_FOUND; `/my/tickets` only returns own tickets
- payment CANCELLED releases the seat; admin cancel → redeem returns CANCELLED

Testcontainers was not used: the Docker daemon was not running on the dev machine. Tests use zonky embedded PostgreSQL (real server
binaries, not H2).

## Frontend
- `npx tsc -b` and `vite build`: pass.
- Playwright (Chromium, against :5180 / :8088): 5/5 passed
  1. Customer: cinema → date group → showtime → 2 seats → hold → add combo (total changes) → demo payment → 2 QR tickets →
     My tickets → staff in a separate session verifies VALID → redeems → second check reports already used.
  2. Customer opening /admin sees access denied.
  3. Admin adds a movie and a showtime, cycles a seat type in the hall editor and back, opens bookings.
  4–5. Desktop and Pixel 7: no section wider than the viewport on the cinema page and the seat map.
- Backend log during the run: only expected unique-violation lines from conflict tests and one client-aborted response.

## Known gaps
Password reset, promotions, OpenAPI docs, pixel-diff tooling, a Testcontainers run, arrow-key movement inside the seat grid (Tab works),
staff booking operations beyond lookup and redeem.
