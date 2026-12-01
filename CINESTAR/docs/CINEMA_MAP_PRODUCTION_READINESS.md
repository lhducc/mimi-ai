# Cinema map — production readiness

## Status per capability

| Capability | Status | Evidence |
|---|---|---|
| Marker clustering, count bubble, zoom on click | PASS | E2E `clusters:` (real mouse clicks) |
| Spiderfy for cinemas at the same point | PASS | E2E `spiderfy:` (fixture data in the browser only; DB untouched) |
| Real click / tap on overlapping markers | PASS | desktop clicks, mobile `.tap()`; no `dispatchEvent`/`force` |
| Manual start: address search, map pick, clear | PASS (mocked provider) | E2E manual start, map pick |
| Geocoding (Photon) through backend | PASS — live | live smoke: "Đại học FPT" → HCMC / Cần Thơ / Hòa Lạc results |
| Routing car / bike / foot through backend | PASS — live | FPT HCMC → CINESTAR Campus: car 7.11 km 9.7 min, bike 6.54 km 31.6 min, foot 6.45 km 86.1 min |
| Motorbike | NOT AVAILABLE (by design) | disabled with reason; no provider |
| Real OSM tiles in the browser | **BLOCKED** | Playwright browser here: `net::ERR_NAME_NOT_RESOLVED` for tile.openstreetmap.org (the backend JVM resolves external hosts; the sandboxed browser does not). Fallback banner verified |
| GPS high/low accuracy, denied, timeout | PASS | E2E with context geolocation / stubbed errors |
| Desktop / laptop / tablet / 2 mobile sizes | PASS | `visual-location.spec.ts` (no horizontal scroll, map in view, attribution not covered, mini map centred) |
| Cinema address re-verification (8) | PASS | all 8 match the same OSM objects, 0 m difference (via live Photon) |

## Configuration

Server (`application.yml`, env overrides — see `.env.example`):
`GEO_TIMEOUT_MS, GEO_USER_AGENT, GEOCODING_PROVIDER (photon|none), GEOCODING_URL, GEOCODING_COUNTRY,
ROUTING_PROVIDER (osrm|none), OSRM_CAR_URL, OSRM_MOTORBIKE_URL, OSRM_BIKE_URL, OSRM_FOOT_URL`.

Browser (public, `VITE_*` read from `CINESTAR/.env`): `VITE_MAP_ENABLED, VITE_ROUTING_ENABLED, VITE_MAP_TILE_URL,
VITE_MAP_ATTRIBUTION, VITE_MAP_MIN_ZOOM, VITE_MAP_MAX_ZOOM, VITE_GEOCODING_PROVIDER (server|none)`.
Validation: tile URL must be `https` with `{z}{x}{y}` (else the map is disabled and a console warning is shown);
zoom values are range-checked with defaults. Feature flags hide the map / routing without breaking booking.

## Deployment checklist

1. Choose production providers (see `CINEMA_MAP_PROVIDER_COMPARISON.md`): own or commercial tiles,
   self-hosted Photon/Nominatim, OSRM per profile or Valhalla (needed for motorbike).
2. Set the server env vars above; put any API key only there. Set a real `GEO_USER_AGENT` with a contact.
3. Set `VITE_MAP_TILE_URL` and attribution required by the tile provider; rebuild the frontend.
4. CSP (if added at the proxy): `img-src 'self' data: https://<tile-host>`; `connect-src 'self'` is enough
   (geo calls go to our backend).
5. Serve over HTTPS (browser geolocation requires a secure context).
6. Keep Tomcat access logs off or make the proxy drop query strings for `/api/cinemas/nearby`; plan removal of the
   legacy GET.
7. Run `E2E_LIVE=1 npx playwright test --project=live` from a network that can reach the providers; all three must
   pass (tiles currently BLOCKED in the dev sandbox).
8. Multi-node: replace the in-memory rate limiter and search cache with shared ones.

## Known limitations

- Address search runs on Enter/button (no keystroke autocomplete) to respect public-provider policies.
- Durations are estimates without live traffic.
- Leaflet raster tiles (no offline map); without tiles the list and booking still work.
- Coordinates were matched to OSM objects, not inspected on imagery by a person.

## Update 2026-11-25 — grey map fixed with a tile proxy

Root cause: this network blocks `tile.openstreetmap.org` (browser `ERR_NAME_NOT_RESOLVED`/connection failure, and
the JVM gets `ConnectException`), while other OSM tile servers and Photon/OSRM are reachable. The map stayed grey.

Fix: `GET /api/geo/tiles/{z}/{x}/{y}.png` (`TileProxyController`) — same-origin tiles fetched by the backend from
`MAP_TILES_URL` (default FOSSGIS `https://tile.openstreetmap.de/{z}/{x}/{y}.png`), validated z/x/y, identifying
User-Agent, in-memory cache (3000 tiles), `Cache-Control: public, max-age=86400`. The frontend default
`VITE_MAP_TILE_URL` is now `/api/geo/tiles/{z}/{x}/{y}.png`; attribution credits OpenStreetMap contributors and
FOSSGIS. Live smoke: **PASS** (16/16 tiles 200, geocoding and routing pass). Production: point `MAP_TILES_URL`
to an own/commercial tile server; the public FOSSGIS server is fair-use only.
