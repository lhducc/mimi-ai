# Lỗi khi MiMi tương tác với các sandbox đối tác — và cần sửa gì

Ngày kiểm: **02/12/2026**. Nhánh kiểm: `main`, commit `073f6a1`.
Dịch vụ đã kiểm: **Highland** (đồ uống) và **FUTA Bus** (vé xe).

Doc này gộp hai báo cáo chi tiết hơn:

| Chi tiết từng dịch vụ | File |
|---|---|
| Highland | `highland/docs/MIMI-INTEGRATION-ISSUES.md` |
| FUTA Bus | `futa-bus/docs/MIMI-INTEGRATION-ISSUES.md` |

---

## 1. Kiểm bằng cách nào

Không đọc tài liệu rồi suy ra. Chạy thật, lấy số liệu thật.

| Việc | Cách làm |
|---|---|
| Môi trường | Python **3.13.17**, venv mới, `backend/requirements.lock.txt` |
| Model giọng nói | Tải đủ 4 bộ: Silero VAD, codec MOSS, d3 TTS, VietASR. 601 MB |
| LLM | DeepSeek `deepseek-flash`, gọi thật, có trả phí |
| Hội thoại | Playwright mở Chromium thật, đọc từng khung WebSocket |
| Bằng chứng | `tool.result`, `ui.action`, danh sách ô nhập thật, ảnh màn hình |

Trạng thái backend lúc kiểm, đọc từ `GET /api/health`:

```json
{"capabilities": {"llm": true, "tts": true, "stt": true, "demoTools": true},
 "modelsLoaded": {"tts": true, "stt": true}}
```

Giọng nói đã bật cả hai chiều. Vòng nói-rồi-nghe-lại đạt 4/4 câu.
Cả ba lớp WAV → STT → DeepSeek → d3 chạy 0 lỗi, 10,24 giây giọng trả lời.

---

## 2. Kết quả tổng

| Việc | Highland | FUTA Bus |
|---|---|---|
| Mở dịch vụ bằng lời | ✅ | ✅ |
| Điền form bằng lời | ✅ | ✅ một phần |
| Đọc danh sách (món / chuyến) | ✅ | ✅ |
| Giá MiMi nói khớp màn hình | ✅ | ✅ |
| Hội thoại nhiều lượt giữ được mạch | ✅ 3/3 lượt | ✅ 3/3 lượt |
| MiMi đọc câu trả lời | ✅ | ⚠️ không ra tiếng trong phiên thử |
| **Lệnh UI đầu tiên** | ❌ hay trượt | ❌ hay trượt |
| **Dữ liệu từ đối tác thật** | ❌ fixture 2 món | ❌ fixture 3–4 chuyến |
| **Số lượng khách** | — | ❌ form không có ô |

Highland chốt được đơn nháp: 2 ly Phin sữa đá size M, ít đá, ít ngọt,
quán Nguyễn Huệ, **78.000đ**, sang tới bước Kiểm tra.

Bus điền được tuyến TP.HCM → Đà Lạt ngày 07/12 và tìm ra chuyến,
nhưng **không điền được số khách**.

---

## 3. Lỗi dùng chung cả ba dịch vụ

Sửa phần này một lần là Highland, Bus và Cinema đều đỡ.

### 3.1 `ui.action` không mang `surface` — **nặng**

**Chỗ:** `mimi-ai/backend/mimi/session.py` dòng **464**.

```python
await emit('ui.action', {'catalogVersion': 'mimi-sandbox-v1',
    'actionId': action_id, 'service': service, 'patch': patch,
    'expectedRevision': self.ui_context['revision'] if self.ui_context['service'] == service else None})
```

Gửi `service` và `patch`, **không gửi `surface`**. Trong khi
`mimi-ai/backend/mimi/tools.py` dòng **237** thì có:

```python
ui = {'catalogVersion': CATALOG['version'], 'service': args.service, 'surface': args.surface}
```

**Quan sát thật.** Mọi `ui.action` đọc từ WebSocket đều ra `surface=undefined`:

```
ui.proposal  service=highlands  surface=menu
ui.action    service=highlands  surface=undefined
```

Và chuỗi kết quả, cả Highland lẫn Bus:

```
show_service ok=true
update_ui    ok=false     <- lệnh đầu trượt
update_ui    ok=true
update_ui    ok=true
```

**Đề nghị:** thêm `surface` vào payload `ui.action`. Nếu client không cần nó,
bỏ hẳn khỏi hợp đồng — đừng để `undefined`, vì khi đó không ai phân biệt được
"thiếu trường" với "UI chưa mount".

Nên trả **hai mã lỗi khác nhau** cho hai nguyên nhân đó.

### 3.2 Danh sách surface lệch nhau giữa hai file — **vừa**

| Dịch vụ | `ui_actions.py:50` định nghĩa | `tools.py:234` cho mở |
|---|---|---|
| bus | `search`, `trips`, `seats`, `review` | chỉ `search` |
| highlands | `menu`, `review` | chỉ `menu` |
| cinema | (xem file) | `theaters`, `movies`, `times`, `seats` |

`tools.py` dòng **50** cũng thiếu `trips` và `review` trong `Literal`:

```python
surface: Literal['theaters', 'movies', 'times', 'seats', 'search', 'menu']
```

Hệ quả: MiMi không mở trực tiếp được bước Kiểm tra đơn, phải lách qua
`update_ui` kèm trường `step`.

**Đề nghị:** đồng bộ một lần cho cả ba dịch vụ.
`mimi-ai/docs/handoff-2026-12-01.md` đã ghi cùng loại lỗi với trường `date`
của cinema — nên sửa chung một lượt, không sửa lẻ.

### 3.3 Chưa nối đối tác thật — **nặng**

`mimi-ai/backend/mimi/business/sandbox.py` dòng 3 tự ghi:

> `Replace this adapter with partner API clients later; MiMi does not own catalog CRUD.`

Nó đọc file tĩnh `mimi-ai/fixtures/services.json`. Đã dò toàn bộ file Python
của MiMi: chỗ duy nhất gọi HTTP ra ngoài là `providers.py`, và nó gọi DeepSeek.
**Không có dòng nào trỏ tới cổng 8080 hay 8081.**

| | MiMi đang có | Đối tác thật |
|---|---|---|
| Món Highland | **2** | **60** món, 10 danh mục, 142 kích cỡ, 13 voucher |
| Chuyến xe | **3–4** | **1.321** chuyến, 36 bến, 18 tuyến, 11 mã giảm |

MiMi đã có `mimi-ai/backend/mimi/partner_cinema.py` cho rạp phim.
**Chưa có `partner_highland.py`, chưa có `partner_bus.py`.**

Cũng nên thêm nhánh cho Highland vào `GET /api/v1/availability/{service}`,
hiện chỉ có `bus` và `cinema`.

---

## 4. Lỗi riêng của Highland

### 4.1 Catalog là 2 món bịa — **nặng**

`GET /api/v1/catalog/highlands` trả về:

```json
{"demo": true, "catalogVersion": "mimi-sandbox-v1",
 "products": [
   {"id": "coffee", "brand": "Highlands", "title": "Phin sữa đá", "price": 39000},
   {"id": "latte", ...}
 ]}
```

Menu trên màn hình chỉ có Phin sữa đá và Bạc xỉu đá.

### 4.2 Nó kén cách hỏi — **vừa**

Ba lần thử, ba kết quả:

| Câu nói | Kết quả |
|---|---|
| "…size vừa, **nhận tại Nguyễn Huệ**" | `update_ui=true`, thêm món xong |
| "…size vừa" (không nói quán) | `update_ui=false`, hỏi lại quán, giỏ trống |
| "hai ly phin sữa đá cỡ vừa" | lệnh đầu trượt, thử lại mới được |

**Đề nghị:** khi chưa biết quán, mở màn chọn quán **trước**, rồi mới gửi
`update_ui`. Hiện nó gửi trước, trượt, rồi mới hỏi.

---

## 5. Lỗi riêng của FUTA Bus

### 5.1 Form xe không có ô số khách — **nặng**

Đây là lỗi tệ nhất tìm được: **MiMi báo đã làm một việc nó không làm được.**

Danh sách ô nhập UI thật vẽ ra, sau khi MiMi điền form:

```json
[{"name":"origin","label":"Điểm đi","value":"TP. Hồ Chí Minh"},
 {"name":"destination","label":"Điểm đến","value":"Đà Lạt"},
 {"name":"departureDate","label":"Ngày đi","value":"2026-12-07"},
 {"name":"request","label":"Nhắn cho MiMi"}]
```

**Ba ô, không có ô nào tên `count`.** Nhưng backend vẫn nhận `count`:
`mimi-ai/backend/mimi/ui_actions.py` dòng **45**.

```python
'bus': {'origin', 'destination', 'date', 'count', 'tripId', 'seats', 'step'},
```

`mimi-ai/frontend/src/features/bus/BusTaskSurface.tsx` dòng **208** suy ra
`count` từ số ghế đã chọn, nên trước khi chọn ghế luôn bằng 0:

```tsx
count: value.seats.length,
```

MiMi nói đúng hiện trạng, hai lượt liền:

> *"riêng số lượng khách chưa cập nhật được"*
> *"Ô số khách trên form vẫn hiển thị 0"*

Test live của chính repo cũng đỏ vì lý do này,
`mimi-ai/frontend/tests/ai-ui-actions.spec.ts` dòng **311**:

```
Locator: locator('select[name=count]')
Expected: "2"
Error: element(s) not found
```

**Đề nghị:** chọn một đường, đừng để lửng.
1. Thêm ô số khách vào bước `search`, cho `count` ghi vào đó.
2. Hoặc bỏ `count` khỏi `ui_actions.py:45` và dạy MiMi nói rõ
   "số khách chốt khi chọn ghế".

### 5.2 Hai nơi giới hạn số khách khác nhau — **vừa**

| File | Dòng | Giới hạn |
|---|---|---|
| `tools.py` | 39 | `Field(ge=1, le=10)` → 1 đến **10** |
| `ui_actions.py` | 88 | chặn `> 4` → tối đa **4** |

Khách xin 6 vé: `bus_search` nhận, `update_ui` từ chối.
FUTA Bus thật giới hạn **5 chỗ mỗi lần giữ**.

### 5.3 Hai bộ dữ liệu xe, không trùng số nào — **nặng**

| Nguồn | Nhà xe | Chuyến | Giá |
|---|---|---|---|
| `mimi-ai/fixtures/services.json` | **MiMi Express**, **MiMi Limousine** | 3 | 280.000 / 350.000 |
| `mimi-ai/frontend/src/mocks/futaBooking.ts` | FUTA | 4 | 290.000 / 260.000 / 320.000 |

Màn hình dùng bộ thứ hai, và giá MiMi nói cũng khớp bộ đó — tốt.
Nhưng `GET /api/v1/catalog/bus` lại trả bộ thứ nhất, **tức endpoint đó đang
báo giá sai so với màn hình**.

Tên "MiMi Express" và "MiMi Limousine" nên bỏ hẳn. Sandbox chỉ có **Phương Trang**.

### 5.4 MiMi nói 3 chuyến, màn hình ghi 4 — **vừa**

Đo thật: MiMi đọc 08:00, 14:30, 22:00. Màn hình ghi "4 chuyến";
chuyến thứ tư là 18:00 (`futa-1800`).

**Chỗ:** `tools.py` dòng **230** lặp trên `CATALOG['busTrips']`, chỉ có 3 phần tử.

### 5.5 Chỉ một chiều có chuyến, ghi cứng — **vừa**

`tools.py` dòng **229**:

```python
if args.origin == CATALOG['busCities'][0] and args.destination in ('Đà Lạt', 'Vũng Tàu'):
```

| Tuyến | Có chuyến |
|---|---|
| TP.HCM → Đà Lạt | ✅ |
| TP.HCM → Vũng Tàu | ✅ |
| Đà Lạt → TP.HCM | ❌ |
| TP.HCM → Cần Thơ | ❌ |

Bus thật có **18 tuyến hai chiều**.

---

## 6. Lỗi ở script và công cụ

Ba lỗi này không chặn sản phẩm, nhưng chặn người mới dựng máy.

### 6.1 `smoke_stt.py` chết trước khi in kết quả — **vừa**

`mimi-ai/backend/scripts/smoke_stt.py` dòng **52** đọc `payload['text']` cho
**mọi** sự kiện. Nhưng `mimi/stt.py` dòng 84 phát `input.end` không có `text`:

```python
await emit('input.end', {'reason': 'speech-end'})
```

Chạy `npm run voice:smoke-stt`:

```
File "backend/scripts/smoke_stt.py", line 52, in emit
KeyError: 'text'
```

**Sửa:** `payload.get('text', '')`.

STT không lỗi. Sửa một chữ rồi chạy lại, vòng nói-rồi-nghe-lại đạt 4/4:

| MiMi nói (d3) | MiMi nghe lại (VietASR) |
|---|---|
| Mình chưa xác nhận đặt vé. Bạn kiểm tra lại thông tin giúp mình nha. | Mình chưa xác nhận đặt vé, bạn kiểm tra lại thông tin giúp mình nha. |
| Bạn chọn hai ghế liền nhau ở Cinestar Quốc Thanh nhé. | Bạn chọn hai giấy liền nhau ở **Xin Quốc Thanh** nhé. |

Câu 2 sai tên riêng, đúng như `backend/README.md` đã ghi trước.

### 6.2 Giọng mẫu ghi cứng vào ổ E — **vừa**

`mimi-ai/backend/scripts/smoke_vad.py` dòng **18**:

```python
source = Path('E:/Donwload/MiMi_Voice.wav')
```

`model-manifest.json` cũng ghi `"referenceSource": "E:/Donwload/MiMi_Voice.wav"`.

Máy không có ổ E thì `voice:smoke-vad` chết → không tạo được
`backend/artifacts/reference.wav` → TTS không chạy.

**Sửa:** đọc từ `MIMI_REFERENCE_AUDIO`, mặc định rơi về một file đã có trong repo.

**Đi đường khác để test:** dùng giọng MiMi có sẵn,
`mimi-ai/video/public/audio/voice/launch-v3/opening-synced.wav` (28 giây, 48 kHz).
VAD chạy tốt: 590/876 khung có tiếng, nhiễu lúc im lặng tối đa 0.039, RTF 0.0044.

### 6.3 `doctor` sập khi thiếu gói — **nhẹ**

`mimi-ai/backend/scripts/doctor.py` dòng **24** gọi
`importlib.metadata.version('vieneu')` mà không bắt lỗi:

```
importlib.metadata.PackageNotFoundError: No package metadata was found for vieneu
```

Nên `npm run ai:doctor` sập đúng lúc người ta cần nó nhất — lúc máy chưa cài xong.

**Sửa:** bắt `PackageNotFoundError`, báo "chưa cài" thay vì sập.

### 6.4 Python 3.14 không dựng được — ghi chú môi trường

| Gói | 3.13 | 3.14 |
|---|---|---|
| `vieneu==3.8.3` (nói) | ✅ | ✅ |
| `onnxruntime` | ✅ | ✅ |
| `viet-asr==0.1.0` (nghe) | ✅ | ❌ `No matching distribution found` |

Nên `backend/README.md` nói "Python 3.13" là bắt buộc, không phải gợi ý.
Nên ghi rõ hơn, hoặc chặn trong `doctor`.

---

## 7. Test của repo, chạy thật

| Bộ test | Kết quả |
|---|---|
| `npm run test:backend` | **137 đạt** |
| `frontend/tests/highlands-v2.spec.ts` | **10/10 đạt** |
| `frontend/tests/booking-v2.spec.ts` + `calling-booking.spec.ts` | **28 đạt** |
| `ai-ui-actions.spec.ts` (bài Highland fixture) | **1/1 đạt** |
| `frontend/tests/multi-service.spec.ts` | **7 trượt** |
| `frontend/tests/partner-modules.spec.ts` | 1 trượt (Jollibee) |
| 4 bài `MIMI_LIVE_UI=1` | **1 đạt, 3 trượt** |

Bài Highland trượt, `multi-service.spec.ts` dòng 199:

```
waiting for getByRole('button', { name: 'Thêm Phin sữa đá', exact: true })
```

Bài live trượt vì selector cũ, ví dụ `select[name=count]` không còn.

**Đề nghị:** cập nhật selector, hoặc đánh dấu các bài v1 là đã lỗi thời.
Hiện không ai phân biệt được "app vỡ" với "test cũ".

---

## 8. Hai sandbox đã cho sẵn những gì

Cả hai **không cần token** để đọc danh mục. Gọi backend-sang-backend thì không cần CORS.

### Highland — cổng 8080

| Việc | Endpoint |
|---|---|
| 10 danh mục | `GET /api/v1/beverage/categories` |
| 60 món, kèm size và tuỳ chọn | `GET /api/v1/beverage/products` |
| Quán | `GET /api/v1/beverage/stores` |
| 13 voucher | `GET /api/v1/beverage/promotions` |
| Giỏ hàng | `GET|PATCH /api/v1/beverage/carts/{cartId}` và `/items` |
| Tạo đơn | `POST /api/v1/beverage/orders` |

`AuthInterceptor` chỉ chặn `/me/`, `/shipper/`, `/store/`, `/admin/`.
Toàn bộ `/api/v1/beverage/**` công khai.

Trả về dùng **snake_case**:

```json
{"id": "ca-phe-sua-da", "name": "Cà Phê Sữa Đá", "price_from": 29000,
 "sizes": [{"code": "M", "label": "Vừa", "price": 39000}], "available": true}
```

### FUTA Bus — cổng 8081

| Việc | Endpoint |
|---|---|
| 36 bến | `GET /api/v1/bus/stations` |
| 18 tuyến | `GET /api/v1/bus/routes` |
| Tìm chuyến | `GET /api/v1/bus/trips` |
| Một chuyến, kèm sơ đồ chỗ | `GET /api/v1/bus/trips/{tripId}` |
| Giữ chỗ 600 giây | `POST /api/v1/bus/trips/{tripId}/hold` |
| **Báo giá** | `POST /api/v1/bus/quote` |
| Tạo đơn, khách lạ cũng được | `POST /api/v1/bookings` |

`TripController` và `CatalogController` không có lớp kiểm quyền — công khai.
`BookingController` dùng `Auth.optional()`, nên đặt vé không bắt đăng nhập.

Hợp đồng đầy đủ: `futa-bus/docs/mimi-integration.md`,
`futa-bus/docs/MIMI-API.md` (31 KB, mọi ví dụ lấy từ 33 lời gọi thật),
và `futa-bus/docs/mimi-tool-schemas.json` (26 tool).

### Tiền do đối tác tính

Đừng tự cộng ở phía MiMi. Highland tính lại giỏ mỗi lần và trả `issues[]`.
Bus có `POST /bus/quote` là nguồn duy nhất, lệch giá trả `409 PRICE_CHANGED`.

### Đừng cho Agent gọi

| Đường dẫn | Vì sao |
|---|---|
| `/payments/{id}/simulate` (cả hai sandbox) | Agent tự tiêu tiền của khách |
| `/api/v1/admin/**` | Xoá dữ liệu, hoàn tiền, nạp lại DB |
| Highland: `/store/**`, `/shipper/**` | Không phải việc của khách |
| Bus: `/staff/**`, `/driver/**` | Không phải việc của khách |

---

## 9. Phía sandbox cần sửa gì

### Highland — 1 việc: cổng web đụng nhau

**Web Highland và web MiMi đang tranh cùng cổng 5173.** Không bật được cả hai cùng lúc.

| App | Web | API | Khai ở đâu |
|---|---|---|---|
| MiMi | **5173** | 8765 | không khai, mặc định Vite |
| **Highland** | **5173** ⚠️ | 8080 | `highland/frontend/vite.config.ts` dòng 72 và 76 |
| FUTA Bus | 5174 ✅ | 8081 | `strictPort: true` |

**Đề nghị:** Highland dời web sang **5175**. CORS của Highland đã cho sẵn
`localhost:5175`, nên không phải sửa gì thêm. Sửa 2 dòng, một file.

### FUTA Bus — 1 việc: CORS chưa cho cổng của MiMi

`futa-bus/backend/src/main/resources/application.yml` dòng **44**:

```yaml
cors-origins: ${SANDBOX_CORS_ORIGINS:http://localhost:5174}
```

| Sandbox | CORS cho phép |
|---|---|
| Highland | `5173`, `5174`, `5175` |
| **FUTA Bus** | **chỉ `5174`** |

**Chỉ cần sửa nếu** web MiMi gọi thẳng sang bus từ trình duyệt.
Đi đường backend-sang-backend (`partner_bus.py`) thì không cần.
Đổi được bằng biến môi trường, không phải sửa code.

### Những thứ hai sandbox đã sẵn

| Việc | Highland | Bus |
|---|---|---|
| Đọc danh mục cần token? | Không | Không |
| Đặt đơn cần token? | Không | Không |
| Dữ liệu mẫu khi bật app | Đủ, 77/77 ảnh trả 200 | Đủ, 74/74 ảnh trả 200 |
| Hợp đồng API cho MiMi | Có | Có, kèm 26 tool schema |

---

## 10. Tóm lại, theo thứ tự nên làm

| # | Việc | Mức | Chỗ |
|---|---|---|---|
| 1 | `ui.action` thêm `surface` | **nặng** | `backend/mimi/session.py:464` |
| 2 | Thêm ô số khách, hoặc bỏ `count` khỏi trường hợp lệ | **nặng** | `BusTaskSurface.tsx` / `ui_actions.py:45` |
| 3 | Bỏ một trong hai bộ dữ liệu xe | **nặng** | `fixtures/services.json` vs `mocks/futaBooking.ts` |
| 4 | Viết `partner_highland.py` và `partner_bus.py` | **nặng** | `backend/mimi/` |
| 5 | Đồng bộ danh sách surface cho cả 3 dịch vụ | vừa | `tools.py:50,234` vs `ui_actions.py:50` |
| 6 | Thống nhất giới hạn số khách | vừa | `tools.py:39` vs `ui_actions.py:88` |
| 7 | MiMi nói 3 chuyến, UI có 4 | vừa | `tools.py:230` |
| 8 | Bỏ điều kiện tuyến ghi cứng | vừa | `tools.py:229` |
| 9 | Hỏi quán trước khi gửi `update_ui` | vừa | luồng hội thoại Highland |
| 10 | `payload.get('text','')` | vừa | `scripts/smoke_stt.py:52` |
| 11 | Giọng mẫu đọc từ biến môi trường | vừa | `scripts/smoke_vad.py:18` |
| 12 | Cập nhật selector test cũ | nhẹ | `multi-service.spec.ts`, `ai-ui-actions.spec.ts:311` |
| 13 | `doctor` bắt lỗi thiếu gói | nhẹ | `scripts/doctor.py:24` |
| 14 | Highland dời web sang 5175 | nhẹ | `highland/frontend/vite.config.ts` |
| 15 | Bus thêm `5173` vào CORS | nhẹ | `futa-bus/.../application.yml:44` |

Việc 1 và 5 dùng chung cho cả ba dịch vụ. Làm trước thì 9 việc còn lại dễ hơn.
