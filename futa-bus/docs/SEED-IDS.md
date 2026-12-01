# Id chuẩn cho dữ liệu mẫu — DÙNG ĐÚNG, KHÔNG ĐỔI

Worker D đã tải 75 ảnh thật và đặt tên file theo đúng các id dưới đây. Seed data của backend
**phải dùng y nguyên** các id này, nếu không ảnh sẽ không hiện.

Đường dẫn ảnh: `/images/routes/<routeId>.jpg`, `/images/stations/<stationId>.jpg`,
`/images/buses/<busTypeId>.jpg`, `/images/promos/<CODE>.jpg`.

## 18 tuyến (`route.id`)

| id | Tuyến |
|---|---|
| `rt-sg-dalat` | TP.HCM → Đà Lạt |
| `rt-sg-cantho` | TP.HCM → Cần Thơ |
| `rt-sg-nhatrang` | TP.HCM → Nha Trang |
| `rt-sg-vungtau` | TP.HCM → Vũng Tàu |
| `rt-sg-danang` | TP.HCM → Đà Nẵng |
| `rt-sg-buonmathuot` | TP.HCM → Buôn Ma Thuột |
| `rt-sg-quynhon` | TP.HCM → Quy Nhơn |
| `rt-sg-phanthiet` | TP.HCM → Phan Thiết |
| `rt-sg-rachgia` | TP.HCM → Rạch Giá |
| `rt-sg-camau` | TP.HCM → Cà Mau |
| `rt-sg-tayninh` | TP.HCM → Tây Ninh |
| `rt-sg-bentre` | TP.HCM → Bến Tre |
| `rt-hn-haiphong` | Hà Nội → Hải Phòng |
| `rt-hn-sapa` | Hà Nội → Sa Pa |
| `rt-hn-danang` | Hà Nội → Đà Nẵng |
| `rt-dn-hue` | Đà Nẵng → Huế |
| `rt-dn-hoian` | Đà Nẵng → Hội An |
| `rt-dalat-nhatrang` | Đà Lạt → Nha Trang |

## 36 bến, văn phòng, trạm trung chuyển (`station.id`)

| Thành phố | id |
|---|---|
| TP. Hồ Chí Minh | `st-sg-mien-dong`, `st-sg-mien-tay`, `st-sg-an-suong`, `st-sg-de-tham`, `st-sg-tan-son-nhat`, `st-sg-thu-duc`, `st-sg-trung-chuyen-q1` |
| Hà Nội | `st-hn-my-dinh`, `st-hn-giap-bat`, `st-hn-gia-lam`, `st-hn-nuoc-ngam` |
| Hải Phòng | `st-hp-niem-nghia`, `st-hp-trung-tam` |
| Sa Pa | `st-sp-sa-pa` |
| Đà Lạt | `st-dl-da-lat`, `st-dl-trung-tam` |
| Cần Thơ | `st-ct-can-tho`, `st-ct-ninh-kieu` |
| Nha Trang | `st-nt-nha-trang`, `st-nt-trung-tam` |
| Vũng Tàu | `st-vt-vung-tau`, `st-vt-bai-sau` |
| Đà Nẵng | `st-dn-da-nang`, `st-dn-trung-tam` |
| Huế | `st-hue-phia-nam`, `st-hue-trung-tam` |
| Hội An | `st-ha-hoi-an` |
| Buôn Ma Thuột | `st-bmt-buon-ma-thuot` |
| Quy Nhơn | `st-qn-quy-nhon`, `st-qn-trung-tam` |
| Phan Thiết | `st-pt-phan-thiet`, `st-pt-trung-tam` |
| Rạch Giá | `st-rg-rach-gia` |
| Cà Mau | `st-cm-ca-mau` |
| Tây Ninh | `st-tn-tay-ninh` |
| Bến Tre | `st-bt-ben-tre` |

14 thành phố: TP. Hồ Chí Minh, Hà Nội, Hải Phòng, Sa Pa, Đà Lạt, Cần Thơ, Nha Trang,
Vũng Tàu, Đà Nẵng, Huế, Hội An, Buôn Ma Thuột, Quy Nhơn, Phan Thiết — cộng Rạch Giá,
Cà Mau, Tây Ninh, Bến Tre là 18. Dùng cả 18, thừa thì tốt hơn thiếu.

## 4 loại xe (`bus_type.id`)

`bt-sleeper-40`, `bt-limousine-34`, `bt-seat-45`, `bt-limousine-9`

## 11 mã giảm giá (`promotion.code`)

`FUTA10`, `GIAM50K`, `NEWUSER`, `DALAT20`, `SLEEPER15`, `ROUNDTRIP`, `GOLDONLY`,
`NIGHTBUS`, `TETFUTA`, `HE2026`, `FLASH50`

## Ảnh khác

`/images/hero-1.jpg`, `hero-2.jpg`, `hero-3.jpg`
`/images/seats/sleeper.jpg`, `seats/limousine.jpg`, `seats/seat45.jpg`

Nguồn và giấy phép từng ảnh: `backend/src/main/resources/static/images/CREDITS.md`.
