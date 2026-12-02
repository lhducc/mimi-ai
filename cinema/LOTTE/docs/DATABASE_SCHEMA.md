# Database schema

Migrations: `backend/src/main/resources/db/migration/V1__schema.sql` (schema) and `V2__demo_catalog.sql` (fictional cinemas, halls,
seats, movies, concessions). `DemoSeeder` adds demo users and a rolling 7-day schedule at startup.

| Table | Purpose / key constraints |
|---|---|
| users | email UNIQUE, BCrypt hash, role CHECK (CUSTOMER/STAFF/ADMIN). One role column instead of roles/user_roles: each account has exactly one role here |
| cinemas | slug UNIQUE, active |
| halls | FK cinema, UNIQUE (cinema_id, name), hall_type CHECK |
| seats | FK hall, UNIQUE (hall_id, row_label, seat_number), seat_type CHECK, active (blocked seats) |
| movies | status/age/duration CHECKs, `version` optimistic lock, poster_hue for generated artwork |
| showtimes | FK movie/hall, CHECK ends_at > starts_at, index (hall_id, starts_at), `version` |
| ticket_prices | UNIQUE (showtime_id, seat_type), price ≥ 0 |
| concessions | category CHECK, price ≥ 0, available |
| bookings | reference UNIQUE, status CHECK, hold_expires_at, totals (price snapshot), partial index on pending holds, `version` |
| booking_seats | type + price snapshot; **UNIQUE (showtime_id, seat_id) WHERE active** (`uq_booking_seats_live`) |
| booking_concessions | UNIQUE (booking_id, concession_id), quantity 1–20, unit_price snapshot |
| payments | idempotency_key UNIQUE, outcome CHECK |
| tickets | booking_seat_id UNIQUE (one ticket per seat claim), code UNIQUE, status CHECK, redeemed_at/by |
| audit_logs | actor, action, entity, details |

Hall overlap is checked in `ShowtimeService` while holding `SELECT … FOR UPDATE` on the hall row (15-minute turnaround). A btree_gist
exclusion constraint was not used because the extension is not guaranteed in the embedded binaries. Promotion tables were not built.
