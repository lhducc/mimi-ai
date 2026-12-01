# LOTTE Cinema Vietnam – public website audit

Source: https://www.lottecinemavn.com/ (redirects to `/LCHS/index.aspx`). Visited 2026-11-25 via built-in browser, public pages only, no login.
Research sandbox only – not affiliated with LOTTE Cinema.

## Tech / layout notes
- ASP.NET WebForms site (`.aspx`, `__doPostBack`), fixed-width desktop layout (~980px content column), jQuery-driven carousels.
- Several content blocks (movie detail, cinema address, schedules) are rendered client-side after load; raw HTML fetch does not contain them.
- Korean internal labels leak into UI markup (e.g. rating badge text `전체` / `청불` before movie titles in lists).

## Utility bar (top)
Lotte Cinema APP (QR popup) · Facebook · Đăng nhập · Thẻ thành viên · Hỗ trợ khách hàng · ENGLISH

## Main navigation (GNB) with submenus
| Menu | Submenu / target |
|---|---|
| MUA VÉ | Mua vé xem phim `/LCHS/Contents/ticketing/ticketing.aspx`; Lịch chiếu phim `/LCHS/Contents/ticketing/movie-schedule.aspx` |
| MOVIE TALK | Phim hot tại rạp `/LCHS/Contents/Movie/Movie-List.aspx` |
| RẠP CHIẾU PHIM | Mega menu grouped by region (TPHCM, Hà Nội, ĐB Sông Hồng, Đông Bắc/Tây Bắc, Bắc Miền Trung, Nam Miền Trung, Đông Nam Bộ, Tây Nam Bộ) → `/LCHS/Contents/Cinema/Cinema-Detail.aspx?divisionCode=1&detailDivisionCode={region}&cinemaID={id}` |
| TIN MỚI & ƯU ĐÃI | `/LCHS/Contents/Event/event-list.aspx` |
| SHOP | `/LCHS/Contents/Cinema-Mall/Canteen.aspx` |
| L-CORN | `/LCHS/Contents/Cinema-Mall/LCorn.aspx` |
| QUẢNG CÁO & THUÊ RẠP | `/LCHS/Contents/cinema-mall/contact.aspx` |

Membership: "Thẻ thành viên" → JS `goToMembershipMenu(0,4,1)`; policy `/LCHS/Contents/Etc/member-clause.aspx`.
Customer center: JS `goCustomerCenterMenu('0')`.

## Key page URLs
- Movie list (now showing): `/LCHS/Contents/Movie/Movie-List.aspx` ; coming soon: `?type=comingsoon` ; tab "L-IVE ON" (live viewing/events)
- Movie detail: `/LCHS/Contents/Movie/Movie-Detail-View.aspx?movie={id}`
- Cinema detail: `/LCHS/Contents/Cinema/Cinema-Detail.aspx?...&cinemaID={id}` (no separate list page; list lives in mega menu)
- Promotions/news: `/LCHS/Contents/Event/event-list.aspx`
- Ticket pricing: "Bảng Giá Vé" button on each cinema detail page (per-cinema price table popup/image) – prices not recorded.
- Legal: member-clause, individual-infomation-handling-policy, terms-of-use (`/LCHS/Contents/Etc/...`)

## Homepage sections (top → bottom)
1. Optional full-width ad banner (`.ad-banner.full_banner`) + side ad plotting.
2. Header (~180px tall incl. utility bar + logo + GNB).
3. Key visual slider `.mKeyVi` (~665px tall): large trailer/key-art slides 1115×645 images, Play buttons, prev/next. Overlaid "Đặt vé trước" box-office ranking list (rank, rating badge, title, runtime, release date) + red CTA "Mua vé ngay".
4. Poster carousel `.slidePoster.posterMovies` (~274px tall): posters 188×274 with hover "Đặt vé" / "Chi tiết".
5. Event block `.eventBxMain` (~885px): EVENT tiles + "Thông báo" (notices) with MORE.
6. Online shop slider (`#cinemashop-area`, hidden/empty at time of visit) – "View detail" → shop.aspx.
7. Shortcut banners `.bnShortcuts` (~148px).
8. Footer (~1042px incl. app/social links YouTube/Facebook/TikTok, gov registration badge, company info, hotline (028) 3775 2524).

## Movie list page
Tabs: Phim đang chiếu / Phim sắp chiếu / L-IVE ON. Grid of poster cards: rank number, rating badge, title, runtime "xxxPhút", release date; coming soon shows "N - NGÀY NỮA" countdown and "Chưa mở" (booking not open). "Thêm" (load more) button.

## Movie detail page
Prev/next movie, "Đặt vé" button, title, user score (Xếp hạng x.x), age rating `[Trong nước] (T16) Trên 16 tuổi`, release date, basic info (genre, country, runtime), format (2D, Normal, sound, subtitle/dub), synopsis (Tóm tắt), audience stats by age and gender (bar charts), rating & review form (login required), photo/video upload, comment list. Director/cast were NOT displayed in the rendered page.

## Cinema detail page
Name, "Thêm rạp vào My Cinema", "Bảng Giá Vé" button, address, total screens and seats (e.g. Cantavil: 8 rooms, 1,043 seats), tabs: Lịch chiếu phim (date strip ~6 weeks + movie filter), Vị trí của rạp (map), Hướng dẫn đi tới rạp, Tiện ích đi kèm.

## Public booking flow (observed structure; stopped before login/payment)
1. Mua vé → ticketing.aspx: choose cinema (region → cinema), date, movie, showtime.
2. Seat selection (requires login on site to proceed – not entered).
3. Food/combo, discount/member points, payment – not visited.
Home quick-booking modal exposes "Trở lại" / "Bước tiếp theo" step buttons.

## Interactions
Hover mega menu, key-visual autoplay slider with trailer play, poster carousel prev/next with hover overlay, tabbed lists with "Thêm" load-more, app QR popup.

## Screenshots
Not saved (tool cannot write image files to disk); described above.
