# Nâng cấp catalog, ảnh, voucher và giao diện

Yêu cầu của người dùng ngày 2026-12-01: *"phần category hay thức ăn đồ uống và ảnh, mình
phải làm giống highlands, ảnh đẹp, category giống, tên sản phẩm hay, voucher ổn nhé...
**không cần copy nhé, chỉ cần làm chuyên nghiệp**, mọi giao diện phải chuyên nghiệp"*.

---

## 0. Thương hiệu — KHÔNG đổi lại

Dự án này **đã được đổi tên thành Bamboo Bean Coffee**, một thương hiệu hư cấu, ở commit
`99b4f9d`. Lý do ghi trong commit đó:

- Mọi chữ Highlands hiện cho người dùng là nhãn hiệu có bản quyền.
- 7 ảnh có logo hoặc biển hiệu của hãng khác đã bị thay.
- 17 món mang dấu ấn riêng của Highlands đã đổi sang tên chung.

Bản Bamboo Bean đã nằm trên nhánh `main` của repo chung (`lhducc/mimi-ai`), commit
*"feat: Bamboo Bean Coffee sandbox"*.

Người dùng nói rõ **"không cần copy"**. Vậy:

| Làm | Không làm |
|---|---|
| Giữ tên **Bamboo Bean Coffee** | Đổi lại thành Highlands |
| Học **cách tổ chức** danh mục của chuỗi cà phê thật | Copy tên món của Highlands |
| Đặt tên món hay, nghe ngon, của mình | Dùng tên món đặc trưng của hãng khác |
| Ảnh đẹp, giấy phép tự do | Ảnh có logo hãng khác |
| Voucher theo mẫu bậc thang thật | Copy nguyên mã của họ |

Không đọc được thực đơn trên `order.highlandscoffee.com.vn` vì trang đó dựng bằng
JavaScript, và trình duyệt chưa cài trên máy này. Chỉ đọc được phần voucher: họ dùng mẫu
**bậc thang theo giá trị hóa đơn** — `BIGORDER5%` / `10%` / `15%` / `20%` cho hóa đơn từ
1 / 2,5 / 5 / 8 triệu, và **loại trừ bình giữ nhiệt với cà phê đóng gói**. Mẫu đó là thứ
đáng học.

---

## 1. Danh mục — hiện có 4, nâng lên 9

Hiện tại: `ca-phe`, `tra`, `da-xay`, `khac`. Quá thô cho một chuỗi thật.

Danh mục mới, đúng cách một chuỗi cà phê Việt chia menu:

| id | Tên | Mô tả ngắn | Số món |
|---|---|---|---|
| `ca-phe` | Cà Phê | Phin truyền thống và cà phê máy | 9 |
| `ca-phe-kem` | Cà Phê Kem | Cà phê phủ lớp kem sữa mịn | 5 |
| `tra-trai-cay` | Trà Trái Cây | Trà ủ lạnh cùng trái cây và thạch | 8 |
| `tra-sua` | Trà Sữa | Trà sữa và trân châu | 5 |
| `da-xay` | Đá Xay | Đá xay mát lạnh, phủ kem tươi | 6 |
| `matcha-choco` | Matcha & Chocolate | Matcha Nhật và cacao nguyên chất | 5 |
| `nuoc-ep` | Nước Ép & Soda | Nước ép tươi và soda trái cây | 5 |
| `banh` | Bánh Ngọt | Bánh ngọt dùng kèm đồ uống | 6 |
| `do-an` | Bánh Mì & Đồ Ăn | Bánh mì, món mặn ăn nhanh | 5 |
| `dong-goi` | Cà Phê Đóng Gói & Quà Tặng | Cà phê rang xay, bình giữ nhiệt, hộp quà | 6 |

Tổng **60 món**, tăng từ 43. Thứ tự danh mục đúng như bảng trên.

`dong-goi` là danh mục quan trọng: nó là lý do voucher có điều kiện loại trừ, giống trang
thật. Món trong đó **không có size, không có topping**, và **không được giảm giá**.

Giữ nguyên id của 4 danh mục cũ (`ca-phe`, `tra` → đổi thành `tra-trai-cay`, `da-xay`,
`khac` → đổi thành `banh`) để ảnh cũ còn dùng được chỗ nào thì dùng.

## 2. Món — đặt tên chuyên nghiệp

Nguyên tắc đặt tên:

1. **Nói đúng món đó là gì**, đọc là hình dung được vị.
2. **Tiếng Việt tự nhiên**, không dịch cứng từ tiếng Anh.
3. **Không trùng tên đặc trưng của hãng khác.** Không dùng "PhinDi", "Freeze",
   "Trà Sen Vàng", "Phúc Long", "Bạc Xỉu" thì được vì đó là tên gọi chung.
4. Có tên dòng riêng của mình thì dùng nhất quán, ví dụ dòng cà phê kem đặt tên
   **"Cà Phê Kem <vị>"**.

Mỗi món phải có:

| Trường | Yêu cầu |
|---|---|
| `name` | Như trên |
| `description` | **1–2 câu, nói về vị và nguyên liệu**, không phải lời quảng cáo rỗng. Hiện nhiều món mô tả quá ngắn hoặc trống. Đây là chỗ làm nên vẻ chuyên nghiệp |
| `base_price` | Hợp lý theo mặt bằng: cà phê phin 29–45k, cà phê máy 45–65k, trà trái cây 45–65k, đá xay 55–75k, bánh 25–45k, bánh mì 35–55k, đóng gói 90–350k |
| `image_url` | `/images/products/<id>.jpg` |
| size | Nước: S / M / L với mức cộng thêm. Bánh và đóng gói: không size |
| nhóm tùy chọn | Nước: đá, đường, topping. Món mặn: không |
| `is_available` | Để **2 món hết hàng** để thử lỗi |

Giữ `43` món cũ nếu tên đã ổn, sửa mô tả cho hay, rồi thêm cho đủ 60.

## 3. Nhóm tùy chọn — nói rõ hơn

Hiện có đá, đường, topping. Nâng thành:

| Nhóm | Bắt buộc | Lựa chọn |
|---|---|---|
| Lượng đá | Có, với món lạnh | Không đá, Ít đá, Đá bình thường |
| Lượng đường | Có, với món lạnh | 0%, 30%, 50%, 70%, 100% |
| Topping | Không, chọn nhiều | Trân châu trắng (+10k), Thạch dừa (+10k), Thạch trái cây (+10k), Kem phô mai (+15k), Shot cà phê thêm (+15k), Kem tươi (+12k) |
| Độ nóng | Có, với món nóng | Nóng vừa, Nóng |

Mỗi lựa chọn phải có tên tiếng Việt đầy đủ, không viết tắt.

## 4. Voucher — 13 mã, chia 3 nhóm rõ ràng

Hiện tại có 13 mã nhưng lẫn lộn. Chia lại:

### 4.1 Bậc thang theo hóa đơn — học từ trang thật

| Mã | Giảm | Đơn từ | Loại trừ |
|---|---|---|---|
| `BBORDER5` | 5% | 200.000đ | danh mục `dong-goi` |
| `BBORDER10` | 10% | 400.000đ | danh mục `dong-goi` |
| `BBORDER15` | 15% | 700.000đ | danh mục `dong-goi` |

Ba mã này cần **điều kiện loại trừ danh mục**, là thứ backend chưa có. Thêm nó.
Điều kiện phải hiện cho khách đọc, đúng kiểu trang thật ghi "Áp dụng cho tất cả sản phẩm
trừ Bình/Ly giữ nhiệt, Cà Phê Đóng Gói".

### 4.2 Mã dùng được, để demo chạy đẹp

| Mã | Giảm | Điều kiện |
|---|---|---|
| `BBSANDBOX5` | 5% | Đơn từ 100.000đ |
| `GIAM20K` | 20.000đ | Đơn từ 99.000đ |
| `FREESHIP` | Miễn phí ship | Đơn giao từ 60.000đ |
| `NEWUSER` | 30% | Chỉ đơn đầu tiên |
| `TRAME` | 15% | Chỉ danh mục trà |
| `GOLDONLY` | 10% | Chỉ hạng Vàng trở lên |
| `HAPPYHOUR` | 20% | Khung giờ 14:00–17:00 |

### 4.3 Mã cố ý hỏng, để thử câu báo lỗi

| Mã | Lỗi |
|---|---|
| `CHAOHE` | Chưa tới ngày |
| `TETSALE` | Hết hạn |
| `FLASH50` | Hết lượt |

Mỗi voucher cần `label` ngắn và `description` ghi rõ điều kiện, như trang thật.

## 5. Ảnh — 60 món, 10 danh mục, banner

Đây là phần làm nên cảm giác chuyên nghiệp nhất.

### Đường dẫn

```
/images/categories/<categoryId>.jpg     10 ảnh
/images/products/<productId>.jpg        60 ảnh
/images/banners/<slug>.jpg              banner trang chủ và khuyến mãi
```

### Yêu cầu chất lượng — quan trọng hơn số lượng

| Tiêu chí | Yêu cầu |
|---|---|
| Nội dung | **Đúng món**. Cà phê sữa đá phải là ly cà phê sữa đá, không phải ly latte nóng |
| Khung ảnh | Vuông hoặc 4:3, món ở giữa, cắt gọn |
| Nền | Sạch, không rối. Tránh ảnh có mặt người làm nền |
| Ánh sáng | Sáng, rõ. Không ảnh tối, không ảnh mờ |
| **Nhất quán** | Cả bộ ảnh món phải trông như một bộ: cùng kiểu nền sáng, cùng góc. Đây là thứ phân biệt chuyên nghiệp với chắp vá |
| Logo hãng khác | **Tuyệt đối không.** Không ly có logo, không biển hiệu, không cốc giấy có tên hãng |
| Kích thước | Cạnh dài tối đa 1200px, dưới 250 KB, JPEG chất lượng ~82 |
| Giấy phép | Unsplash, Pexels, Pixabay, Wikimedia Commons. Ghi tác giả và giấy phép từng ảnh |

Ảnh nào hiện tại đã đạt thì giữ. Ảnh nào tối, mờ, sai món, hoặc có logo thì thay.

Cập nhật `CREDITS.md`: mỗi ảnh một dòng, có đường dẫn, nội dung, nguồn, giấy phép, tác giả,
và đánh dấu đúng món hay chỉ gần đúng.

## 6. Giao diện — phải chuyên nghiệp

Người dùng nói **"mọi giao diện phải chuyên nghiệp"**. Những chỗ cần sửa:

### 6.1 Trang thực đơn

- Thẻ món: ảnh tỷ lệ cố định, không méo, không nhảy khi tải. Tên 2 dòng rồi cắt bằng dấu
  ba chấm. Giá nổi rõ. Mô tả 1 dòng xám nhạt.
- Khung xương khi đang tải (skeleton), không để trang nhảy.
- Danh mục: thanh ngang dính trên đầu khi cuộn, danh mục đang xem được tô.
- Món hết hàng: ảnh mờ, nhãn "Hết hàng", không bấm được.
- Khoảng cách đều. Lưới co theo khổ máy: 2 cột trên điện thoại, 4 trên máy tính.

### 6.2 Popup chọn món

- Ảnh lớn trên đầu, mô tả đầy đủ dưới tên.
- Nhóm tùy chọn chia khối rõ, mỗi khối có tiêu đề và dấu bắt buộc.
- Mức cộng thêm hiện ngay cạnh lựa chọn, ví dụ "Trân châu trắng +10.000đ".
- Tổng tiền cập nhật ngay khi chọn.
- Nút thêm vào giỏ dính dưới cùng.

### 6.3 Thẻ voucher

- Hiện rõ: mã, mức giảm, điều kiện. **Không in điều kiện hai lần** — lỗi này đang có.
- Mã không dùng được: xám, kèm lý do.
- Nút copy mã.

### 6.4 Chung

- Một bộ khoảng cách, một bộ bo góc, một bộ cỡ chữ. Không mỗi trang một kiểu.
- Trạng thái trống có hình và câu gợi ý, không để trống trơn.
- Mọi ảnh có `width`/`height` hoặc tỷ lệ cố định để trang không giật khi tải.
- Chữ tiếng Việt đủ dấu, không cắt chữ.

## 7. Không làm

- Không đổi tên thương hiệu về Highlands.
- Không copy tên món, mô tả, hay ảnh của hãng khác.
- Không đổi cấu trúc API đang có — MiMi đang dùng.
- Không viết test (người dùng đã nói).
