# Làm lại 60 ảnh món theo kiểu ảnh quảng cáo

Ngày 2026-12-01. Người dùng nói: *"lấy mấy ảnh như ảnh quảng cáo ấy, chứ mấy ảnh
sản phẩm hiện tại xấu quá"*.

## Chuyện gì đã xảy ra

Vòng trước tôi cắt nền 60 ảnh món bằng `rembg` rồi dán lên nền kem phẳng. Sai.
Ảnh gốc là ảnh chụp tay từ Wikimedia, cắt nền xong thì:

- ly bị cắt phẳng đáy — `da-xay-matcha`, `nuoc-ep-dua`, `da-xay-dau-sua-chua`
- mảnh vụn lạ bay bên cạnh — `caramel-macchiato-da`, `tra-oi-hong`, `mousse-dao`
- `da-xay-cookies-cream` còn dính một cái croissant ở rìa phải
- bàn tay lơ lửng không có người — `matcha-latte-nong`, `ca-phe-den-da`
- sai món hẳn — `hop-qua-ca-phe` là thiếp sinh nhật, `banh-mi-op-la` chỉ có trứng

Trong khi đó **ảnh danh mục và banner lại đẹp**, vì chúng là ảnh Pexels **để
nguyên**, không cắt. Xem `images/categories/da-xay.jpg`, `nuoc-ep.jpg`,
`tra-trai-cay.jpg`, `ca-phe-kem.jpg`, `banners/promo-gold.jpg`.

## Việc cần làm

Thay cả 60 ảnh món bằng ảnh stock chuyên nghiệp **để nguyên nền**.

### Ảnh đạt yêu cầu

| Tiêu chí | Yêu cầu |
|---|---|
| Món là nhân vật chính | Chiếm ít nhất 60% chiều cao khung sau khi cắt vuông |
| Ánh sáng | Sáng, rõ, kiểu studio. Không ảnh tối om, không mờ nhoè |
| Nền | Sạch và đơn giản: nền trơn, mặt gỗ, mặt đá, hoặc nền nhoè. Không nền rối |
| Đúng món | Đúng loại đồ uống/đồ ăn mà id nói |
| Trọn vẹn | Không cắt cụt ly, không mảnh vụn, không bàn tay rời |
| **Không cắt nền** | Giữ nguyên ảnh gốc. Chỉ cắt vuông và chỉnh sáng nhẹ |

### Nguồn được dùng

Chỉ 3 nguồn này. Cả 3 cho dùng thương mại và cho phép sửa ảnh.

| Nguồn | Cách lấy |
|---|---|
| Pexels | Tìm id, rồi tải `https://images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg?auto=compress&cs=tinysrgb&w=1400` |
| Unsplash | `https://images.unsplash.com/photo-<id>?w=1400&q=80` |
| Pixabay | Đường dẫn ảnh lấy từ trang ảnh |

Tìm id bằng `remote_web_search`, ví dụ `pexels.com photo iced matcha latte glass`.
Trang ảnh Pexels có dạng `pexels.com/photo/<chu-viet>-<id>/` — số cuối là id.
CDN tải được mà **không cần khóa API**; đã kiểm.

### Cấm

| Cấm | Vì sao |
|---|---|
| Shutterstock, Getty, iStock, Adobe Stock, Dreamstime | Ảnh bán tiền, có bản quyền |
| `highlandscoffee.com.vn` và `order.highlandscoffee.com.vn` | Chặn máy tự động, và điều khoản của họ cấm phân phối lại |
| Ảnh có logo, biển hiệu, ly giấy in tên hãng, bao bì có nhãn hiệu thật | Dự án là thương hiệu hư cấu Bamboo Bean |
| `rembg`, tách nền, xoá nền | Chính nó làm hỏng vòng trước |

## Kết quả phải giao

### 1. Ảnh

Ghi vào `D:\highland\.tmp\newimg\` — **đừng ghi vào thư mục ảnh của repo**, tôi tự
cài sau khi xem.

| Thứ | Giá trị |
|---|---|
| Tên file | `<product-id>.jpg`, đúng id được giao |
| Khổ | 800x800, cắt vuông từ giữa món |
| Định dạng | JPEG, chất lượng 82 |
| Dung lượng | Dưới 250 KB mỗi ảnh |

Ổ C gần hết chỗ. Mọi file tạm ghi vào ổ D, đừng ghi vào `%TEMP%` mặc định.

### 2. Bảng ghi nguồn

Ghi `D:\highland\.tmp\newimg\credits-<nhóm>.json`, một dòng mỗi ảnh:

```json
{"id":"ca-phe-sua-da","subject":"Vietnamese iced coffee in a tall glass",
 "match":"exact","source":"https://www.pexels.com/photo/...-36034362/",
 "license":"Pexels License","author":"Nguyen Tien Thinh"}
```

`match` là `exact` khi ảnh đúng món, `approx` khi chỉ gần đúng. **Nói thật.**
Ảnh nào không tìm được ảnh đạt yêu cầu thì ghi `"skip": true` kèm lý do, đừng
nhận ảnh xấu cho đủ số.

### 3. Tự kiểm bằng mắt

Mỗi ảnh sau khi lưu phải **mở ra xem** bằng công cụ đọc file ảnh. Kiểm đúng món,
món là nhân vật chính, không cụt, không mảnh vụn. Ảnh không đạt thì tìm ảnh khác.
Đừng báo xong khi chưa xem.

### 4. Báo lại

Một bảng: số ảnh làm được, số `exact`, số `approx`, số bỏ qua kèm lý do.

## Không làm

- Không sửa file nguồn Java, TypeScript, SQL, CSS
- Không sửa `CREDITS.md` của repo
- Không chạy `mvn`, `npm run build`, không khởi động lại backend
- Không gọi `/admin/reset`
- Không commit, không push

Tôi (phiên chính) sẽ xem ảnh, cài vào repo, gộp bảng nguồn, build lại và commit.
