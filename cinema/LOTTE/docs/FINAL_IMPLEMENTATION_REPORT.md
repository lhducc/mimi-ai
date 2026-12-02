# LOTTE Research Sandbox — final report (2026-11-25)

## Status
| Area | Status | Evidence / notes |
|---|---|---|
| Independent project (`LOTTE/`, package `com.sandbox.lotte`, own DB/cookie/env/ports) | PASS | Ports 5183/8091 because LUMIO occupies 5181/8089. NEMA files only read |
| Flyway migrations V1–V5 on PostgreSQL | PASS | Embedded PostgreSQL. The Docker profile is configured but not run (Docker daemon is off) |
| Website research (public pages only) | PASS (text) | `docs/research-raw/website-audit.md`, `design-facts.md`. No reference screenshots saved (tool limit) |
| Design system + tokens | PASS | `docs/DESIGN_SYSTEM.md`, `frontend/src/styles/{tokens,theme,components}.css` |
| Movie data with provenance | PASS | 32 movies (8 VERIFIED now showing, 24 UNVERIFIED coming soon), `docs/DATA_SOURCES.md` |
| Cinema data with provenance | PARTIAL | 43 verified addresses. Only 13 have accepted OSM coordinates; 30 have none (Nominatim unreachable, ambiguous matches rejected) |
| Booking flow A and B end-to-end (backend source of truth) | PASS | Playwright `flow A`, `flow B` |
| Seat hold, expiry, concurrent-booking protection | PASS | Backend tests (unique live-seat index, concurrency test inherited from NEMA) |
| Demo payment SUCCESS/FAILED/TIMEOUT/CANCELLED, idempotency, refund | PASS | `LotteFeaturesIntegrationTest`, e2e flow B |
| Vouchers, membership points | PASS | `LotteFeaturesIntegrationTest.voucherRules`, points test |
| Demo ticket labelling | PASS | e2e checks "DEMO TICKET — NOT VALID FOR CINEMA ADMISSION" |
| Cinema map, clustering, GPS-denied fallback | PASS (mocked geo) | e2e map + GPS-denied. Live providers not tested |
| Admin dashboard | PARTIAL | Full CRUD for movies, cinemas, halls/seats, showtimes, prices, F&B, bookings (from NEMA). Payments, tickets, promotions, vouchers, users/membership, reports and audit are read-only tables. Promotion/voucher create/update exist in the API only |
| Frontend typecheck + production build | PASS | `npm run check`, `npm run build` |
| Backend tests | PASS | 38/38: the full run passed 32 (the 6 geo tests failed on stale NEMA fixtures); after the fix the 6 geo tests passed in a rerun of that class |
| Playwright desktop | PASS | 9/9 |
| Responsive screenshots (7 viewports × 5 pages, no horizontal overflow) | PASS | `docs/screenshots/*.png` (35 + map + cinema detail) |
| Security audit | PASS (scoped) | `docs/SECURITY_AUDIT.md`. No backend CVE scan |
| GitHub skill discovery / install | NOT IMPLEMENTED | No skills in the repo (`.claude/` absent). I didn't install third-party skills because that means running unreviewed code; equivalent work used Playwright and the built-in browser |
| Docs listed in brief §23 | PARTIAL | Written: README, DATA_SOURCES, DESIGN_SYSTEM, SECURITY_AUDIT, this report, research-raw. The NEMA-derived architecture/API/schema docs in `docs/` still describe NEMA naming |

## Issues found and fixed during verification
- **Port clash:** LUMIO was already listening on 5181/8089, so LOTTE moved to 5183/8091.
- **Stale copy:** NEMA was being edited by another session during the initial copy. The map/geo module was re-synced once NEMA type-checked cleanly.
- **Wrong coordinates:** loose geocoding assigned one OSM node to 12 cinemas and matched Lotteria restaurants. Matching was tightened and duplicates dropped.
- **Contrast:**
  - Unlayered base CSS hid the hero title (fixed by moving it to `@layer base`).
  - Poster titles were dark on dark backgrounds.
  - The cinema page kept NEMA's purple tab bar (re-tokenised).
- **Accessible names:** the wizard's cinema select had the same name as the header cinema picker; renamed to "Rạp chiếu".
- **Mobile overflow:** the date row overflowed at 390/360px because a `<fieldset>` defaults to min-content width; fixed with `min-w-0`.
- **Sold-out fixture:** e2e initially picked the deliberately sold-out showtime. Tests now skip showtimes with 0 seats left; the app behaviour was correct.

## Known limitations
- 30 of 43 cinemas have no map pin.
- Synopses are short English summaries; trailers and posters are not included (rights not established).
- The reference booking flow is behind login, so the seat, combo and payment screens follow NEMA's approved design restyled with LOTTE tokens, not measurements.
- Map tiles failed to load in headless screenshots; the page shows its graceful-fallback notice.
