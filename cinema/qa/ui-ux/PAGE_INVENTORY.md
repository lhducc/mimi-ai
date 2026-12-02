# Danh Mục Trang & Thành Phần (Page Inventory)

Tổng cộng **77 tuyến (routes)** đã được phát hiện và kiểm thử trực tiếp bằng Playwright trên cả 3 ứng dụng rạp phim.

## LOTTE Cinema (`http://localhost:5183`) — 33 routes

| Key | Đường dẫn | Vai trò | Số viewport kiểm thử | Ảnh Before/After |
|---|---|---|---|---|
| `home` | `/` | public | 8 (Full 8-VP) | `lotte_home_1440x900.png`, `lotte_home_390x844.png` |
| `cinemas` | `/cinemas` | public | 8 (Full 8-VP) | `lotte_cinemas_1440x900.png`, `lotte_cinemas_390x844.png` |
| `cinema-detail` | `/cinemas/1` | public | 2 (Desktop + Mobile) | `lotte_cinema-detail_1440x900.png`, `lotte_cinema-detail_390x844.png` |
| `movies` | `/movies` | public | 8 (Full 8-VP) | `lotte_movies_1440x900.png`, `lotte_movies_390x844.png` |
| `movies-now` | `/movies/now-showing` | public | 2 (Desktop + Mobile) | `lotte_movies-now_1440x900.png`, `lotte_movies-now_390x844.png` |
| `movies-soon` | `/movies/coming-soon` | public | 2 (Desktop + Mobile) | `lotte_movies-soon_1440x900.png`, `lotte_movies-soon_390x844.png` |
| `movie-detail` | `/movies/chien-bao` | public | 2 (Desktop + Mobile) | `lotte_movie-detail_1440x900.png`, `lotte_movie-detail_390x844.png` |
| `promotions` | `/promotions` | public | 2 (Desktop + Mobile) | `lotte_promotions_1440x900.png`, `lotte_promotions_390x844.png` |
| `promotion-detail` | `/promotions/thanh-vien-moi` | public | 2 (Desktop + Mobile) | `lotte_promotion-detail_1440x900.png`, `lotte_promotion-detail_390x844.png` |
| `membership` | `/membership` | public | 2 (Desktop + Mobile) | `lotte_membership_1440x900.png`, `lotte_membership_390x844.png` |
| `concessions` | `/concessions` | public | 2 (Desktop + Mobile) | `lotte_concessions_1440x900.png`, `lotte_concessions_390x844.png` |
| `booking-start` | `/booking` | public | 2 (Desktop + Mobile) | `lotte_booking-start_1440x900.png`, `lotte_booking-start_390x844.png` |
| `login` | `/login` | public | 8 (Full 8-VP) | `lotte_login_1440x900.png`, `lotte_login_390x844.png` |
| `register` | `/register` | public | 2 (Desktop + Mobile) | `lotte_register_1440x900.png`, `lotte_register_390x844.png` |
| `profile` | `/profile` | customer | 2 (Desktop + Mobile) | `lotte_profile_1440x900.png`, `lotte_profile_390x844.png` |
| `my-tickets` | `/my-tickets` | customer | 2 (Desktop + Mobile) | `lotte_my-tickets_1440x900.png`, `lotte_my-tickets_390x844.png` |
| `staff-tickets` | `/staff/tickets` | staff | 2 (Desktop + Mobile) | `lotte_staff-tickets_1440x900.png`, `lotte_staff-tickets_390x844.png` |
| `admin-dashboard` | `/admin` | admin | 8 (Full 8-VP) | `lotte_admin-dashboard_1440x900.png`, `lotte_admin-dashboard_390x844.png` |
| `admin-movies` | `/admin/movies` | admin | 2 (Desktop + Mobile) | `lotte_admin-movies_1440x900.png`, `lotte_admin-movies_390x844.png` |
| `admin-cinemas` | `/admin/cinemas` | admin | 2 (Desktop + Mobile) | `lotte_admin-cinemas_1440x900.png`, `lotte_admin-cinemas_390x844.png` |
| `admin-halls` | `/admin/halls` | admin | 2 (Desktop + Mobile) | `lotte_admin-halls_1440x900.png`, `lotte_admin-halls_390x844.png` |
| `admin-showtimes` | `/admin/showtimes` | admin | 2 (Desktop + Mobile) | `lotte_admin-showtimes_1440x900.png`, `lotte_admin-showtimes_390x844.png` |
| `admin-pricing` | `/admin/pricing` | admin | 2 (Desktop + Mobile) | `lotte_admin-pricing_1440x900.png`, `lotte_admin-pricing_390x844.png` |
| `admin-concessions` | `/admin/concessions` | admin | 2 (Desktop + Mobile) | `lotte_admin-concessions_1440x900.png`, `lotte_admin-concessions_390x844.png` |
| `admin-bookings` | `/admin/bookings` | admin | 2 (Desktop + Mobile) | `lotte_admin-bookings_1440x900.png`, `lotte_admin-bookings_390x844.png` |
| `admin-payments` | `/admin/payments` | admin | 2 (Desktop + Mobile) | `lotte_admin-payments_1440x900.png`, `lotte_admin-payments_390x844.png` |
| `admin-tickets` | `/admin/tickets` | admin | 2 (Desktop + Mobile) | `lotte_admin-tickets_1440x900.png`, `lotte_admin-tickets_390x844.png` |
| `admin-promotions` | `/admin/promotions` | admin | 2 (Desktop + Mobile) | `lotte_admin-promotions_1440x900.png`, `lotte_admin-promotions_390x844.png` |
| `admin-vouchers` | `/admin/vouchers` | admin | 2 (Desktop + Mobile) | `lotte_admin-vouchers_1440x900.png`, `lotte_admin-vouchers_390x844.png` |
| `admin-users` | `/admin/users` | admin | 2 (Desktop + Mobile) | `lotte_admin-users_1440x900.png`, `lotte_admin-users_390x844.png` |
| `admin-reports` | `/admin/reports` | admin | 2 (Desktop + Mobile) | `lotte_admin-reports_1440x900.png`, `lotte_admin-reports_390x844.png` |
| `admin-audit` | `/admin/audit` | admin | 2 (Desktop + Mobile) | `lotte_admin-audit_1440x900.png`, `lotte_admin-audit_390x844.png` |
| `not-found` | `/this-route-does-not-exist` | public | 2 (Desktop + Mobile) | `lotte_not-found_1440x900.png`, `lotte_not-found_390x844.png` |

## LUMIO Cinema (`http://localhost:5181`) — 24 routes

| Key | Đường dẫn | Vai trò | Số viewport kiểm thử | Ảnh Before/After |
|---|---|---|---|---|
| `home` | `/` | public | 8 (Full 8-VP) | `lumio_home_1440x900.png`, `lumio_home_390x844.png` |
| `showtimes` | `/showtimes` | public | 2 (Desktop + Mobile) | `lumio_showtimes_1440x900.png`, `lumio_showtimes_390x844.png` |
| `cinemas` | `/cinemas` | public | 8 (Full 8-VP) | `lumio_cinemas_1440x900.png`, `lumio_cinemas_390x844.png` |
| `cinema-detail` | `/cinemas/9` | public | 2 (Desktop + Mobile) | `lumio_cinema-detail_1440x900.png`, `lumio_cinema-detail_390x844.png` |
| `movies` | `/movies` | public | 8 (Full 8-VP) | `lumio_movies_1440x900.png`, `lumio_movies_390x844.png` |
| `movie-detail` | `/movies/77` | public | 2 (Desktop + Mobile) | `lumio_movie-detail_1440x900.png`, `lumio_movie-detail_390x844.png` |
| `concessions` | `/concessions` | public | 2 (Desktop + Mobile) | `lumio_concessions_1440x900.png`, `lumio_concessions_390x844.png` |
| `login` | `/login` | public | 8 (Full 8-VP) | `lumio_login_1440x900.png`, `lumio_login_390x844.png` |
| `register` | `/register` | public | 2 (Desktop + Mobile) | `lumio_register_1440x900.png`, `lumio_register_390x844.png` |
| `my-tickets` | `/my-tickets` | customer | 2 (Desktop + Mobile) | `lumio_my-tickets_1440x900.png`, `lumio_my-tickets_390x844.png` |
| `membership` | `/membership` | customer | 2 (Desktop + Mobile) | `lumio_membership_1440x900.png`, `lumio_membership_390x844.png` |
| `promotions` | `/promotions` | public | 2 (Desktop + Mobile) | `lumio_promotions_1440x900.png`, `lumio_promotions_390x844.png` |
| `profile` | `/profile` | customer | 2 (Desktop + Mobile) | `lumio_profile_1440x900.png`, `lumio_profile_390x844.png` |
| `staff-tickets` | `/staff/tickets` | staff | 2 (Desktop + Mobile) | `lumio_staff-tickets_1440x900.png`, `lumio_staff-tickets_390x844.png` |
| `admin-dashboard` | `/admin` | admin | 8 (Full 8-VP) | `lumio_admin-dashboard_1440x900.png`, `lumio_admin-dashboard_390x844.png` |
| `admin-movies` | `/admin/movies` | admin | 2 (Desktop + Mobile) | `lumio_admin-movies_1440x900.png`, `lumio_admin-movies_390x844.png` |
| `admin-cinemas` | `/admin/cinemas` | admin | 2 (Desktop + Mobile) | `lumio_admin-cinemas_1440x900.png`, `lumio_admin-cinemas_390x844.png` |
| `admin-halls` | `/admin/halls` | admin | 2 (Desktop + Mobile) | `lumio_admin-halls_1440x900.png`, `lumio_admin-halls_390x844.png` |
| `admin-showtimes` | `/admin/showtimes` | admin | 2 (Desktop + Mobile) | `lumio_admin-showtimes_1440x900.png`, `lumio_admin-showtimes_390x844.png` |
| `admin-pricing` | `/admin/pricing` | admin | 2 (Desktop + Mobile) | `lumio_admin-pricing_1440x900.png`, `lumio_admin-pricing_390x844.png` |
| `admin-concessions` | `/admin/concessions` | admin | 2 (Desktop + Mobile) | `lumio_admin-concessions_1440x900.png`, `lumio_admin-concessions_390x844.png` |
| `admin-bookings` | `/admin/bookings` | admin | 2 (Desktop + Mobile) | `lumio_admin-bookings_1440x900.png`, `lumio_admin-bookings_390x844.png` |
| `admin-vouchers` | `/admin/vouchers` | admin | 2 (Desktop + Mobile) | `lumio_admin-vouchers_1440x900.png`, `lumio_admin-vouchers_390x844.png` |
| `not-found` | `/this-route-does-not-exist` | public | 2 (Desktop + Mobile) | `lumio_not-found_1440x900.png`, `lumio_not-found_390x844.png` |

## NEMA Cinema (`http://localhost:5173`) — 20 routes

| Key | Đường dẫn | Vai trò | Số viewport kiểm thử | Ảnh Before/After |
|---|---|---|---|---|
| `home` | `/` | public | 8 (Full 8-VP) | `nema_home_1440x900.png`, `nema_home_390x844.png` |
| `cinemas` | `/cinemas` | public | 8 (Full 8-VP) | `nema_cinemas_1440x900.png`, `nema_cinemas_390x844.png` |
| `cinema-detail` | `/cinemas/9` | public | 2 (Desktop + Mobile) | `nema_cinema-detail_1440x900.png`, `nema_cinema-detail_390x844.png` |
| `movies` | `/movies` | public | 8 (Full 8-VP) | `nema_movies_1440x900.png`, `nema_movies_390x844.png` |
| `movie-detail` | `/movies/106` | public | 2 (Desktop + Mobile) | `nema_movie-detail_1440x900.png`, `nema_movie-detail_390x844.png` |
| `concessions` | `/concessions` | public | 2 (Desktop + Mobile) | `nema_concessions_1440x900.png`, `nema_concessions_390x844.png` |
| `login` | `/login` | public | 8 (Full 8-VP) | `nema_login_1440x900.png`, `nema_login_390x844.png` |
| `register` | `/register` | public | 2 (Desktop + Mobile) | `nema_register_1440x900.png`, `nema_register_390x844.png` |
| `my-tickets` | `/my-tickets` | customer | 2 (Desktop + Mobile) | `nema_my-tickets_1440x900.png`, `nema_my-tickets_390x844.png` |
| `profile` | `/profile` | customer | 2 (Desktop + Mobile) | `nema_profile_1440x900.png`, `nema_profile_390x844.png` |
| `staff-tickets` | `/staff/tickets` | staff | 2 (Desktop + Mobile) | `nema_staff-tickets_1440x900.png`, `nema_staff-tickets_390x844.png` |
| `admin-dashboard` | `/admin` | admin | 8 (Full 8-VP) | `nema_admin-dashboard_1440x900.png`, `nema_admin-dashboard_390x844.png` |
| `admin-movies` | `/admin/movies` | admin | 2 (Desktop + Mobile) | `nema_admin-movies_1440x900.png`, `nema_admin-movies_390x844.png` |
| `admin-cinemas` | `/admin/cinemas` | admin | 2 (Desktop + Mobile) | `nema_admin-cinemas_1440x900.png`, `nema_admin-cinemas_390x844.png` |
| `admin-halls` | `/admin/halls` | admin | 2 (Desktop + Mobile) | `nema_admin-halls_1440x900.png`, `nema_admin-halls_390x844.png` |
| `admin-showtimes` | `/admin/showtimes` | admin | 2 (Desktop + Mobile) | `nema_admin-showtimes_1440x900.png`, `nema_admin-showtimes_390x844.png` |
| `admin-pricing` | `/admin/pricing` | admin | 2 (Desktop + Mobile) | `nema_admin-pricing_1440x900.png`, `nema_admin-pricing_390x844.png` |
| `admin-concessions` | `/admin/concessions` | admin | 2 (Desktop + Mobile) | `nema_admin-concessions_1440x900.png`, `nema_admin-concessions_390x844.png` |
| `admin-bookings` | `/admin/bookings` | admin | 2 (Desktop + Mobile) | `nema_admin-bookings_1440x900.png`, `nema_admin-bookings_390x844.png` |
| `not-found` | `/this-route-does-not-exist` | public | 2 (Desktop + Mobile) | `nema_not-found_1440x900.png`, `nema_not-found_390x844.png` |
