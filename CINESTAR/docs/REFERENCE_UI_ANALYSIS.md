# Reference UI analysis

Source: the public cinema page given in the brief (cinema "Sinh Viên"), observed read-only on 2026-11-24 with Playwright
(viewport 1670×1000, reduced motion) and a static fetch. No login, no seat hold, no form submission, no private API inspected.
Capture: `qa/screenshots/reference-desktop-1670.png` (local comparison only, do not redistribute).

## Measurements (1670 px viewport)

| Element | Observed |
|---|---|
| Content width | ~1200 px (x 235→1435), centred |
| Header | 133 px: row 1 ~78 px (logo, 2 CTAs, search pill, login, VN); row 2 ~45 px (Chọn rạp, Lịch chiếu · right side: promotions/events/about links) |
| Body font | "Josefin Sans" (computed style); headings bold condensed uppercase |
| Hero | ~172 px; venue photo left (~420 px), violet→blue gradient right with cinema name (~44 px) and address with pin icon; inside the container |
| Tabs | 4 equal columns, ~62 px, dark violet bar; active = yellow text, 4 px yellow underline, lighter background |
| Section title | centred, ~44 px condensed uppercase |
| Movie grid | 2 columns; poster ~313×468 (2:3) + info column; title includes age rating |
| Metadata | icon rows: genres, duration, country, language, age-rating sentence (yellow icons) |
| Showtime groups | translucent violet bordered box per date, collapsible; sub-label STANDARD; 4-column grid of ~60×34 px outline buttons; past slots dimmed; "Xem thêm lịch chiếu" link |
| Colours (sampled visually) | navy ~#0b0d1f, violet ~#6b3fd4 → blue ~#3b52d6, CTA yellow ~#f6e04b |

## Interaction observations
- Header CTAs: "Đặt vé ngay" (yellow), "Đặt bắp nước" (violet).
- Showtime buttons lead to seat selection; not followed further, no hold created.
- Static HTML only contains header, hero and promotions; tabs and movie list render client-side.

## Unverified assumptions
- Exact hex values and heading font family (read from screenshots, not CSS source).
- The reference seat map, checkout and ticket pages were not exercised. CINESTAR's versions are original designs.
- Footer and promotions block were not reproduced.

## Target components (implemented)
AppHeader, MainNavigation, SearchBar, LanguageSelector (static VN badge), CinemaHero (+ original VenueArt SVG), CinemaTabs,
MovieShowtimeList, MoviePosterCard, MovieMetadata, ShowtimeDateGroup, ShowtimeButton, Footer.
Files: `frontend/src/components/Layout.tsx`, `frontend/src/pages/CinemaPage.tsx`.
