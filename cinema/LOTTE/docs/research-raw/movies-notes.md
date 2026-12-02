# movies.json notes

- Collected 2026-11-25 from the public Movie-List (now showing + `?type=comingsoon`) and Movie-Detail-View pages. 8 NOW_SHOWING, 24 COMING_SOON (incl. "MẸ MÌN: GIAO KÈO VỚI QUỶ", 113 min, 27/11 from the homepage ranking, and the BTS live viewing, 195 min).
- `dataStatus: VERIFIED` means the title/date (and for now-showing: genre, runtime, rating, release date) were seen on the site that day. Fields that were not shown are `null`/empty — not invented.
- Director and cast are not displayed on the rendered detail pages. Cast names for some films come from character mentions in the official synopsis; the director for The Rope Curse 4 is named in its synopsis.
- `originalTitle` is filled only where the site states it (Rope Curse 4) or the Vietnamese title is an unambiguous localisation (Hunger Games: Sunrise on the Reaping, Dune: Part Two). The rest are null.
- Coming-soon detail pages were not opened (to keep requests light), so genre, runtime, rating and synopsis are null. List badges use Korean internal codes (전체/청불) that do not map reliably to P/K/T13/T16/T18, so ageRating is null.
- The synopses are short summaries in our own words, written in English.
- Genre labels are copied from the site (e.g. "Action/Adventure/SF"); "Kinh dị" is mapped to "Horror".
