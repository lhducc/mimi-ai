# Seat concurrency

Guarantee: at most one live claim per (showtime, seat), enforced by PostgreSQL itself:

```sql
CREATE UNIQUE INDEX uq_booking_seats_live ON booking_seats(showtime_id, seat_id) WHERE active;
```

`BookingService.hold` runs in one transaction: validate seats (same hall, active, priced) → cancel the user's previous pending hold for
that showtime → expire stale holds on the requested seats → insert booking → insert `booking_seats`. If another transaction already
claimed a seat, the insert waits on the index until that transaction ends, then fails with a unique violation → HTTP 409
`SEAT_UNAVAILABLE`, and the whole transaction rolls back (no partial holds).

Payment and cancel lock the booking row (`SELECT … FOR UPDATE`), so duplicate callbacks run one after another; `payments.idempotency_key`
is UNIQUE. Ticket redeem is one conditional `UPDATE … WHERE status = 'VALID'`, so two scanners cannot both admit the same ticket.

Alternatives considered: row locks on per-showtime seat rows (more rows to manage), optimistic locking (retry storms under contention),
Redis locks (extra infrastructure, still needs DB truth). For a single PostgreSQL the partial unique index is the simplest correct option,
so Redis is not used.

Evidence: `BookingFlowIntegrationTest.concurrentHoldsOnSameSeatExactlyOneWins`. 8 threads race for one seat on real PostgreSQL:
exactly 1 succeeds, 7 receive `SEAT_UNAVAILABLE`, one active row remains.
