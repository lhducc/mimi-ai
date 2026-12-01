# Cinema location — data model

Migration `V7__cinema_location.sql` extends `cinemas` (existing `address` and `city` are reused):

| Column | Type | Notes |
|---|---|---|
| `ward` | `VARCHAR(80)` | phường/xã, nullable |
| `latitude` | `NUMERIC(9,6)` | `CHECK` −90..90, nullable |
| `longitude` | `NUMERIC(9,6)` | `CHECK` −180..180, nullable |
| `location_verified` | `BOOLEAN NOT NULL DEFAULT FALSE` | `CHECK (NOT location_verified OR latitude IS NOT NULL)` |
| `location_source` | `VARCHAR(255)` | e.g. `OpenStreetMap way/362000989 (SC VivoCity)` |
| `location_updated_at` | `TIMESTAMPTZ` | set whenever the location changes |

- `CHECK ((latitude IS NULL) = (longitude IS NULL))`: both or neither. No `0,0` default.
- Partial index `idx_cinemas_active_geo ON cinemas(active) WHERE latitude IS NOT NULL`.
- No PostGIS: distance is computed with the Haversine formula (8 cinemas; a bounding-box prefilter or PostGIS
  would be the next step for thousands of rows).
- Data: the same migration sets address/ward/city/coordinates for the 8 sandbox cinemas, **only where
  `latitude IS NULL`** (so it never overwrites admin edits; it runs once like any Flyway migration). No hall,
  showtime, booking or ticket row is touched. Sources: `CINEMA_LOCATION_ADDRESS_SOURCES.md`.

Entity / DTOs

- `Cinema` gains `ward, latitude, longitude, locationVerified, locationSource, locationUpdatedAt` and
  `setLocation(...)` (updates the timestamp only when something changed, drops `verified` without coordinates).
- `CinemaSummary` (overview / summary / nearby) adds `ward, latitude, longitude, locationVerified,
  hasShowtimes` (same value as the older `hasSchedule`, kept for compatibility) and `distanceKm`
  (straight-line, only filled by `/nearby`).
- `MovieCinema` (available-cinemas) adds `ward, latitude, longitude, locationVerified, distanceKm`.
- `ShowtimeSummary` adds `cinemaAddress` (seat page).

Privacy

- The user's GPS position is never stored: not in PostgreSQL, audit log, application logs (no request
  logging of query strings exists), URL, browser storage or analytics. It lives in a front-end memory store
  and disappears on reload. It is sent to our backend only as `/nearby` query parameters and to the routing
  provider only when the user clicks "Chỉ đường".

## v2 (2026-11-25)

No schema change (no V8). Location privacy now also covers the geo proxy: see `CINEMA_LOCATION_SECURITY_AUDIT.md`.
