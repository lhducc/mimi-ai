# Kiểm tra landing page MiMi

GATE: chưa hoàn tất. Đã gọi taste gate cho `http://127.0.0.1:5173/#landing`. Lần chạy mặc định tạo consistency report với `widths: []`, `notCheckedAt: [1440, 390]`; dừng sau khi không có kết quả tiếp. Thử lại với quyền mở Chrome ngoài sandbox vẫn không có tiến triển và đã dừng. Không coi gate cũ của app hoặc báo cáo chưa kiểm tra là PASS. Không sửa kit, không thêm waiver. Chưa có kết quả đầy đủ của consistency/layout/performance hoặc copy-lint từ gate cho landing.

## Phạm vi triển khai

Kind: software. Theo [kế hoạch](landing-plan.md), landing giữ palette lavender–hồng–tím, Be Vietnam Pro và artwork MiMi đã có. Phần UI tương tác dùng thuật toán và fixture ghế thật của bản demo. Hướng thương hiệu được ưu tiên trước palette/moment/template ngẫu nhiên của taste skill; không thêm shader hoặc ảnh stock không liên quan. Có entrance một lần, hover/press và reduced motion. Không có animation lặp vô hạn.

Giọng: tiếng Việt thân thiện, mô tả bằng tình huống cụ thể. Không có khách hàng, số liệu, testimonial hoặc liên kết đối tác giả. Các con số nhóm 2/3/5 là đầu vào ví dụ; ghế và trạng thái là dữ liệu mô phỏng. Tên MiMi và câu “Bạn cứ nói, MiMi lo!” do người dùng cung cấp, không đặt tên thương hiệu mới. Không thêm form, email đăng ký hay domain canonical khi chưa có thông tin thật.

Landing tại `/` hoặc `/#landing`; app vẫn tại `/#home` và các hash route hiện có. Menu nội trang dùng scroll/focus thay vì hash để không xung đột router. Link demo/menu/hồ sơ mở màn có thật. Footer app desktop có lối quay về landing. Landing có vùng cuộn riêng, không gắn app shell. Backend giữ trống.

## Kiểm tra thực tế

- `npm run check`: TypeScript, ESLint và Vite build đạt.
- `npm run test`: 11 bài đạt sau khi thêm landing, bao gồm toàn bộ booking, demo food/voice và viewport trước đó. Sau chỉnh hành vi về đầu trang, chạy lại 2 bài landing: đều đạt.
- Kiểm tra desktop 1440×900, 1366×768, 1024×768; tablet 768×1024; mobile 390×844 và 320×640.
- Kiểm tra CTA mở demo, quay lại landing, skip link và focus nội dung, menu mobile đóng/mở, chuyển section không đổi route, FAQ, đổi số người và tìm cụm ghế, không lỗi JavaScript hoặc tràn ngang tài liệu.
- Chụp các section khi font và ảnh trong viewport đã tải, dùng reduced motion. Đã xem hero desktop/mobile, sơ đồ desktop và 320px, tiện ích và FAQ desktop; sửa avatar đè tiêu đề, chụp và xem lại.
- Ảnh nằm ở `artifacts/ui/landing-entry-*.png` và `landing-landing-*.png`. Source/test: `frontend/src/pages/landing/` và `frontend/tests/landing.spec.ts`.

## Giới hạn

Chưa có kiểm thử accessibility chuyên dụng, đo hiệu năng đầy đủ, xác minh trên thiết bị vật lý hoặc social share crawler. Artwork PNG gốc còn dung lượng lớn; chưa tạo bản WebP/AVIF responsive. Metadata có title/description và Open Graph type/title/description; chưa đặt domain canonical và ảnh share riêng. Các asset gốc giữ nguyên theo danh mục [assets.md](assets.md), không tải thêm ảnh hay tạo hình mới.

Voice, MoMo, rạp/cửa hàng và cài đặt PWA chưa tích hợp; trạng thái này được ghi ở hero và FAQ. Landing thể hiện định hướng sản phẩm và phạm vi demo, không hứa thực hiện giao dịch thật.
