# Lỗi khi MiMi tương tác với Highland — và cần sửa gì

Ngày kiểm: **02/12/2026**. Người kiểm: phía sandbox Highland (Bamboo Bean Coffee).
Nhánh kiểm: `main` của `lhducc/mimi-ai`, commit `073f6a1`.

Doc này gửi cho **đội MiMi**. Mọi chỗ cần sửa đều nằm trong `mimi-ai/`.
**Highland không phải đổi dòng code nào.**

---

## 1. Kiểm bằng cách nào

Không đọc tài liệu rồi suy ra. Chạy thật, lấy số liệu thật.

| Việc | Cách làm |
|---|---|
| Dựng môi trường | Python 3.13.17, venv mới, `backend/requirements.lock.txt` |
| Model giọng nói | Tải đủ 4 bộ: Silero VAD, codec MOSS, d3 TTS, VietASR |
| LLM | DeepSeek `deepseek-flash`, gọi thật, có trả phí |
| Hội thoại | Playwright mở Chromium thật, đọc từng khung WebSocket |
| Bằng chứng | `tool.result`, `ui.action`, `ui.result`, ảnh màn hình |

Trạng thái backend lúc kiểm, đọc từ `GET /api/health`:

```json
{"capabilities": {"llm": true, "tts": true, "stt": true, "demoTools": true},
 "modelsLoaded": {"tts": true, "stt": true}}
```

---

## 2. Cái gì chạy, cái gì không

| Việc | Kết quả |
|---|---|
| Mở dịch vụ Highland bằng lời | ✅ `show_service ok=true` |
| Đọc catalog | ✅ `catalog ok=true` |
| Thêm món vào giỏ bằng lời | ✅ `update_ui ok=true` |
| Đổi tuỳ chọn (ít đá, ít ngọt) | ✅ `update_ui ok=true` |
| Sang bước Kiểm tra đơn | ✅ `update_ui ok=true` |
| MiMi đọc câu trả lời | ✅ có `audio.chunk` |
| **Lệnh UI đầu tiên** | ❌ hay trượt, phải thử lại |
| **Món lấy từ Highland thật** | ❌ đang dùng 2 món bịa |
| **Gửi đơn sang Highland** | ❌ chưa có |

Hội thoại 3 lượt đã chạy trọn:

| Lượt | Người nói | MiMi đáp |
|---|---|---|
| 1 | Đặt Highlands hai ly phin sữa đá size vừa, nhận tại Nguyễn Huệ | Đã điền 2 ly Phin sữa đá size M, nhận tại Nguyễn Huệ… |
| 2 | Cho mình ít đá ít ngọt nhé | Đã cập nhật 2 ly Phin sữa đá size M, ít đá và ít ngọt… |
| 3 | Kiểm tra đơn giúp mình | Đơn nháp hiện có 2 ly Phin sữa đá size M, ít đá, ít ngọt… tổng 78.000 đồng |

---

## 3. Lỗi 1 — `ui.action` không mang `surface`

**Mức: nặng.** Đây là lý do lệnh UI đầu tiên hay trượt.

**Chỗ:** `mimi-ai/backend/mimi/session.py`, dòng **464**.

```python
await emit('ui.action', {'catalogVersion': 'mimi-sandbox-v1',
    'actionId': action_id, 'service': service, 'patch': patch,
    'expectedRevision': self.ui_context['revision'] if self.ui_context['service'] == service else None})
```

Nó gửi `service` và `patch`, **không gửi `surface`**.

So sánh với `mimi-ai/backend/mimi/tools.py` dòng **237**, chỗ này thì có:

```python
ui = {'catalogVersion': CATALOG['version'], 'service': args.service, 'surface': args.surface}
```

**Quan sát thật.** Mọi `ui.action` đọc được từ WebSocket đều ra `surface=undefined`:

```
ui.proposal  service=highlands  surface=menu
ui.action    service=highlands  surface=undefined
ui.action    service=highlands  surface=undefined
ui.action    service=highlands  surface=undefined
```

Và chuỗi `tool.result` tương ứng:

```
show_service ok=true
update_ui    ok=false     <- lệnh đầu trượt
update_ui    ok=true
update_ui    ok=true
```

**Đề nghị sửa:** thêm `surface` vào payload `ui.action`, lấy từ `patch['step']`
hoặc từ surface đang mở trong `self.ui_context`. Nếu client không cần `surface`
thì nên bỏ hẳn khỏi hợp đồng, đừng để nó là `undefined` — khi đó không ai phân biệt
được "thiếu trường" với "chưa mount UI".

**Lưu ý:** lần trượt đầu có thể chỉ là UI chưa mount xong. Nhưng hiện tại
không có cách nào tách hai nguyên nhân, vì `ui.result` trả về cùng một kiểu lỗi.
Nên trả mã lỗi khác nhau cho "chưa mount" và "payload thiếu trường".

---

## 4. Lỗi 2 — danh sách surface của Highland lệch nhau

**Mức: vừa.** MiMi không mở trực tiếp được bước Kiểm tra đơn.

Hai file khai báo khác nhau cho cùng một dịch vụ:

| File | Dòng | Khai báo |
|---|---|---|
| `mimi-ai/backend/mimi/ui_actions.py` | 52 | `'highlands': {'menu', 'review'}` |
| `mimi-ai/backend/mimi/tools.py` | 234 | `'highlands': ('menu',)` |

`tools.py`:

```python
allowed = {'cinema': ('theaters', 'movies', 'times', 'seats'), 'bus': ('search',), 'highlands': ('menu',)}
if args.surface not in allowed[args.service]:
    raise ValueError('Unsupported surface')
```

Vì `show_service` chỉ cho `menu`, MiMi phải lách qua `update_ui` kèm trường `step`
để sang bước `review`. Hợp đồng `tools.py` dòng 50 cũng không có `review`:

```python
surface: Literal['theaters', 'movies', 'times', 'seats', 'search', 'menu']
```

**Đề nghị sửa:** thêm `review` vào cả `Literal` ở dòng 50 và `allowed` ở dòng 234.

Đây cùng loại lỗi với ghi chú trong `mimi-ai/docs/handoff-2026-12-01.md`:
*"lệnh AI đổi ngày phim bị validator backend từ chối vì `date` chưa nằm trong
các trường cinema được phép"*. Nên đồng bộ một lần cho cả 3 dịch vụ.

---

## 5. Lỗi 3 — catalog Highland là 2 món bịa

**Mức: nặng.** Đây là lỗi lớn nhất về mặt dữ liệu.

**Chỗ:** `mimi-ai/backend/mimi/business/sandbox.py`. Chính file đó ghi ở dòng 3:

> `Replace this adapter with partner API clients later; MiMi does not own catalog CRUD.`

Nó đọc file tĩnh `mimi-ai/fixtures/services.json`, không gọi HTTP sang Highland.

**Quan sát thật.** `GET /api/v1/catalog/highlands` trên backend MiMi trả về:

```json
{"demo": true, "catalogVersion": "mimi-sandbox-v1",
 "products": [
   {"id": "coffee", "brand": "Highlands", "title": "Phin sữa đá",
    "subtitle": "Cà phê đậm vị · cỡ vừa", "price": 39000, "art": "coffee"},
   {"id": "latte", ...}
 ]}
```

**2 món.** Highland thật có **60 món, 10 danh mục, 142 kích cỡ, 13 voucher**.

Đã dò toàn bộ file Python của MiMi: chỗ duy nhất gọi HTTP ra ngoài là
`mimi-ai/backend/mimi/providers.py`, và nó gọi DeepSeek. Không có dòng nào
trỏ tới Highland.

MiMi đã có `mimi-ai/backend/mimi/partner_cinema.py` cho rạp phim.
**Chưa có `partner_highland.py`.**

**Đề nghị sửa:** viết `partner_highland.py` theo mẫu `partner_cinema.py`,
gọi sang Highland. Mục 9 bên dưới liệt kê sẵn endpoint.

Ngoài ra `GET /api/v1/availability/{service}` của MiMi hiện chỉ có `bus` và
`cinema`. Nên thêm nhánh cho Highland, hoặc nói rõ Highland không cần kiểm tồn.

---

## 6. Lỗi 4 — `smoke_stt.py` chết trước khi in kết quả

**Mức: vừa.** Không test được STT bằng lệnh có sẵn.

**Chỗ:** `mimi-ai/backend/scripts/smoke_stt.py`, dòng **52**.

```python
async def emit(kind, payload):
    events.append({'type': kind, 'text': payload['text'], 'elapsedSeconds': ...})
```

Nó đọc `payload['text']` cho **mọi** sự kiện. Nhưng
`mimi-ai/backend/mimi/stt.py` dòng 84 phát `input.end` không có `text`:

```python
await emit('input.end', {'reason': 'speech-end'})
```

Kết quả `npm run voice:smoke-stt`:

```
File "backend/scripts/smoke_stt.py", line 52, in emit
    events.append({'type': kind, 'text': payload['text'], ...})
KeyError: 'text'
```

**Đề nghị sửa:** `payload.get('text', '')`.

STT bản thân nó **không lỗi**. Sửa một chữ rồi chạy lại, vòng
nói-rồi-nghe-lại đạt 4/4:

| MiMi nói (d3) | MiMi nghe lại (VietASR) |
|---|---|
| Mình chưa xác nhận đặt vé. Bạn kiểm tra lại thông tin giúp mình nha. | Mình chưa xác nhận đặt vé, bạn kiểm tra lại thông tin giúp mình nha. |
| Bạn chọn hai ghế liền nhau ở Cinestar Quốc Thanh nhé. | Bạn chọn hai giấy liền nhau ở **Xin Quốc Thanh** nhé. |

Câu 2 sai tên riêng — đúng như `backend/README.md` đã ghi trước.

---

## 7. Lỗi 5 — đường dẫn giọng mẫu ghi cứng vào ổ E

**Mức: vừa.** Máy mới không chuẩn bị được giọng nói.

**Chỗ:** `mimi-ai/backend/scripts/smoke_vad.py`, dòng **18**.

```python
source = Path('E:/Donwload/MiMi_Voice.wav')
```

`mimi-ai/backend/model-manifest.json` cũng ghi
`"referenceSource": "E:/Donwload/MiMi_Voice.wav"`.

Máy nào không có ổ E thì `npm run voice:smoke-vad` chết, nên không tạo được
`backend/artifacts/reference.wav`, nên TTS không chạy.

**Đề nghị sửa:** đọc từ biến `MIMI_REFERENCE_AUDIO`, mặc định rơi về một file
giọng đã nằm trong repo.

**Đi đường khác để test:** dùng giọng MiMi có sẵn trong repo,
`mimi-ai/video/public/audio/voice/launch-v3/opening-synced.wav` (28 giây, 48 kHz).
VAD chạy tốt trên nó: 590/876 khung có tiếng, nhiễu lúc im lặng tối đa 0.039,
RTF 0.0044. Không sửa file nào của repo.

---

## 8. Lỗi 6 — test Highland ở màn Calling đã lỗi thời

**Mức: nhẹ.** Test đỏ nhưng app không sai.

| Bộ test | Kết quả |
|---|---|
| `frontend/tests/highlands-v2.spec.ts` | **10/10 đạt** |
| `frontend/tests/ai-ui-actions.spec.ts` (bài Highland fixture) | **1/1 đạt** |
| `frontend/tests/multi-service.spec.ts` | 7 trượt |
| `frontend/tests/partner-modules.spec.ts` | 1 trượt (Jollibee) |
| 4 bài `MIMI_LIVE_UI=1` | 1 đạt, 3 trượt |
| `npm run test:backend` | **137 đạt** |

Bài Highland trượt, `multi-service.spec.ts` dòng 199:

```
Error: locator.click: Test timeout of 30000ms exceeded.
  waiting for getByRole('button', { name: 'Thêm Phin sữa đá', exact: true })
```

Bài live trượt vì selector cũ, ví dụ `select[name=count]` không còn trong UI.

**Đề nghị sửa:** cập nhật selector theo FE hiện tại, hoặc đánh dấu các bài v1
là đã lỗi thời. Hiện không ai phân biệt được "app vỡ" với "test cũ".

---

## 9. Highland đã cho sẵn những gì

Backend Highland chạy ở **cổng 8080**. Gọi từ backend MiMi sang backend Highland,
nên **không cần mở CORS**.

### Đọc thực đơn — MiMi cần nhất

| Việc | Endpoint |
|---|---|
| 10 danh mục | `GET /api/v1/beverage/categories` |
| 60 món, kèm size và tuỳ chọn | `GET /api/v1/beverage/products` |
| Một món | `GET /api/v1/beverage/products/{productId}` |
| Món bán chạy | `GET /api/v1/beverage/products/trending?store_id=&limit=` |
| Danh sách quán | `GET /api/v1/beverage/stores` |
| Một quán | `GET /api/v1/beverage/stores/{storeId}` |
| Khu vực quán | `GET /api/v1/beverage/store-areas` |
| 13 voucher | `GET /api/v1/beverage/promotions` |

Trả về của `products` dùng **snake_case**, không phải camelCase:

```json
{"id": "ca-phe-sua-da", "category_id": "ca-phe", "name": "Cà Phê Sữa Đá",
 "description": "Cà phê phin rang đậm nhỏ giọt chậm, hòa với sữa đặc…",
 "image_url": "/images/products/ca-phe-sua-da.jpg", "available": true,
 "price_from": 29000,
 "sizes": [{"code": "S", "label": "Nhỏ", "price": 29000},
           {"code": "M", "label": "Vừa", "price": 39000},
           {"code": "L", "label": "Lớn", "price": 45000}],
 "tags": ["best-seller", "ca-phe-phin"]}
```

### Giỏ hàng — tiền do Highland tính

| Việc | Endpoint |
|---|---|
| Xem giỏ | `GET /api/v1/beverage/carts/{cartId}` |
| Thêm món | `POST /api/v1/beverage/carts/{cartId}/items` |
| Sửa món | `PATCH /api/v1/beverage/carts/{cartId}/items/{itemId}` |
| Xoá món | `DELETE /api/v1/beverage/carts/{cartId}/items/{itemId}` |
| Sửa giỏ | `PATCH /api/v1/beverage/carts/{cartId}` |
| Nhập mã giảm | `POST /api/v1/beverage/carts/{cartId}/promotion` |
| Bỏ mã giảm | `DELETE /api/v1/beverage/carts/{cartId}/promotion` |
| Mã nào dùng được | `GET /api/v1/beverage/carts/{cartId}/promotions` |
| Đặt lại đơn cũ | `POST /api/v1/beverage/carts/from-order` |

Giỏ trả về `ready_to_checkout` và `issues[]`. **Đừng tự tính tiền ở phía MiMi** —
Highland tính lại mỗi lần.

### Đơn và trả tiền

| Việc | Endpoint |
|---|---|
| Tạo đơn | `POST /api/v1/beverage/orders` |
| Xem đơn | `GET /api/v1/beverage/orders/{orderId}` |
| Hủy đơn | `POST /api/v1/beverage/orders/{orderId}/cancel` |
| Theo dõi đơn | `GET /api/v1/beverage/orders/{orderId}/tracking` |
| Tạo thanh toán | `POST /api/v1/payments` |

### Tài khoản

`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `GET /api/v1/me/orders`,
`GET /api/v1/me/addresses`, `GET /api/v1/me/loyalty`, `GET /api/v1/me/vouchers`,
`GET /api/v1/me/notifications`.

### Đừng cho Agent gọi

| Đường dẫn | Vì sao |
|---|---|
| `/api/v1/sandbox/payments/{id}/simulate` | Agent tự tiêu tiền của khách |
| `/api/v1/admin/**` | Xoá dữ liệu, hoàn tiền, nạp lại DB |
| `/api/v1/store/**`, `/api/v1/shipper/**` | Không phải việc của khách |

### Không cần token để đọc thực đơn

`AuthInterceptor` của Highland chỉ chặn 4 nhánh:

```java
if (path.startsWith("/api/v1/me/"))      { ... }
else if (path.startsWith("/api/v1/shipper/")) { ... }
else if (path.startsWith("/api/v1/store/"))   { ... }
else if (path.startsWith("/api/v1/admin/"))   { ... }
```

Nên toàn bộ `/api/v1/beverage/**` — thực đơn, giỏ hàng, đơn — **công khai, không cần token**.
MiMi đọc được ngay, không cần tài khoản.

Chỉ khi cần hồ sơ hay đơn của một người cụ thể thì mới phải
`POST /api/v1/auth/login` rồi gửi `Authorization: Bearer <token>`.

### CORS đã mở sẵn cho MiMi

`backend/src/main/resources/application.yml` dòng 65:

```yaml
cors-allowed-origins: ${SANDBOX_CORS_ORIGINS:http://localhost:5173,http://localhost:5174,http://localhost:5175}
```

Web MiMi chạy ở `localhost:5173`, đã nằm trong danh sách. Gọi từ backend sang
backend thì cũng không cần CORS.

### Khởi động Highland

Bật lên là có đủ dữ liệu mẫu và ảnh, không cần chạy script nào.
DB trống thì Flyway tạo bảng, `SeedService` nạp dữ liệu, 78 ảnh nằm trong jar.
Đã kiểm: 77/77 đường dẫn ảnh trong DB trả 200.

Chi tiết hợp đồng API đầy đủ: `highland/docs/api-v2-contract.md`.

---

## 10. Một điều về cách hỏi

Kết quả đổi theo cách người dùng nói. Ba lần thử:

| Câu nói | Kết quả |
|---|---|
| "…size vừa, **nhận tại Nguyễn Huệ**" | `update_ui=true` ngay, thêm món xong |
| "…size vừa" (không nói quán) | `update_ui=false`, MiMi hỏi lại quán, giỏ trống |
| "hai ly phin sữa đá cỡ vừa" | lệnh đầu trượt, thử lại mới được |

Nói kèm tên quán thì chạy. Không nói quán thì lệnh đầu trượt.

**Đề nghị:** khi chưa biết quán, MiMi nên mở màn chọn quán trước, rồi mới
gửi `update_ui`. Hiện nó gửi `update_ui` trước, trượt, rồi mới hỏi.

---

## 11. Chuẩn bị môi trường — 3 chỗ dễ sập

| Chỗ | Chi tiết |
|---|---|
| Python | Phải **3.13**. Trên 3.14 thì `pip install viet-asr==0.1.0` báo `No matching distribution found` |
| `HF_TOKEN` | Cần quyền đọc repo khoá `blaze-voice-ai/vienue-v3-turbo-enhanced` |
| Giọng mẫu | Xem lỗi 5 ở trên |

Model tải về nặng **601 MB**. Không nằm trong Git.

`npm run ai:doctor` cũng chết nếu thiếu `vieneu`, vì
`mimi-ai/backend/scripts/doctor.py` dòng 24 gọi `importlib.metadata.version('vieneu')`
mà không bắt lỗi. Nên bắt `PackageNotFoundError` và báo "chưa cài" thay vì sập —
doctor là công cụ để chẩn đoán máy chưa cài xong.

---

## 12. Tóm lại, MiMi cần sửa gì

| # | Việc | Mức | Chỗ |
|---|---|---|---|
| 1 | `ui.action` thêm `surface` | nặng | `backend/mimi/session.py:464` |
| 2 | Thêm `review` vào surface của Highland | vừa | `backend/mimi/tools.py:50,234` |
| 3 | Viết `partner_highland.py`, bỏ fixture 2 món | nặng | `backend/mimi/business/sandbox.py` |
| 4 | `payload.get('text','')` | vừa | `backend/scripts/smoke_stt.py:52` |
| 5 | Giọng mẫu đọc từ biến môi trường | vừa | `backend/scripts/smoke_vad.py:18` |
| 6 | Cập nhật selector test cũ | nhẹ | `frontend/tests/multi-service.spec.ts` |
| 7 | Doctor bắt lỗi thiếu gói | nhẹ | `backend/scripts/doctor.py:24` |
| 8 | Hỏi quán trước khi gửi `update_ui` | vừa | luồng hội thoại |

## 13. Phía Highland

**Không có lỗi code nào.** Đã kiểm:

| Việc | Kết quả |
|---|---|
| Thực đơn cần token? | Không. `/api/v1/beverage/**` công khai |
| CORS cho MiMi? | Đã mở sẵn `localhost:5173` |
| Dữ liệu mẫu khi bật app | Đủ. 60 món, 78 ảnh, 77/77 ảnh trả 200 |
| Hợp đồng API | Có, `highland/docs/api-v2-contract.md` |

### Một chỗ cần hai bên thống nhất: cổng web

**Web Highland và web MiMi đang tranh cùng cổng 5173.** Không bật được cả hai cùng lúc.

| App | Cổng web | Khai ở đâu |
|---|---|---|
| MiMi | 5173 | không khai, đây là mặc định của Vite |
| **Highland** | **5173** | `highland/frontend/vite.config.ts`, `port: 5173` và `preview: { port: 5173 }` |
| FUTA Bus | 5174 | đã dời |

Cổng API thì không đụng nhau: MiMi 8765, Highland 8080, Bus 8081.

**Đề nghị:** Highland dời web sang **5175**. Lý do chọn Highland dời:

1. MiMi là app chính, đang dùng mặc định của Vite.
2. CORS của Highland đã cho sẵn `localhost:5175`, nên không phải sửa gì thêm.
3. Sửa 2 dòng trong một file, không ảnh hưởng backend.

### Một chỗ MiMi có thể cần, nếu web MiMi gọi Highland trực tiếp

`mimi-ai/frontend/vite.config.ts` có proxy cho 3 rạp phim:

```ts
'/partner-cinema/cinestar': { target: 'http://127.0.0.1:8088', ... }
'/partner-cinema/cgv':      { target: 'http://127.0.0.1:8089', ... }
'/partner-cinema/lotte':    { target: 'http://127.0.0.1:8091', ... }
```

**Không có `/partner-highland`.** Nếu đi theo kiểu backend MiMi gọi backend Highland
(như `partner_highland.py` ở lỗi 3) thì không cần proxy này.
