# Security audit (scope: LOTTE sandbox, local only)

| Check | Result |
|---|---|
| Frontend production dependencies (`npm audit --omit=dev`) | 0 vulnerabilities |
| Secrets in code or config | None. `.env` is git-ignored and `.env.example` uses placeholders. Demo passwords are documented, BCrypt(12)-hashed and local only |
| Separation from NEMA | Own cookie `LOTTE_SANDBOX_SESSION`, own embedded DB dir/port (`.lotte-pgdata`, 54330), own compose DB/user/volume/port (5434). NEMA files were only read |
| Authorization | `/api/admin/**` requires ADMIN, `/api/staff/**` requires STAFF or ADMIN. Bookings return 404 to non-owners. Covered by tests (`roleChecks`, e2e "customer is forbidden") |
| Session / CSRF | HttpOnly + SameSite=Strict cookie and JSON-only API (inherited from NEMA; reasoning in its security notes). Login/register rate limit is still on |
| Payment safety | No card fields exist. The payment simulator is idempotent (Idempotency-Key, unique index). Refunds are simulated with one REFUNDED row per booking. Tickets say "DEMO TICKET — NOT VALID FOR CINEMA ADMISSION" |
| Concurrency | Partial unique index `uq_booking_seats_live` prevents double-selling a seat. Voucher redemption locks the voucher row (`FOR UPDATE`) |
| GPS privacy | The user's position is never stored or logged (no log statement contains coordinates). It is sent only to the backend geo proxy for distance and routing |
| Impersonation | Sandbox banner on every page, text wordmark (no official logo), footer disclaimer, no real login or OTP |
| Third-party skills | None installed, so no third-party code was executed |

Not covered: backend dependency CVE scan (no OWASP plugin configured) and penetration testing.
