# Cinema location — business flow

```
/cinemas (Tìm rạp chiếu phim)
  ├─ search box (debounced 300 ms → ?search=)   city ?city=   movie ?movieId=   "Có lịch chiếu" ?showtimes=1
  ├─ "Vị trí của tôi"  → browser asks permission (only on this click, getCurrentPosition once, no watch)
  │     granted  → user marker + accuracy circle → /api/cinemas/nearby (radius ?radius=5|10|20|50)
  │                 → list sorted by distance, "Gần nhất" badge on the first (NOT auto-selected)
  │     denied / timeout / unavailable / unsupported / non-HTTPS → message, manual search still works
  ├─ card click ⇄ marker click  (?cinemaId=, map flies to it, card highlighted, popup on desktop)
  ├─ "Chỉ đường" → needs position (asks if missing) → OSRM route → polyline, distance + time by car,
  │     "Xoá tuyến đường", "Mở trên OpenStreetMap"; on failure: message + OSM link
  └─ "Xem lịch chiếu" → /cinemas/:id → date → time → /showtimes/:id/seats?cinema=:id → hold → pay
```

- Desktop (≥1024 px): list 38 % (scrolls on its own) | map 62 %, both in view without page scrolling.
- Mobile: "Danh sách" / "Bản đồ" switch (?view=map). Picking a marker shows the cinema as a bottom sheet
  (≤ 45 % of the map); only one layout and one map instance are mounted.
- URL keeps `search, city, movieId, radius, view, cinemaId, showtimes`; refresh/back/forward restore them.
  The GPS position is never in the URL.
- Inactive cinemas never appear; cinemas without coordinates appear in the list with "Chưa cập nhật vị trí"
  but get no marker and are excluded from distance search.

Other screens

- **Header selector**: "◎ Tìm rạp gần tôi" (opens `/cinemas?near=1`, which asks for location once) and
  "Xem tất cả trên bản đồ". When a position is known in this tab, the list shows and sorts by distance.
- **Cinema detail**: real mini map (OSM) instead of the illustration when coordinates exist, full address,
  "Sao chép địa chỉ", "Chỉ đường" (finder with `route=1`), "Xem trên OpenStreetMap". Hero height ~190 px so
  showtimes stay near the top.
- **Movie detail (movie-first)**: still only cinemas with real showtimes; optional "Sắp xếp theo rạp gần tôi"
  and "Xem rạp trên bản đồ"; link to the finder pre-filtered with `movieId`.
- **Seat selection**: shows cinema name + address; `CINEMA_MISMATCH`, `CINEMA_UNAVAILABLE` and seat-hold logic
  unchanged.
- **Admin → Rạp**: address, ward, city, lat/lng inputs, click-to-place and draggable marker preview, source,
  "Đã kiểm tra vị trí" (cleared automatically when the point moves), last update time.

Resilience

- The map is lazy-loaded and wrapped in an error boundary; if tiles fail a banner says the map is unavailable
  and the list/booking keeps working (tested).
- Stale requests are aborted (react-query `AbortSignal`, routing `AbortController` + 12 s timeout).
