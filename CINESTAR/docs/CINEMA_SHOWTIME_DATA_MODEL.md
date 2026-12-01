# Cinema & showtime data model

## Relationships (unchanged, verified)

```
cinemas 1─N halls 1─N showtimes N─1 movies
halls 1─N seats
showtimes 1─N ticket_prices (per seat type)
showtimes 1─N bookings 1─N booking_seats (seat_id → seats of the showtime's hall)
```

There is **no direct movie↔cinema table**. A movie is available at a cinema only through an
*eligible showtime* in one of that cinema's halls. This was already the schema; no new mapping was added.

### Eligible showtime (single definition)

`CinemaScheduleController.ELIGIBLE`:

```
s.published AND s.starts_at > now() AND h.active AND c.active AND m.status <> 'ARCHIVED'
```

The same rules are applied by `ShowtimeService.listPublic` (`/api/showtimes`), the public seat map
(`summary(id, false)` now also requires active cinema + hall) and `BookingService.hold`.

## Migration V6 (`V6__cinema_selection_fixtures.sql`)

- `demo_fixtures(name, applied_at)`: records which demo fixture version DemoSeeder applied.
- Inactive sandbox cinema `cinestar-vung-tau` (one hall, no seats, never listed).
- Indexes: `idx_halls_cinema(cinema_id)`, partial `idx_showtimes_published_start(starts_at) WHERE published`
  (existing: `idx_showtimes_hall_time`, `idx_showtimes_movie_time`).

## Queries (all one statement each, no N+1)

| Endpoint | Query shape |
|---|---|
| `GET /api/cinemas/overview` | cinemas ⟕ halls ⟕ eligible showtimes, `GROUP BY c.id`, `min(local date)` → `hasSchedule`, `nextShowDate` |
| `GET /api/cinemas/{id}/summary` | one row + correlated `min()` subquery; inactive cinema returned with `active=false, hasSchedule=false` |
| `GET /api/cinemas/{id}/movies?tab=now-showing\|special` | eligible showtimes of the cinema `GROUP BY m.id` with `count(*)` and `array_agg(DISTINCT local date)` → one row per movie |
| `GET /api/cinemas/{id}/movies?tab=coming-soon` | global `COMING_SOON` movies ⟕ eligible showtimes at this cinema → `scheduled` flag |
| `GET /api/movies/{id}/available-cinemas[?date=]` | eligible showtimes of the movie `GROUP BY c.id` |
| `GET /api/showtimes?cinemaId=&movieId=&date=` | existing; date range = `[date 00:00, date+1 00:00)` in Asia/Ho_Chi_Minh |

Local calendar dates use `(starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`, never UTC midnight.

## Booking validation

`POST /api/bookings/hold` accepts an optional `cinemaId`. The backend loads the showtime's
hall + cinema and rejects:

- unpublished / unknown showtime → 404
- `cinemaId` that is not the showtime's cinema → 400 `CINEMA_MISMATCH`
- inactive cinema or hall → 400 `CINEMA_UNAVAILABLE`
- started showtime → 400 `SHOWTIME_STARTED` (existing)
- seats not in the showtime's hall → rejected by the existing seat query

Seat exclusivity (`uq_booking_seats_live`) and the hold logic are unchanged.
