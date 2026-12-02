# Movie & cinema data sources (covers MOVIE_DATA_SOURCES + CINEMA_DATA_SOURCES)

Pipeline (re-runnable):
`docs/research-raw/*.json` (public research, 2026-11-25) → `scripts/geocode_cinemas.py` (coordinates) → `scripts/build_seed.py`
→ `backend/src/main/resources/seed/*.json` → `PublicDataImporter` on startup or `POST /api/admin/import`. The importer upserts by slug and skips unchanged rows (SHA-256 checksum in `import_records`).

## Movies — 32 rows
| Group | Count | dataStatus | Source |
|---|---|---|---|
| Now showing | 8 | VERIFIED | Movie detail pages on lottecinemavn.com (title, genre, runtime, age rating, release date) |
| Coming soon | 24 | UNVERIFIED | Coming-soon list (title, release date only) |

- The synopses are short summaries written by the research agent, in English. No text was copied from the site.
- Director and cast are mostly empty because the site doesn't publish them.
- Trailer URLs: none have been verified, so the trailer button is disabled.
- Defaults for incomplete coming-soon rows: runtime 110 min and rating T13. They are placeholders required by the schema and are flagged UNVERIFIED. Coming-soon movies get no showtimes, so these values never reach a booking.
- Posters are generated colour placeholders, because the rights to the official artwork weren't established.

## Cinemas — 43 rows (VERIFIED addresses)
- Name, province and address come from the cinema detail pages, URL in `source_url`. Wards use the post-2025 administrative units; there are no districts.
- **Coordinates: 13 of 43 accepted, 30 left null.**
  - **Source:** Nominatim was unreachable from this machine; Photon (OpenStreetMap data, ODbL) was used.
  - **Acceptance rule:** the OSM object's name must contain "cinema" or "mart". It must also match the cinema's short name or its province. A coordinate shared by two cinemas is dropped as ambiguous.
  - **What was rejected:** the first, looser pass assigned one generic node to 12 cities, and Lotteria restaurants and a warehouse matched as well. All of these were removed.
  - **Approximate venues:** `coordStatus` OSM_HOST_VENUE means the point is the host Lotte Mart, not the auditorium itself.
- Cinemas without coordinates are still listed and can be booked. They show "Chưa cập nhật vị trí" and have no map pin.

## Simulated (SANDBOX source)
- **Halls:** 3 per cinema.
- **Seats:** A–G with a VIP block, plus 5 couple seats in row H.
- **Programming:** a deterministic subset of 60–90 % of now-showing movies per cinema (`DemoSeeder.programmed`).
- **Showtimes:** generated for the previous 3 days and the next 14 days.
- **Simulated values:** ticket prices, the F&B menu, promotions, vouchers, bookings and payments.
