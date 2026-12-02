# Lỗi khi MiMi tương tác với FUTA Bus — và cần sửa gì

Ngày kiểm: **02/12/2026**. Người kiểm: phía sandbox FUTA Bus.
Nhánh kiểm: `main` của `lhducc/mimi-ai`, commit `073f6a1`.

Doc này gửi cho **đội MiMi**. Khác với `mimi-integration.md` (hướng dẫn gọi API),
doc này ghi **lỗi tìm được khi chạy thật** code MiMi với dịch vụ xe.

Phần lớn chỗ cần sửa nằm trong `mimi-ai/`. Phía bus có **1 việc**, ở mục 11.

---

## 1. Kiểm bằng cách nào

| Việc | Cách làm |
|---|---|
| Môi trường | Python 3.13.17, 4 bộ model giọng nói đã tải và kiểm hash |
| LLM | DeepSeek `deepseek-flash`, gọi thật, trả phí |
| Hội thoại | Playwright mở Chromium thật, đọc từng khung WebSocket |
| Bằng chứng | `tool.result`, danh sách ô nhập thật của form, ảnh màn hình |

Trạng thái backend MiMi lúc kiểm:

```json
{"capabilities": {"llm": true, "tts": true, "stt": true, "demoTools": true},
 "modelsLoaded": {"tts": true, "stt": true}}
```

---

## 2. Cái gì chạy, cái gì không

| Việc | Kết quả |
|---|---|
| Mở dịch vụ xe bằng lời | ✅ `show_service ok=true` |
| Điền điểm đi, điểm đến, ngày | ✅ `update_ui ok=true` |
| Tìm chuyến | ✅ `bus_search ok=true` |
| Giá MiMi nói khớp giá trên màn hình | ✅ 290.000 / 260.000 / 320.000 |
| **Số khách** | ❌ không điền được, form không có ô này |
| **Số chuyến** | ❌ MiMi nói 3, màn hình ghi 4 |
| **Lệnh UI đầu tiên** | ❌ hay trượt, phải thử lại |
| **Dữ liệu từ bus thật** | ❌ đang dùng fixture |

Hội thoại 3 lượt:

| Lượt | Người nói | MiMi đáp |
|---|---|---|
| 1 | Đặt vé xe từ Sài Gòn đi Đà Lạt ngày 2026-12-07, hai người | Đã điền tuyến… **riêng số lượng khách chưa cập nhật được** |
| 2 | Đổi thành ba người | Đã đặt số khách thành ba người… **Ô số khách trên form vẫn hiển thị 0** |
| 3 | Tìm chuyến giúp mình | Ngày 2026-12-07 có **ba chuyến**: 08:00, 14:30 và 22:00 |

Màn hình lúc đó ghi **"4 chuyến"**.

---

## 3. Lỗi 1 — form xe không có ô số khách

**Mức: nặng.** MiMi nói đã đặt 3 người nhưng không có chỗ nào nhận giá trị đó.

Tôi liệt kê đúng những ô nhập mà UI vẽ ra, sau khi MiMi điền form:

```json
[{"tag":"select","name":"origin","value":"TP. Hồ Chí Minh","label":"Điểm đi"},
 {"tag":"select","name":"destination","value":"Đà Lạt","label":"Điểm đến"},
 {"tag":"input","name":"departureDate","value":"2026-12-07","label":"Ngày đi"},
 {"tag":"textarea","name":"request","value":"","label":"Nhắn cho MiMi"}]
```

**Ba ô, không có ô nào tên `count`.**

Nhưng backend vẫn nhận `count` như một trường hợp lệ.
`mimi-ai/backend/mimi/ui_actions.py` dòng **45**:

```python
'bus': {'origin', 'destination', 'date', 'count', 'tripId', 'seats', 'step'},
```

Và `mimi-ai/frontend/src/features/bus/BusTaskSurface.tsx` dòng **208** cho thấy
`count` không phải ô nhập, nó được suy ra từ số ghế đã chọn:

```tsx
count: value.seats.length,
```

Nên trước khi chọn ghế, `count` luôn bằng 0. Đó đúng là câu MiMi báo:
*"Ô số khách trên form vẫn hiển thị 0"*.

**Hệ quả thứ hai:** bài test live của chính repo cũng đỏ vì lý do này.
`mimi-ai/frontend/tests/ai-ui-actions.spec.ts` dòng **311**:

```ts
await expect(page.locator('select[name=count]')).toHaveValue('2')
```

Chạy thật:

```
Error: expect(locator).toHaveValue(expected) failed
Locator: locator('select[name=count]')
Expected: "2"
Error: element(s) not found
```

**Đề nghị sửa:** chọn một trong hai đường, đừng để lửng.

1. Thêm ô số khách vào `BusTaskSurface.tsx` ở bước `search`, rồi cho `count` ghi vào đó.
2. Hoặc bỏ `count` khỏi danh sách trường hợp lệ ở `ui_actions.py:45`, và dạy MiMi
   nói rõ "số khách được chốt khi chọn ghế".

Hiện tại MiMi báo là đã làm xong một việc mà nó không làm được. Đó là chỗ tệ nhất.

---

## 4. Lỗi 2 — hai nơi giới hạn số khách khác nhau

**Mức: vừa.**

| File | Dòng | Giới hạn |
|---|---|---|
| `mimi-ai/backend/mimi/tools.py` | 39 | `count: Annotated[int, Field(ge=1, le=10)]` → **1 đến 10** |
| `mimi-ai/backend/mimi/ui_actions.py` | 88 | `if ... patch.get('count', 1) > 4: raise ValueError('INVALID_PASSENGER_COUNT')` → **tối đa 4** |

Khách xin 6 vé: `bus_search` nhận, `update_ui` từ chối. MiMi sẽ tìm được chuyến
rồi mới báo lỗi khi điền form.

**Đề nghị sửa:** chọn một con số, ghi ở một chỗ, hai bên cùng đọc.

FUTA Bus thật giới hạn **5 chỗ mỗi lần giữ**. Nếu lấy theo đối tác thì để 5.

---

## 5. Lỗi 3 — MiMi nói 3 chuyến, màn hình có 4

**Mức: vừa.** Khách bị thiếu một lựa chọn.

Đo thật: MiMi đọc 08:00, 14:30, 22:00. Màn hình ghi "4 chuyến", chuyến thứ tư là
18:00 (`futa-1800` trong `mimi-ai/frontend/src/mocks/futaBooking.ts`).

Giá thì khớp — cả MiMi và màn hình đều nói 290.000, 260.000, 320.000. Nên nguồn
đọc là một, chỉ số lượng bị rơi.

**Đề nghị sửa:** xem lại vòng lặp ở `mimi-ai/backend/mimi/tools.py` dòng **230**:

```python
for trip in CATALOG['busTrips']:
    trips.append(PARTNER.bus_trip(args.origin, args.destination, trip['id']))
```

`CATALOG['busTrips']` chỉ có **3** phần tử, còn UI vẽ **4**. Hai nguồn lệch nhau,
xem mục 7.

---

## 6. Lỗi 4 — chỉ một chiều có chuyến, ghi cứng trong code

**Mức: vừa.**

`mimi-ai/backend/mimi/tools.py` dòng **229**:

```python
if args.origin == CATALOG['busCities'][0] and args.destination in ('Đà Lạt', 'Vũng Tàu'):
```

`busCities[0]` là `TP. Hồ Chí Minh`. Nên chỉ có chuyến khi đi **từ** TP.HCM
**đến** Đà Lạt hoặc Vũng Tàu. Mọi chiều khác trả về rỗng:

| Tuyến | Có chuyến |
|---|---|
| TP.HCM → Đà Lạt | ✅ |
| TP.HCM → Vũng Tàu | ✅ |
| Đà Lạt → TP.HCM | ❌ |
| TP.HCM → Cần Thơ | ❌ |

`mimi-ai/docs/handoff-2026-12-01.md` đã ghi trước việc này. Doc đó nói
*"UI phải hiển thị empty state đúng tuyến"* — tức chấp nhận hiện trạng.

**Đề nghị sửa:** bỏ điều kiện ghi cứng, để đối tác trả lời có chuyến hay không.
FUTA Bus thật có **18 tuyến hai chiều**, gồm cả Đà Lạt → TP.HCM.

---

## 7. Lỗi 5 — hai bộ dữ liệu xe, giá khác nhau

**Mức: nặng.** Ai đọc sai bộ sẽ báo giá sai cho khách.

| Nguồn | Nhà xe | Chuyến | Giá |
|---|---|---|---|
| `mimi-ai/fixtures/services.json` | **MiMi Express**, **MiMi Limousine** | 3 | 280.000 / 350.000 / 280.000 |
| `mimi-ai/frontend/src/mocks/futaBooking.ts` | FUTA | 4 | 290.000 / 260.000 / 320.000 / 260.000 |

Hai bộ **không trùng một con số nào**.

Đo thật, `GET /api/v1/catalog/bus` trên backend MiMi trả về bộ thứ nhất:

```json
{"demo": true, "catalogVersion": "mimi-sandbox-v1",
 "busCities": ["TP. Hồ Chí Minh", "Đà Lạt", "Vũng Tàu", "Cần Thơ"],
 "busTrips": [
   {"id": "morning", "operator": "MiMi Express", "time": "08:00",
    "arrival": "14:00", "price": 280000, "type": "Giường nằm 34 chỗ"},
   {"id": "night", "operator": "MiMi Limousine", "time": "22:00",
    "arrival": "04:00 (+1 ngày)", "price": 350000, "type": "Limousine 22 phòng"},
   {"id": "full", "operator": "MiMi Express", "time": "18:00", "price": 280000}
 ]}
```

Còn màn hình vẽ bộ thứ hai: **Phương Trang**, **FUTA Bus Lines**, 290.000đ.

Chính file mock cũng tự ghi ở dòng 3:

> `// Local FE preview. This catalog is not a live FUTA schedule or price feed.`

**Đề nghị sửa:** bỏ một bộ. Giữ một nguồn duy nhất cho cả AI và UI.
Tên nhà xe "MiMi Express" và "MiMi Limousine" nên bỏ hẳn — FUTA Bus sandbox chỉ
có **một** nhà xe là **Phương Trang**.

---

## 8. Lỗi 6 — chưa nối bus thật

**Mức: nặng.**

| Thứ | MiMi đang có | FUTA Bus thật |
|---|---|---|
| Nhà xe | MiMi Express, MiMi Limousine | Phương Trang |
| Chuyến | 3 hoặc 4 | **1.321** |
| Bến | 0 | **36** |
| Tuyến | 1 chiều, ghi cứng | **18 tuyến** |
| Xe | 0 | **24** |
| Mã giảm | 0 | **11** |
| Chỗ | 0 | **52.925** |

MiMi đã có `mimi-ai/backend/mimi/partner_cinema.py` cho rạp phim.
**Chưa có `partner_bus.py`.**

Đã dò toàn bộ file Python của MiMi: chỗ duy nhất gọi HTTP ra ngoài là
`mimi-ai/backend/mimi/providers.py`, và nó gọi DeepSeek. Không có dòng nào
trỏ tới cổng 8081.

`mimi-ai/backend/mimi/business/sandbox.py` dòng 3 tự ghi:

> `Replace this adapter with partner API clients later; MiMi does not own catalog CRUD.`

**Đề nghị sửa:** viết `partner_bus.py` theo mẫu `partner_cinema.py`. Mục 10 liệt kê
sẵn endpoint. Hợp đồng đầy đủ đã có ở `bus/docs/mimi-integration.md` và
`bus/docs/MIMI-API.md` (31 KB, mọi ví dụ lấy từ 33 lời gọi thật).

---

## 9. Lỗi 7 — lệnh UI đầu tiên hay trượt

**Mức: nặng.** Lỗi này dùng chung với Highland.

Đo thật ở lượt 1:

```
update_ui    ok=false     <- lệnh đầu trượt
show_service ok=true
update_ui    ok=true
```

Mọi `ui.action` đọc được từ WebSocket đều ra `surface=undefined`, vì
`mimi-ai/backend/mimi/session.py` dòng **464** không gửi trường đó:

```python
await emit('ui.action', {'catalogVersion': 'mimi-sandbox-v1',
    'actionId': action_id, 'service': service, 'patch': patch,
    'expectedRevision': ...})
```

Thêm nữa, `show_service` chỉ cho mở 1 bước của xe, trong khi `ui_actions.py`
định nghĩa 4 bước:

| File | Dòng | Khai báo |
|---|---|---|
| `backend/mimi/ui_actions.py` | 50 | `'bus': {'search', 'trips', 'seats', 'review'}` |
| `backend/mimi/tools.py` | 234 | `'bus': ('search',)` |

Chi tiết và cách sửa: xem mục 3 và 4 của `highland/docs/MIMI-INTEGRATION-ISSUES.md`.
Sửa một lần là cả ba dịch vụ hết lỗi.

---

## 10. Bus đã cho sẵn những gì

Backend chạy ở **cổng 8081**. Gọi từ backend MiMi sang backend bus thì không cần CORS.

### Đọc, không cần token

`TripController` và `CatalogController` **không có lớp kiểm quyền nào** — công khai.

| Việc | Endpoint |
|---|---|
| Thành phố | `GET /api/v1/bus/cities` |
| 36 bến | `GET /api/v1/bus/stations` |
| Một bến | `GET /api/v1/bus/stations/{id}` |
| 18 tuyến | `GET /api/v1/bus/routes` |
| Tuyến phổ biến | `GET /api/v1/bus/routes/popular` |
| **Tìm chuyến** | `GET /api/v1/bus/trips` |
| Một chuyến, kèm sơ đồ chỗ | `GET /api/v1/bus/trips/{tripId}` |
| Theo dõi xe | `GET /api/v1/bus/trips/{tripId}/track` |
| Nhà xe | `GET /api/v1/bus/operators` |
| Tiện nghi | `GET /api/v1/bus/amenities` |
| 11 mã giảm | `GET /api/v1/bus/promotions` |
| Mã giảm nên dùng | `GET /api/v1/bus/promo-suggestions` |
| Đánh giá tuyến | `GET /api/v1/bus/routes/{routeId}/reviews` |

### Giữ chỗ và đặt vé

| Việc | Endpoint |
|---|---|
| Giữ chỗ (600 giây) | `POST /api/v1/bus/trips/{tripId}/hold` |
| Nhả chỗ | `DELETE /api/v1/bus/trips/{tripId}/hold/{holdToken}` |
| **Báo giá** | `POST /api/v1/bus/quote` |
| Tạo đơn (khách lạ cũng được) | `POST /api/v1/bookings` |
| Xem đơn theo mã | `GET /api/v1/bookings/{code}` |
| Vé điện tử | `GET /api/v1/me/bookings/{code}/ticket` |
| Hủy vé | `POST /api/v1/me/bookings/{code}/cancel` |
| Đổi vé | `POST /api/v1/me/bookings/{code}/change` |

`BookingController` dùng `Auth.optional()`, nên **đặt vé không bắt đăng nhập**.
`MeController` dùng `Auth.login()`, nên xem hồ sơ và lịch sử thì cần token.

**Tiền do bus tính.** Đừng tự cộng ở phía MiMi. `POST /bus/quote` là nguồn duy nhất,
và lệch giá trả về `409 PRICE_CHANGED`.

### Đừng cho Agent gọi

| Đường dẫn | Vì sao |
|---|---|
| `POST /api/v1/payments/{id}/simulate` | Agent tự tiêu tiền của khách |
| `/api/v1/admin/**` | Xoá dữ liệu, hoàn tiền |
| `/api/v1/staff/**`, `/api/v1/driver/**` | Không phải việc của khách |

### Khởi động bus

Bật lên là có đủ dữ liệu mẫu và ảnh. DB trống thì Flyway tạo 27 bảng,
`SeedService` nạp xong trong 27 giây. 78 ảnh nằm trong jar.
Đã kiểm: 74/74 đường dẫn ảnh trong DB trả 200. Lệnh chạy ở `bus/RUN.md`.

---

## 11. Phía bus cần sửa gì

**Một việc, một dòng.**

### CORS chưa cho cổng của web MiMi

`bus/backend/src/main/resources/application.yml` dòng **44**:

```yaml
cors-origins: ${SANDBOX_CORS_ORIGINS:http://localhost:5174}
```

Chỉ có `5174` — cổng web của bus. Web MiMi chạy ở **5173**, nên bị chặn.

| Sandbox | CORS cho phép |
|---|---|
| Highland | `5173`, `5174`, `5175` |
| **FUTA Bus** | **chỉ `5174`** |

**Khi nào cần sửa:** chỉ khi web MiMi gọi thẳng sang bus từ trình duyệt.
Nếu đi theo kiểu backend MiMi gọi backend bus (`partner_bus.py` ở mục 8)
thì **không cần**, vì server gọi server không qua CORS.

**Cách sửa, nếu cần:** thêm `http://localhost:5173` vào mặc định, hoặc đặt biến
`SANDBOX_CORS_ORIGINS` khi chạy. Không phải đổi code.

### Cổng thì không đụng nhau

| App | Web | API |
|---|---|---|
| MiMi | 5173 | 8765 |
| Highland | 5173 ⚠️ | 8080 |
| **FUTA Bus** | **5174** ✅ | **8081** ✅ |

Bus đã dời sang 5174 với `strictPort: true`, nên chạy cùng MiMi được.
Highland thì còn đụng cổng 5173 với MiMi.

### Những thứ bus đã sẵn, không phải làm gì

| Việc | Kết quả |
|---|---|
| Tìm chuyến cần token? | Không, công khai |
| Đặt vé cần token? | Không, `Auth.optional()` |
| Dữ liệu mẫu khi bật app | Đủ, 1.321 chuyến, 74/74 ảnh trả 200 |
| Hợp đồng API cho MiMi | Có, `docs/mimi-integration.md` và `docs/MIMI-API.md` |
| Danh sách tool cho Agent | Có, `docs/mimi-tool-schemas.json`, 26 tool |

---

## 12. Test của repo, chạy thật

| Bộ test | Kết quả |
|---|---|
| `frontend/tests/booking-v2.spec.ts` + `calling-booking.spec.ts` | **28 đạt** |
| `frontend/tests/multi-service.spec.ts` | 7 trượt |
| Bài live `live DeepSeek updates the actual Calling bus form` | **trượt** — `select[name=count]` không tồn tại |
| `npm run test:backend` | **137 đạt** |

---

## 13. Tóm lại

### MiMi cần sửa

| # | Việc | Mức | Chỗ |
|---|---|---|---|
| 1 | Thêm ô số khách, hoặc bỏ `count` khỏi trường hợp lệ | nặng | `BusTaskSurface.tsx` / `ui_actions.py:45` |
| 2 | Thống nhất giới hạn số khách | vừa | `tools.py:39` vs `ui_actions.py:88` |
| 3 | MiMi nói 3 chuyến, UI có 4 | vừa | `tools.py:230` |
| 4 | Bỏ điều kiện tuyến ghi cứng | vừa | `tools.py:229` |
| 5 | Bỏ một trong hai bộ dữ liệu xe | nặng | `fixtures/services.json` vs `mocks/futaBooking.ts` |
| 6 | Viết `partner_bus.py` | nặng | `backend/mimi/` |
| 7 | `ui.action` thêm `surface` | nặng | `session.py:464` |
| 8 | Thêm `trips`, `seats`, `review` vào surface của bus | vừa | `tools.py:50,234` |
| 9 | Cập nhật selector test cũ | nhẹ | `ai-ui-actions.spec.ts:311` |

Việc 7 và 8 dùng chung với Highland. Sửa một lần cho cả ba dịch vụ.

### Bus cần sửa

| # | Việc | Mức | Khi nào cần |
|---|---|---|---|
| 1 | Thêm `localhost:5173` vào CORS | nhẹ | chỉ khi web MiMi gọi thẳng sang bus |
