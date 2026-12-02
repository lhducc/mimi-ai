# Cinema selection — business flow

## Rules

- A cinema shows a movie **only if** it has an eligible showtime there (see `CINEMA_SHOWTIME_DATA_MODEL.md`).
  `movies.status = NOW_SHOWING` alone never puts a movie on a cinema page.
- **Phim đang chiếu**: movies (not `SPECIAL`) with eligible showtimes at the cinema; one card per movie,
  showtimes for the selected local date grouped by hall type.
- **Phim sắp chiếu**: the backend has no cinema-specific pre-sale schedule, so this tab shows the global
  `COMING_SOON` catalog with the note "Phim sắp ra mắt trên toàn hệ thống" and a per-card label
  "Chưa có lịch chiếu tại rạp này" (or "Đã có suất tại rạp này" if a real showtime exists). No booking from this tab.
- **Suất chiếu đặc biệt**: movies with `status = SPECIAL` that have eligible showtimes at the cinema. Empty state otherwise.
- **Bảng giá vé**: base price table plus the real standard-price range of this cinema's upcoming showtimes.
  The binding price is the per-showtime `ticket_prices`, locked at hold time.

## Frontend state flow

```
URL /cinemas/:id?tab=dang-chieu|sap-chieu|dac-biet|gia-ve&date=YYYY-MM-DD&movie=:movieId
        │  (authoritative; survives refresh, back/forward)
        ├─ ['cinema', id]            GET /api/cinemas/:id/summary          → hero / inactive state
        ├─ ['cinema-movies', id, tab] GET /api/cinemas/:id/movies?tab=     → movie list + available dates
        └─ ['showtimes','cinema',id,date] GET /api/showtimes?cinemaId&date → buttons for that date
```

- Query keys include the cinema id; react-query passes an `AbortSignal`, so a slow response for the previous
  cinema is cancelled and can never render under the new one. The page is keyed by cinema id, so stale cards
  are removed immediately and a skeleton is shown.
- Header `CinemaSelector`: listbox from `/api/cinemas/overview` with search (more than 5 cinemas), arrow/Home/End/
  Enter/Escape, outside click closes, selected item highlighted, badge "Có lịch chiếu"/"Chưa có lịch" from real data.
  The last chosen cinema is remembered in `localStorage` (`cinestar.cinema`) only to pre-select the home page.
- Home `/` shows the remembered cinema, else the first cinema with a schedule.

## Flows

- **A. Cinema → movie → showtime → seats**: selector or `/cinemas` → date chip → time button
  `/showtimes/:id/seats?cinema=:cinemaId`.
- **B. Movie → cinema → showtime → seats**: `/movies/:id` lists only cinemas from
  `/api/movies/:id/available-cinemas`; cinemas without showtimes are omitted (count shown). Picking a time goes to
  the same seat URL. "Xem tại trang rạp" opens `/cinemas/:cid?movie=:id&date=…`.
- The seat page sends `cinemaId` from the URL with the hold; the backend rejects a mismatch and the page warns
  if the showtime belongs to a different cinema. Past or sold-out times are rendered disabled ("Hết vé").

## Empty / error states

| Case | Where | Text | Actions |
|---|---|---|---|
| A — no bookable movies | cinema, Đang chiếu | Rạp hiện chưa có lịch chiếu khả dụng. | Chọn rạp khác, Xem tất cả phim |
| B — none on selected date | cinema date chips | Không có suất chiếu vào ngày đã chọn. | Xem ngày có suất gần nhất, Chọn rạp khác |
| C — movie not at cinema | `/cinemas/:id?movie=` | Phim này hiện chưa có suất chiếu tại rạp đã chọn. | Xem rạp đang chiếu phim này, Chọn rạp khác |
| D — request failed | any list | Không thể tải lịch chiếu. Vui lòng thử lại. | Thử lại |
| E — inactive cinema | `/cinemas/:id` | Rạp đang tạm ngưng hoạt động | Chọn rạp khác, Xem tất cả phim |

Errors are rendered separately from empty lists.

## Demo fixture scenarios (`DemoSeeder.LINEUP`, fixture `cinema-lineup-v2`)

| Cinema | Scenario |
|---|---|
| CINESTAR Campus | 8 movies; only cinema with "Tiệm Bánh Nửa Đêm" |
| CINESTAR Riverside | 6 movies, overlaps Campus at different times |
| CINESTAR Quang Trung | 5 movies |
| CINESTAR Thủ Đức | 1 movie ("Đường Đua Sao Băng"); first show tomorrow is sold out (booking `SX…`) |
| CINESTAR Hai Bà Trưng | 4 movies, no screenings on every third calendar day |
| CINESTAR Đà Nẵng | 4 movies |
| CINESTAR Cần Thơ | no screenings |
| CINESTAR Vũng Tàu | inactive, not listed |

On first start with a new fixture version, DemoSeeder removes **upcoming** showtimes that carry no user-created
booking (only fixture references `SD/SE/SX` + 6 digits) and rebuilds them per lineup; showtimes with real
bookings and all past data are kept. Today is continued after the shows already played.
