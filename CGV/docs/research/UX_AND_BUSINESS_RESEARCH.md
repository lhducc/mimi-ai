# UX and business-rule research (reference: public pages of a large Vietnamese cinema chain)

Collected 2026-11-25 with Playwright (Chromium, 1440×900 and 390×844), read-only: no login, no form submission, no seat hold,
no payment, no private API. Static fetches of most pages return an empty body, so pages were rendered in a browser.
Screenshots in `screenshots/` are for local study only and must not be redistributed.

## Observed structure

| Area | Observation | How CGV uses it |
|---|---|---|
| Global nav | 4 groups: Movies (now showing / coming soon), Cinemas (all / special / 3D), Membership (account / benefits), Online services (group booking, e-gift, rules). Top bar: news & offers, my tickets, language, login. | Header nav: Phim · Rạp & bản đồ · Thành viên · Khuyến mãi · Bắp nước · Vé của tôi |
| Layout | Fixed-width ~960 px content, light background, Verdana body text | CGV keeps its own dark teal theme and 1200 px grid (no trade dress copied) |
| Movie list | 4-column grid; rank badge on top 3; poster, title, "Genre / Duration / Release" rows, buy-ticket button; separate coming-soon page | `/movies`: 4-column grid, position badge on first 3, same three metadata rows, "Mua vé" / "Chi tiết" |
| Cinemas | Grouped by 33 provinces/cities | CGV cinemas grouped by city with map + nearest search (fictional venues) |
| Special formats | 4DX, IMAX, Starium, Gold Class, L'amour, Sweetbox, Premium, ScreenX, Cine & Forêt, Cine & Living Room, Cine Suite | CGV halls: 2D / 3D / IMAX / PREMIUM (sandbox only) |
| Membership | 5 audiences (fan, regular, elite, VIP, VVIP); points 5 / 7 / 10 % of ticket spend and 3 / 4 / 5 % of F&B spend; 1 point = 1,000 VND, usable at checkout; birthday gift | 4 CGV tiers with the same *structure* (ticket % / F&B % / 1 pt = 1,000đ), own names and thresholds |
| Promotions | Chronological feed: bank/wallet partner offers, F&B combos, recurring day offers (a weekday discount, last Monday of month), student U22, birthday, proactive refunds | Vouchers: percent/fixed, weekday-only (`WEDNESDAY`), student ticket type, tier-gated voucher, refunds |

## Booking order adopted

Movie → cinema → date → showtime → (login) → seats → hold → ticket types → F&B → voucher / points → review → simulated payment → e-ticket.
Both movie-first (`/movies/:id`) and cinema-first (`/cinemas/:id`) entries lead to the same seat page.

## Not verified

Exact seat-map visuals, ticket-type names and prices, combo catalogue, tier thresholds and the complete checkout of the reference
site (these require an account or a transaction). CGV's versions are original designs and values.
