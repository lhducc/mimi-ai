# API contracts

JSON everywhere. Errors: `{ timestamp, status, code, message, fields? }`.

| Method & path | Access | Notes |
|---|---|---|
| POST /api/auth/register, /api/auth/login, /api/auth/logout | public | session cookie `LOTTE_SANDBOX_SESSION` (HttpOnly, SameSite=Strict) |
| GET /api/auth/me | public | 204 when signed out |
| PATCH /api/me/profile | user | fullName, phone |
| GET /api/movies?status=&q=, /api/movies/{id} | public | |
| GET /api/cinemas, /api/cinemas/{id} | public | |
| GET /api/showtimes?movieId=&cinemaId=&date=YYYY-MM-DD, /{id}, /{id}/seats | public | seat state AVAILABLE/HELD/BOOKED/BLOCKED + `mine` |
| GET /api/concessions | public | |
| POST /api/bookings/hold `{showtimeId, seatIds[]}` | user | 201, or 409 SEAT_UNAVAILABLE |
| GET /api/bookings/{id} | owner, staff, admin | 404 for anyone else |
| PUT /api/bookings/{id}/concessions `{items:[{concessionId, quantity}]}` | owner | pending only |
| POST /api/bookings/{id}/cancel | owner (pending), admin | |
| POST /api/demo-payments/{bookingId}/simulate `{outcome}` + header `Idempotency-Key` | owner | SUCCESS / FAILED / CANCELLED. LOCAL DEMO |
| GET /api/my/bookings, /api/my/tickets, /api/tickets/{id} | user | own data only |
| POST /api/staff/tickets/verify, /api/staff/tickets/redeem `{code}` | staff, admin | VALID, REDEEMED, ALREADY_USED, CANCELLED, EXPIRED, NOT_FOUND |
| GET /api/staff/bookings/{reference}, /api/staff/showtimes/today | staff, admin | |
| GET /api/admin/stats | admin | live DB aggregates |
| /api/admin/movies: GET, POST, PUT /{id}, DELETE /{id} | admin | delete archives a movie that has showtimes |
| /api/admin/cinemas: GET, POST, PUT /{id} | admin | |
| /api/admin/halls: GET, POST, PUT /{id}; GET /{id}/seats; PUT /api/admin/seats/{id} | admin | hall POST generates rows, VIP rows, couple seats |
| /api/admin/showtimes: GET ?from&to, POST, PUT /{id}, DELETE /{id}; GET/PUT /{id}/prices; GET /{id}/seats | admin | 409 HALL_OVERLAP, 400 PAST_SHOWTIME |
| /api/admin/concessions: GET, POST, PUT /{id} | admin | |
| GET /api/admin/bookings?status=&q=, POST /api/admin/bookings/{id}/cancel | admin | |
