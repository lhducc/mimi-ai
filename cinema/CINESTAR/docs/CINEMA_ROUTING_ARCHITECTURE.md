# Cinema routing & geocoding architecture

```
Browser (React)                         CINESTAR backend (Spring)                      External (configurable)
───────────────                         ─────────────────────                      ───────────────────────
GPS (getCurrentPosition, once)  ─┐
address form  ─ POST /api/geo/search ──▶ GeoController ─ GeocodingProvider ──────▶ Photon /api        (OSM data)
map click     ─ POST /api/geo/reverse ─▶   (validate, rate-limit,  PhotonGeocoder  Photon /reverse
"Chỉ đường"   ─ POST /api/geo/route ───▶    cache text search)   ─ RoutingProvider ▶ OSRM car  /route/v1/driving
                                                                    OsrmRouter      OSRM bike (routed-bike)
                                                                                    OSRM foot (routed-foot)
cinemas list  ─ POST /api/cinemas/nearby (Haversine in PostgreSQL, one SQL statement)
```

Why a server proxy

- The user's IP / browser never contacts third parties; the frontend has no provider URLs except map tiles.
- Coordinates travel in POST bodies, so no access log or proxy log can capture them in a query string.
- Inputs are validated and bounded before anything leaves the server (query 2–120 chars, ≤ 8 results,
  coordinates in range, route ≤ 1500 km straight line, rate limit 20 requests/min per IP per endpoint).
- Private API keys for a commercial provider would live in server config, never in `VITE_*`.

Provider abstraction (`com.sandbox.cinema.geo.GeoProviders`)

```java
interface GeocodingProvider { String name(); List<Place> search(String q, int limit, Point bias); Place reverse(Point p); }
interface RoutingProvider   { String name(); List<Profile> profiles(); List<Route> route(String profile, Point from, Point to, boolean alternatives); }
```

- `PhotonGeocoder`: Photon JSON → `Place(label, name, detail, kind, lat, lng, osmRef)`; drops results outside
  `GEOCODING_COUNTRY`, invalid coordinates and empty labels; `kind` (OSM value/type) tells same-name results apart.
- `OsrmRouter`: one OSRM instance per travel mode. A mode without a configured instance is
  `supported=false` with a reason; it is **never** served by another profile. Parses geometry (GeoJSON), distance,
  duration, alternatives and steps; builds Vietnamese instructions from OSRM maneuvers (OSRM has no localized text).
- Adding Valhalla / GraphHopper / OpenRouteService = one new class implementing `RoutingProvider` + a
  `ROUTING_PROVIDER` value. The frontend only knows `/api/geo/*` and `profiles` from `/api/geo/config`.

Travel modes (current default config)

| Mode | Provider | Status |
|---|---|---|
| Ô tô | OSRM demo `router.project-osrm.org` | supported |
| Xe đạp | FOSSGIS `routing.openstreetmap.de/routed-bike` | supported |
| Đi bộ | FOSSGIS `routing.openstreetmap.de/routed-foot` | supported |
| Xe máy | none (no free motorbike profile) | disabled with reason, no car fallback |

Durations are provider estimates **without real-time traffic**; the UI says so and always shows the straight-line
distance next to the road distance.

Error handling

| Situation | API | UI |
|---|---|---|
| provider timeout (`GEO_TIMEOUT_MS`, default 6 s) | 504 `GEO_PROVIDER_TIMEOUT` | message + "Tìm lại" + OpenStreetMap link |
| provider down / non-JSON / malformed | 502 `GEO_PROVIDER_ERROR` | same |
| feature turned off | 503 `GEO_DISABLED` | search/route hidden or explained |
| unsupported mode | 400 `PROFILE_UNSUPPORTED` | button disabled with reason |
| no route | 200 with `routes: []` | "Không tìm thấy tuyến đường cho phương tiện này" |
| reverse geocoding fails | 502 | origin kept as coordinates; routing still works |

Frontend flow

- `lib/geo.ts`: validated `MAP_CONFIG`, memory-only origin store (`gps | address | map`), accuracy guidance,
  `searchPlaces / reversePlace / fetchRoute` (AbortController per request).
- `CinemaFinderPage`: origin panel (GPS, address search on Enter/button — no keystroke autocomplete, map pick,
  clear), route panel (modes, from/to, distance/time, straight line, steps, alternatives, retry, clear,
  external link). The route re-runs when the origin changes.
- `CinemaMap`: Leaflet + `leaflet.markercluster` (cluster count, zoom on click, spiderfy at max zoom, selected
  marker highlighted and revealed with `zoomToShowLayer`), React popup on desktop only, pick-point mode,
  primary + alternative polylines, fit-all / back-to-origin commands, bottom inset for the mobile sheet.
