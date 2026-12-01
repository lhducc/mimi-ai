# Booking state machine

```
        hold: seats claimed, hold_expires_at = now + HOLD_MINUTES (default 5)
                         │
                         ▼
               ┌── PENDING_PAYMENT ───────────────┐
  pay SUCCESS  │        │ pay FAILED               │ expiry (sweep every 30 s, or lazily on next hold/pay)
               ▼        └─► stays pending, retry   ▼
           CONFIRMED                             EXPIRED  (seats released)
               │ admin cancel
               ▼
           CANCELLED ◄── customer cancel · pay CANCELLED · new hold on same showtime replaces the old one
```

- The seat claim is `booking_seats.active`; every transition out of PENDING/CONFIRMED clears it in the same transaction.
- CONFIRMED creates one ticket per seat (`tickets.booking_seat_id` UNIQUE, `ON CONFLICT DO NOTHING`).
- Payment FAILED keeps the hold so the user can retry inside the window; CANCELLED releases seats immediately.
- Customers cannot cancel CONFIRMED bookings in the demo; ADMIN can (tickets become CANCELLED).
- Expiry uses the database clock (`hold_expires_at <= now()`), never the browser countdown.
