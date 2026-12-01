# Cinema selection — QA results (2026-11-25)

Run locally only (no external booking service). Backend on the local PostgreSQL `cinema` database
(port 8089 for this run), Vite on 5181 proxying to it.

## Backend integration tests (real PostgreSQL, embedded)

`mvn test -Dtest=CinemaSelectionIntegrationTest,BookingFlowIntegrationTest` → **16 passed, 0 failed**.

| # | Covered by | Result |
|---|---|---|
| 01 Cinema A shows movie A | `availabilityIsDerivedFromShowtimesOnly` | pass |
| 02 Cinema B without screening does not show A | same | pass |
| 03 Movie at several cinemas (`available-cinemas`) | same | pass |
| 04 Cinema with no upcoming screenings → empty | same | pass |
| 05 Different cinemas → different showtimes | `showtimesAreCinemaScopedAndGroupedByVietnamDate` | pass |
| 06 Past showtimes not bookable | `pastUnpublishedAndInactiveAreNotBookable` | pass |
| 07 Unpublished not listed / seat map 404 | same | pass |
| 08 Inactive cinema: no movies, seat map 404, hold `CINEMA_UNAVAILABLE` | same | pass |
| 09 No duplicate movies | `availabilityIsDerivedFromShowtimesOnly`, `manyShowtimesCollapseIntoOneRowPerMovie` | pass |
| 10 Showtime belongs to correct cinema/hall | `seatMapAndHoldAreBoundToTheShowtimeHall` | pass |
| 11 Seat map only has the hall's seats | same | pass |
| 12 Hold rejects cinema mismatch / foreign seat | same | pass |
| 13 23:30 and 00:30 (VN) land on the correct local dates | `showtimesAreCinemaScopedAndGroupedByVietnamDate` | pass |
| 14 N+1 | `manyShowtimesCollapseIntoOneRowPerMovie` checks one aggregated row per movie; statement count was not instrumented (each endpoint is a single SQL statement by construction) | partial |
| Coming soon labelled unscheduled; special from real data; bad tab 400 | `comingSoonIsLabelledUnscheduledAndSpecialUsesRealData` | pass |

## Playwright (desktop 1440×900 + Pixel 7)

`E2E_BASE_URL=http://localhost:5181 npx playwright test e2e/cinema-selection.spec.ts e2e/booking-flow.spec.ts --project=desktop`
and `e2e/responsive.spec.ts --project=mobile`.

- `cinema-selection.spec.ts`: 4/4 pass — selector open/Escape, Campus (title, address, several movies), Thủ Đức
  (exactly one movie, address changed), Cần Thơ (case A), reload keeps cinema, Back ×2 restores Thủ Đức then Campus,
  date without screenings (case B), movie-first only offers Campus for "Tiệm Bánh Nửa Đêm", seat page shows
  CINESTAR Campus hall + seat grid, case C at Thủ Đức, inactive Vũng Tàu (case E), aborted request (case D + Thử lại).
- `booking-flow.spec.ts`: 3/3 pass (updated to pick a date chip). In the combined run "customer cannot open admin"
  failed once on the 5 s login wait and passed on immediate re-run — timing flake, login code unchanged.
- `responsive.spec.ts` (mobile): 2/2 pass — no horizontal overflow, mobile selector fits the viewport and switches cinema.
- `npm run check` (tsc) passes.

## Screenshots (`docs/screenshots/cinema-selection/`, reduced motion)

01 dropdown open · 02 Campus, several movies · 03 Thủ Đức, one movie · 04 Cần Thơ, no screenings ·
05 movie-first with cinema selected · 06 seat map after selection · 07 mobile selector.
Full-page shots may show the gradient fallback for posters further down because posters lazy-load.

## Remaining issues / limits

- No cinema photos exist in the data; the hero keeps the original CINESTAR venue illustration (not presented as a photo).
- "Phim sắp chiếu" is the global catalog: the model has no cinema-specific pre-sale schedule.
- A future showtime that already has a real (non-fixture) booking keeps its old movie even if that movie is not in
  the cinema's fixture lineup.
- The pre-existing backend on port 8088 was not restarted from this session (the stop was blocked); restart it to
  serve the new endpoints on the usual port. Migration V6 and fixture v2 are already applied to the local database.
- Nothing committed, pushed or deployed.
