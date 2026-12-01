# Cinema location v2 — QA (2026-11-25)

Local: backend 8088 (local PostgreSQL `cinema`), Vite 5180. Port 5173 untouched (other project).

## Results before → after

| Suite | Before (v1) | After (v2) |
|---|---|---|
| Backend `mvn test` | 26 passed | **33 passed, 0 failed** (+ `GeoProxyIntegrationTest` 6, location authorization, movieCount) |
| Frontend typecheck / build | pass / not run | **pass / pass** |
| Playwright desktop | 15 passed (needed `--workers=1`, marker test used `dispatchEvent`) | **25 passed, 2 skipped** (mobile-only), default parallel workers, **two consecutive full runs green** |
| Playwright mobile (Pixel 7) | 3 passed | **3 passed** (real taps) |
| Live smoke (`--project=live`) | — | geocoding **PASS**, routing car/bike/foot **PASS**, tiles **BLOCKED** (`ERR_NAME_NOT_RESOLVED` in the sandboxed browser) |
| npm audit | 5 high | **0** |

Deterministic tests mock tiles and `/api/geo/*` (`e2e/geo-mocks.ts`); live smoke tests (`e2e/map.live.spec.ts`)
mock nothing. Mock results are never used as live evidence.

## Scenario coverage

| # | Scenario | Where | Result |
|---|---|---|---|
| 1 | Real mouse click on a marker | cinema-location `clusters:` | PASS |
| 2–3 | Select cluster, zoom on click | `clusters:` | PASS |
| 4 | Overlapping/nearby markers selectable (Campus vs Thủ Đức ≈ 4.6 km) | `clusters:` | PASS |
| 5 | Spiderfy (3 cinemas, same point) | `spiderfy:` | PASS |
| 6 | Marker ⇄ card sync, fit-all | `clusters:` | PASS |
| 7 | Manual start address (same-name results distinguished) | `manual start` | PASS |
| 8 | Start point picked on the map (approximate label) | `pick the start point` | PASS |
| 9 | GPS denied, route still possible | `pick the start point` | PASS |
| 10 | Low GPS accuracy warning (±3 km) | `GPS granted with low accuracy` | PASS |
| 11–13 | Geocoding success / empty / timeout | `manual start`, `geocoding:` | PASS |
| 14–15 | Routing success / failure + retry | `manual start` | PASS |
| 16 | Choose supported mode (foot sends `profile: foot`) | `manual start` | PASS |
| 17 | Unsupported mode (motorbike disabled + reason) | `manual start` | PASS |
| 18 | Reset filters | `GPS granted…` | PASS |
| 19 | Mobile bottom sheet: collapse/expand, no popup over it, above attribution | responsive-location | PASS |
| 20 | Map provider unavailable → banner, booking still reachable | `tile provider down` | PASS |
| 21 | Marker → popup → showtime → seat → hold → simulated payment | `completes a booking` | PASS |
| 22 | Admin coordinate editing (map picker, verified cleared, validation; not saved) | `admin: map picker` | PASS (save covered by backend test) |
| 23 | Refresh / Back keep filters | `filters in the URL` | PASS |
| 24 | Keyboard: card Enter, marker focus + Enter | `keyboard:` | PASS |
| — | 5 viewports (1920×1080, 1366×768, 768×1024, 390×844, 360×800) | visual-location | PASS |

## Bugs found by the new tests and fixed

- Mobile: bottom sheet opened by default and covered most of the map (clusters not tappable) → collapsed until a
  cinema is picked, max 42 vh, map fitting keeps a bottom inset.
- Laptop 1366×768: `min-h-[600px]` pushed the map below the fold → 480 px.
- Markers were torn down and rebuilt on every refetch, detaching the element being clicked → rebuilt only when
  the cinema set changes.
- Home page waited for the cinema list before loading the remembered cinema → loads it directly.
- Leaflet CSS overrode popup colours (white on white) — fixed earlier, re-verified.

## Test reliability

- `booking-flow` no longer needs `--workers=1`: `e2e/global-setup.ts` logs each demo account in once via the
  API and specs reuse the session (storageState). One spec still uses the real login form. Login rate limit
  unchanged.
- Two targeted waits were raised with reasons in code: lazy map bundle on first paint (15 s) and the admin
  "create showtime" server write (15 s); both measured as > 5 s only on a cold backend or under 8 parallel workers.

## Screenshots (`docs/screenshots/cinema-location-v2/`, fixture positions only)

01 clusters · 02 marker popup · 03 spiderfy · 04 route from manual start · 05 GPS low accuracy · 06 movie detail
map · 07 cinema detail · 09 GPS denied · 10 empty radius · 11 admin picker · 12 mobile map · 13 mobile sheet open ·
14 mobile sheet collapsed · `viewports/*` (5 sizes + cinema detail each) · `live/live-tiles.png` (shows the
blocked tile state). Deterministic screenshots show blank tiles because tiles are mocked.
