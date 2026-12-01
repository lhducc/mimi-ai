# Cinema location — API

All public, `GET`, JSON. Existing fields are unchanged (additive only).

## `GET /api/cinemas/nearby`

| Param | Required | Rule |
|---|---|---|
| `lat`, `lng` | yes | −90..90, −180..180, numeric; otherwise `400 INVALID_COORDINATES` / `400 BAD_REQUEST` |
| `radiusKm` | no (20) | 0 < r ≤ 2000, else `400 INVALID_RADIUS` |
| `limit` | no (20) | 1..100, else `400 INVALID_LIMIT` |
| `movieId` | no | only cinemas with an eligible showtime of this movie |
| `hasShowtimes` | no | `true` → only cinemas with any eligible showtime |
| `city` | no | accent/case-insensitive exact city |

Returns active cinemas **with coordinates** within the radius, nearest first, `distanceKm` rounded to 0.01 km
(Haversine, straight line). Cinemas without a location are never in this list. One SQL statement.

```http
GET /api/cinemas/nearby?lat=10.80&lng=106.62&radiusKm=20
→ [{"id":3,"name":"CINESTAR Quang Trung","address":"Emart Gò Vấp, …","city":"TP. Hồ Chí Minh","ward":"An Nhơn",
    "latitude":10.823562,"longitude":106.693582,"locationVerified":true,"active":true,
    "hasSchedule":true,"hasShowtimes":true,"nextShowDate":"2026-11-25","distanceKm":8.4}, …]
```

## Search

- `GET /api/cinemas/overview?search=&city=` and `GET /api/cinemas?search=&city=`: accent-insensitive
  (`thu duc` = `Thủ Đức`, `đ` = `d`), every word must appear in name + address + ward + city. Inactive
  cinemas are never returned.

## Extended

- `GET /api/cinemas/overview`, `GET /api/cinemas/{id}/summary`: + `ward, latitude, longitude,
  locationVerified, hasShowtimes, distanceKm (null)`.
- `GET /api/movies/{id}/available-cinemas`: + `ward, latitude, longitude, locationVerified, distanceKm (null)`.
- `GET /api/showtimes/{id}/seats` → `showtime.cinemaAddress`.
- Admin `POST/PUT /api/admin/cinemas`: + `ward, latitude, longitude, locationVerified, locationSource`.
  Lat/lng must be both set or both empty and in range (`400 INVALID_COORDINATES`).
  Response adds `locationUpdatedAt`. Authorization unchanged (ADMIN).

## External providers (frontend)

Configurable in `CINESTAR/.env` (Vite reads `VITE_*` from there):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_MAP_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | raster tiles |
| `VITE_MAP_ATTRIBUTION` | © OpenStreetMap contributors | attribution shown on every map |
| `VITE_OSRM_URL` | `https://router.project-osrm.org` | OSRM `route/v1/driving` |
| `VITE_OSRM_NAME` | `OSRM (máy chủ demo)` | provider name shown to users |

The public OSM tile server and the public OSRM demo server are **demo-only** (usage policies forbid heavy or
production use). Production must use its own or a commercial tile/routing service. Only the car profile is
offered because that is what the public OSRM server supports; no walking/motorbike times are shown.
No geocoding is called at runtime: cinema coordinates come from the database.

## v2 additions (2026-11-25)

- `POST /api/cinemas/nearby` — same parameters as the GET, as a JSON body (coordinates never in the URL). The
  frontend uses only this; the GET is kept for compatibility.
- `GET /api/geo/config` — enabled providers and travel profiles `{id, label, supported, reason}`.
- `POST /api/geo/search` `{q, limit≤8, near?}` → `[{label, name, detail, kind, lat, lng, osmRef}]`.
- `POST /api/geo/reverse` `{lat, lng}` → `{place, approximate: true}`.
- `POST /api/geo/route` `{from, cinemaId | to, profile: car|motorbike|bike|foot, alternatives}` →
  `{provider, profile, routes:[{distanceKm, durationMin, coords, steps}], straightLineKm}`.
  Errors: 400 validation / `PROFILE_UNSUPPORTED` / `ROUTE_TOO_LONG`, 404 inactive cinema, 502/504 provider, 503 disabled.
- Cinema summaries add `movieCount` (distinct regular movies with eligible showtimes).
- Routing now goes through the backend; the browser no longer calls OSRM. `VITE_OSRM_URL` is replaced by the
  server variables in `.env.example`. See `CINEMA_ROUTING_ARCHITECTURE.md`.
