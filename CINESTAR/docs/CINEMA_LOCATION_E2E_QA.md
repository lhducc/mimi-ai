# Cinema location — QA results (2026-11-25)

Local only: backend `mvn spring-boot:run` on 8088 against the local PostgreSQL `cinema` database (migration V7
applied), Vite on 5180. OSM tiles and OSRM are **mocked** in Playwright (blank tile, fixed 7.3 km / 21 min
route). No smoke test against the real tile/routing servers was possible: the dev environment has no DNS for
`nominatim.openstreetmap.org` and outbound calls from the shell are blocked, so real-provider rendering and
real OSRM responses are **not verified**.

## Backend (`mvn test`) — 26 passed, 0 failed

| Area | Test | Result |
|---|---|---|
| Haversine fixed values (1° lat = 111.195 km, HN→HCM), symmetry | `GeoTest` | pass |
| Invalid lat / lng / NaN / null; accent folding | `GeoTest` | pass |
| Nearby: sorted, radius, limit, inactive excluded, no-coords excluded, cinema without showtimes listed | `CinemaLocationIntegrationTest.nearbySorts…` | pass |
| Nearby filters: hasShowtimes, movieId (nearest does not screen it), city, empty radius | `nearbyFilters` | pass |
| Invalid lat/lng/radius/limit/missing param → 400 | `nearbyValidatesInput` | pass |
| Accent-insensitive search on name/address/city; summary fields | `searchIsAccentInsensitive…` | pass |
| available-cinemas carries location | `availableCinemasCarryLocation` | pass |
| **≤ 1 SQL statement** per call for nearby / overview / available-cinemas (JDBC statement counter) | `eachListIsASingleSqlStatement` | pass |
| Admin coordinate validation + update, `locationUpdatedAt` | `adminLocationValidationAndUpdate` | pass |
| Regression: cinema selection (6) and booking flow (10) | existing classes | pass |

## Playwright

Desktop (1440×900, `--workers=1`): **15 passed, 1 skipped** (mobile-only test). Mobile (Pixel 7): **3 passed**.
`npm run check`: pass.

| # | Scenario | Spec | Result |
|---|---|---|---|
| 1 | Finder shows map with backend markers (≥7, inactive Vũng Tàu absent) | cinema-location | pass |
| 2–3 | Search by name without accents / by address | cinema-location | pass |
| 4–5 | Marker → card highlight + popup; card → selected marker | cinema-location | pass |
| 6 | GPS granted (context geolocation): user marker, distances ascending, one "Gần nhất", GPS not in URL | cinema-location | pass |
| 7–8 | GPS denied / timeout: messages, retry, manual search works | cinema-location | pass |
| 9–10 | Sort nearest, "Có lịch chiếu" filter | cinema-location | pass |
| 11 | Movie filter keeps only screening cinemas (Tiệm Bánh Nửa Đêm → Campus) | cinema-location | pass |
| 12–13 | Route shown (polyline, 7.3 km, 21 phút); routing 503 → message + OSM link | cinema-location | pass |
| 14 | No cinema within 5 km → empty state, "Mở rộng 50 km" | cinema-location | pass |
| 15 | Inactive cinema not on public map | cinema-location | pass |
| 16 | Mobile list/map toggle, bottom sheet < 60 % of map, no horizontal overflow | responsive-location | pass |
| 17 | Refresh + Back keep filters / view / selection | cinema-location, responsive-location | pass |
| 18 | Pick cinema from map → cinema page → showtimes (mobile) | responsive-location | pass |
| 19 | Tiles fail → banner; list → showtime → seat map with address | cinema-location | pass |
| — | Movie detail map, cinema detail mini map + directions link | cinema-location | pass |
| — | Regression: cinema-selection (4), booking-flow (3), responsive (3) | existing | pass |

`booking-flow` must run with `--workers=1`: with parallel workers the login rate limit (per IP) can trip.

## Screenshots (`docs/screenshots/cinema-location/`, reduced motion, mocked blank tiles)

01 desktop map + list · 02 GPS nearest · 03 marker popup · 04 route · 05 movie detail map · 06 cinema detail ·
07 mobile map · 08 mobile bottom sheet · 09 GPS denied · 10 empty radius.
Tiles are blank because they are mocked; real tiles were not rendered in this environment.

## Remaining issues / limits

- Real OSM tiles and the real OSRM server were not exercised (no network from the dev environment).
- Coordinates were not checked against imagery by a person; see `CINEMA_LOCATION_ADDRESS_SOURCES.md`.
- No marker clustering (8 cinemas); add `leaflet.markercluster` if the list grows.
- "Chỉ đường" needs GPS; typing a custom start address is not implemented (no runtime geocoding) — the
  OpenStreetMap link lets users enter a start point there.
- Only car routing (the only profile on the public OSRM server).
- `npm install` reported 5 high-severity advisories in the existing dependency tree (not introduced by
  leaflet/react-leaflet); not addressed here.

## Superseded

Newer results (v2: clustering, manual start, live geocoding/routing, 5 viewports) are in
`CINEMA_LOCATION_V2_E2E_QA.md`. The limits listed above for clustering, manual start, routing modes and npm
advisories are resolved there; live tiles remain BLOCKED in the dev sandbox.
