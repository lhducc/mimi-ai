# Architecture

```
Browser ──(Vite dev proxy /api, same origin)──► Spring Boot ──JDBC──► PostgreSQL (Flyway)
React Router + TanStack Query                    Spring Security (session cookie)
```

Backend (`com.sandbox.cinema`, package-by-feature):
- `auth` register/login/logout/me/profile · `user` entity + repository · `security` config, principal, rate limiter
- `movie`, `cinema` (cinema, hall, seat), `showtime` (showtimes, ticket prices, scheduling rules), `concession`
- `booking`: lifecycle, seat holds, demo payment, cancellation, expiry sweep (`BookingService`)
- `ticket`: my tickets, staff verify/redeem, today's showtimes · `admin`: stats from DB · `seed`: demo users + rolling 7-day schedule
- `common`: `ApiException`, global error handler, audit log, embedded-PostgreSQL profile

Choices: controllers stay thin and services own transactions. Read models with joins/aggregates use `JdbcTemplate`; simple CRUD uses JPA
entities. Entities are never returned; every endpoint returns a record DTO. Booking writes use explicit SQL so the concurrency rules map
directly onto PostgreSQL behaviour.

Frontend: `api/client.ts` (fetch wrapper + types), `auth/auth.tsx` (session query, `RequireAuth` with roles), `components/`
(layout, poster, badges, states), `pages/` (public, booking, admin, staff), `e2e/` Playwright specs. All movie/showtime/booking data comes
from the API; the only static figures are the default price legend on the "Bảng giá vé" tab.
