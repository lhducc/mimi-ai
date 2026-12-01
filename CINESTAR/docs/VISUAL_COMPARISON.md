# Visual comparison

Captured at 1670×1000, reduced motion, fonts loaded. Files in `qa/screenshots/`.

| | Reference | Local (CINESTAR) |
|---|---|---|
| Container | 1200 px | 1200 px |
| Header height | 133 px | 124 px (−9 px) |
| Body font | Josefin Sans | Josefin Sans |
| Hero | photo 420 px + gradient | original SVG 420 px + gradient (artwork differs on purpose) |
| Tabs | 4 equal, ~62 px, yellow active underline | same |
| Movie grid | 2 columns, poster ~313 px | 2 columns, poster 313 px |
| Showtime box | per-date group, STANDARD label, 4-col buttons | same structure |

Iterations:
1. First build: 1280 px container, full-bleed hero, date-chip row, single-column movie rows. Largest gaps.
2. Switched to 1200 px, in-container hero with art panel, 4-column tab bar, 2-column grid, per-date groups, Josefin Sans.
3. Header aligned to container edges; mobile seat-map overflow fixed.

No pixel-diff tool was run, so no pixel-perfect claim is made. Comparison is by measured geometry and side-by-side review.

Known differences: original artwork instead of photos/posters, CINESTAR logo, "DEMO / SANDBOX" badge, different second-row nav items,
no promotions block, header 9 px shorter.

Screens: `reference-desktop-1670.png`, `local-desktop-1670.png`, `local-desktop-seatmap.png`, `local-mobile-390.png`, `local-mobile-seatmap.png`.
