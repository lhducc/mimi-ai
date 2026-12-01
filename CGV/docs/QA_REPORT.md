# QA report (2026-11-25)

## Backend — `mvn test` (embedded PostgreSQL 14 binaries): 40/40 passed

| Suite | Tests | Covers |
|---|---|---|
| BookingFlowIntegrationTest | 10 | auth, roles, movie CRUD, hall overlap, seat conflict, 8-thread seat race, hold expiry, payment idempotency, tickets, refund-free cancel |
| CommerceIntegrationTest (new) | 7 | ticket-type pricing; voucher not found / expired / wrong weekday / tier too low / min-order drop / foreign booking 404; Wednesday voucher redemption; points earn → redeem → refund reversal (exact balances), idempotent refund frees seat; refund window + ownership; tier upgrade + notification; **6 concurrent payments on a 1-use voucher → exactly 1 succeeds** |
| CinemaSelectionIntegrationTest | 6 | per-cinema schedules, Vietnam-date grouping, inactive cinemas |
| CinemaLocationIntegrationTest | 8 | locations, search, admin-only edits |
| GeoProxyIntegrationTest / GeoTest | 6 / 3 | geocoding/routing proxy, haversine |

Fixed during the port: `CinemaScheduleController` called `.formatted()` on only the last string literal, so `/api/cinemas/overview`
and `/api/cinemas/{id}/summary` returned 500. NEMA has the same fix (cinema integration tests 14/14 there).

## Frontend

- `tsc -b` and `vite build`: OK.
- Playwright (Chromium, 1 worker, against :5181 / :8089): **21 passed, 2 skipped** (each skipped test only runs on the other viewport).
  - Inherited from NEMA: booking flow + staff redemption, admin movie/showtime/seat, cinema-first and movie-first selection,
    empty-date state, inactive cinema, map / nearest / directions, responsive desktop + Pixel 7.
  - New `commerce.spec.ts`: public promotions and tiers; register a fresh account → hold 2 seats → student ticket type lowers total →
    invalid and expired vouchers show the server reason → `CGV20` applied → pay → points credited → refund from booking history →
    points back to the starting balance; spending points (over-balance rejected, 1 point = 1,000đ); admin voucher list.

## Known gaps

- Authentication is a session cookie (HttpOnly, SameSite=Strict), not JWT + refresh tokens.
- No real chain cinema list: venues are fictional CGV cinemas carried over from NEMA (coordinates of public malls).
- F&B has no sizes/variants or inventory; no combo builder. No payment timeout simulation; no CINEMA_MANAGER / SUPER_ADMIN roles.
- No pixel-diff visual regression; screenshots in `docs/research/screenshots/` are reference captures only.
