# Security notes

- Passwords: BCrypt cost 12. Login invalidates the old session and creates a new one (fixation protection).
  Cookie `LOTTE_SANDBOX_SESSION`: HttpOnly, SameSite=Strict, 8 h.
- CSRF: Spring CSRF tokens are off. Protection relies on SameSite=Strict, JSON-only bodies and a CORS allow-list (credentials only for
  configured origins). If the app is ever served cross-site, re-enable `CookieCsrfTokenRepository`.
- Authorization: URL rules (`/api/admin/**` ADMIN, `/api/staff/**` STAFF or ADMIN) plus ownership checks in services. Other users'
  bookings return 404 so IDs cannot be probed.
- Validation: Jakarta Validation on request DTOs; all SQL is parameterised.
- Rate limit: 20 requests/min/IP on login, register and ticket verify (in-memory, single node).
- Ticket QR: random 144-bit code, no personal data; status always checked server-side; redeem is atomic.
- Errors: generic 500 message to clients; details only in the server log. No secrets in source; demo passwords are documented test values.
- No file uploads (posters are generated artwork). Audit log covers admin changes, holds, payments and redemptions.
- Not production-hardened: no HTTPS setup, no account lockout, no email verification, rate limiter is in-memory.
