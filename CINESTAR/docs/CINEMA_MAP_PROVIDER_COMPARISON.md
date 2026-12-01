# Map, geocoding and routing providers — comparison

Checked 2026-11-25. "Public demo" = free shared server with a fair-use policy; fine for development, not
for production traffic. All options below use OpenStreetMap data (© OpenStreetMap contributors, ODbL).

## Map tiles

| Option | Cost | Production | Notes |
|---|---|---|---|
| tile.openstreetmap.org (current default) | free | **no** (usage policy: no heavy/commercial use, must send valid UA/referer, attribution) | demo only |
| Self-hosted raster/vector tiles (OpenMapTiles, tileserver-gl, Martin) | infra | yes | full control, needs storage/CDN |
| Commercial OSM tile hosting (MapTiler, Stadia, Thunderforest…) | paid tiers | yes | key bound to domain; set `VITE_MAP_TILE_URL` (a public, domain-restricted key is acceptable in tile URLs) |

## Geocoding

| Option | Autocomplete allowed | Vietnamese | Production | Decision |
|---|---|---|---|---|
| **Photon** (komoot public) — current | designed for search-as-you-type, fair use | good (OSM names, accents) | public instance: demo only; self-host for production | used via backend proxy, **search on Enter/button only** |
| Nominatim public | **no** autocomplete (policy), ≤ 1 req/s | good | public: no; self-host: yes | not used client-side (as required) |
| Pelias | yes (self-host) | depends on imported data | yes, heavier to run | option for large scale |
| Self-hosted Photon / Nominatim | yes | good | yes | recommended production path |

## Routing

| Option | Car | Bike | Foot | Motorbike | Production |
|---|---|---|---|---|---|
| **OSRM** demo `router.project-osrm.org` — current car | ✓ | – | – | – | no (demo) |
| **FOSSGIS OSRM** `routing.openstreetmap.de/routed-{car,bike,foot}` — current bike/foot | ✓ | ✓ | ✓ | – | no (fair use) |
| Self-hosted OSRM (one instance per profile) | ✓ | ✓ | ✓ | custom Lua profile possible | yes |
| Valhalla (self-host) | ✓ | ✓ | ✓ | ✓ (`motor_scooter`/`motorcycle` costing) | yes — best fit if motorbike is required |
| GraphHopper | ✓ | ✓ | ✓ | scooter (paid API / self-host) | yes (API is paid) |
| OpenRouteService API | ✓ | ✓ | ✓ | – | free key with quotas; key must stay server-side |

No paid API was enabled (not approved). Motorbike stays disabled until a provider that really supports it
(e.g. self-hosted Valhalla) is configured; it is never emulated with the car profile.
