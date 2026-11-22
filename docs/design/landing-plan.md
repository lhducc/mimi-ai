# Landing page MiMi

Kind: software — landing page cho trợ lý AI voice first MiMi.

Nhận diện: giữ lavender/hồng/tím, Be Vietnam Pro, logo và mascot từ bộ asset của dự án. Brief thương hiệu được ưu tiên trước palette ngẫu nhiên hoặc quy tắc cấm lavender của taste skill. Dùng UI thật được viết bằng React cho minh họa; không cần ảnh stock hay asset AI mới.

Người xem: người muốn hiểu ý tưởng và trải nghiệm bản UI của dự án MoMo TechContest. Hành động chính: “Khám phá bản demo” → `/#home`. Landing tại `/` hoặc `/#landing`, không thay thế home của ứng dụng.

Giọng: MiMi thân thiện, nói tiếng Việt ngắn, giải thích bằng tình huống cụ thể. Không tuyên bố đã có AI voice, API đặt hàng, thanh toán hoặc PWA cài đặt được. Không số liệu tăng trưởng, đánh giá, khách hàng hay thông số hiệu năng giả.

## Nội dung và hình ảnh

1. Hero: “Bạn cứ nói, MiMi lo!”; mô tả trợ lý AI voice first, badge bản UI, hai hành động mở app/xem cách hoạt động. Mascot chào lớn cùng quỹ đạo và lời nhờ mẫu. Một màn desktop, mobile được tăng chiều cao theo nội dung.
2. Tình huống: nhóm bạn cần ghế liền nhau. UI sơ đồ dùng thuật toán `findAdjacentSeats` và fixture ghế của app, thay đổi quy mô nhóm và xem kết quả thật trong demo. Không microphone hoặc API. Một màn desktop, nội dung tự tăng trên màn nhỏ.
3. Tiện ích: minh họa đặt món và hồ sơ điền sẵn, dẫn đến đúng màn demo. Hai bố cục nội dung khác hero, artwork cinema/coffee và chi tiết liên hệ có cấu trúc. Một màn desktop.
4. Quyền quyết định và FAQ: chuẩn bị qua MiMi, người dùng kiểm tra/sửa/xác nhận. CTA mở demo, câu hỏi về trạng thái hiện tại, thanh toán và dữ liệu. Kết hợp footer, không thêm các section filler. Chiều cao theo nội dung.

Motion: hero entrance một lần, phản hồi hover/press; các phần hiện đầy đủ không cần cuộn để kích hoạt. Tôn trọng reduced motion, không hiệu ứng chạy vô hạn hay scroll-jacking. Không dùng shader/moment kit ngẫu nhiên vì phần tương tác chọn ghế và artwork MiMi là trọng tâm của brief.

Kiểm tra: desktop 1440/1366/1024, tablet 768, mobile 390/320; điều hướng, CTA, menu, keyboard, FAQ, chọn nhóm/ghế, chuyển landing ↔ app, không tràn ngang. Chạy check và Playwright; taste gate ghi kết quả riêng, không thay thế kiểm tra hành vi.
