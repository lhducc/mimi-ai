# UI study: a showtime-aggregator site (moveek.com), and what CGV took from it

Read on 2026-11-25 from the public home page and the area-showtimes page (Playwright, 1366×900 and 390×844), read only.
No markup, CSS, images, logo or text were copied. CGV keeps its own colours, fonts, logo and wording; only general
layout patterns were adopted.

## Observations

| Area | What the site does | Why it works |
|---|---|---|
| Base | Light grey page (`#f9fafb`), near-black text (`#111827`), Be Vietnam Pro 16 px; dark header | High contrast for dense lists; one sans family keeps Vietnamese diacritics even |
| Hero | Full-width backdrop of the featured title, poster left, 60 px / 800 title, age badge + runtime + genres on one line, two actions (buy / trailer); a **vertical rail of the next 4 titles** on the right | The rail shows what else is featured without waiting for the carousel |
| "Starting soon near you" | 2×4 grid of compact cards: **start time + countdown**, title, cinema; filter "near me" / "all shows" | Answers "what can I still catch" in one glance |
| Movie lists | Poster grid ~176×264 px, 6–8 per row, title + date below, no extra decoration | Dense, scannable |
| Area showtimes | Title + **province picker** in a dark band; **master–detail**: left column = cinemas in the province with chain logo, ward and **"next HH:MM"**, filters "all chains" + "format" + locate; right column = date tabs and the chosen cinema's schedule | No page change between cinemas; the next show time ranks cinemas without opening them |
| Navigation | Buy ticket, Movies (now / soon / by month / Vietnamese), Cinemas, News, Community | Browsing by month is a first-class entry |

## Applied in CGV

- **Home** (`src/pages/HomePage.tsx`): featured carousel with a blurred poster backdrop and a thumbnail rail (desktop),
  **"Suất sắp chiếu"** (soonest 8 bookable shows with a countdown; falls back to tomorrow late at night),
  now-showing grid 8 per row on desktop, **coming soon grouped by release month**.
- **Showtimes** (`/showtimes`, `src/pages/ShowtimesPage.tsx`): province picker in a dark band; master–detail with
  cinemas + "Tiếp HH:MM", filters **by movie** and **by format**, date tabs, times grouped by format. Opens tomorrow when
  today has no bookable show left. On mobile the list stacks above the schedule.
- **Movie page**: poster backdrop header with buy / trailer actions.
- Small poster thumbnails hide their badges (`<Poster bare />`); real posters no longer get the title drawn over them.

## Not adopted

- Chain filter: every CGV venue comes from one chain's public list, so a chain filter would have one option.
- Ratings, "interested" counts, news, reviews, community: CGV has no such data; inventing it would be misleading.
