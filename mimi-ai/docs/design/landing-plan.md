# Landing MiMi — bản final 01/12/2026

Giữ nhận diện lavender–hồng–tím, logo/mascot gốc và Be Vietnam Pro. Nội dung dùng giọng giới thiệu sản phẩm; không đưa ghi chú tiến độ hoặc nhãn thử nghiệm lên landing.

## Mạch nội dung

1. Hero “Bạn cứ nói, MiMi lo!”; nghe thử ngẫu nhiên ba audio người dùng cung cấp, chủ động bấm mới phát.
2. Trò chuyện và chạm chọn giờ: minh họa tương tác riêng bằng HTML/CSS.
3. “Một MiMi. Nhiều niềm vui mỗi ngày.”: một scene, ba bộ chọn phim/xe/Highlands; artwork mới riêng, trạng thái chọn rõ.
4. “Nói một câu. Chạm, đúng ý.”: minh họa đổi lượng đá dùng SVG gốc; cùng một mạch nói/chạm.
5. “Một MiMi. Trên màn hình bạn quen.”: wallpaper mascot gốc trong hai khung thiết bị, cùng parent motion.
6. Lời mời cuối trang tĩnh và sáu FAQ ngắn.

Đã bỏ section gợi nhớ/lịch trình và FAQ liên quan. Không dùng ảnh chụp app cũ làm runtime landing; không có nút pause hiệu ứng. Loop ngừng ngoài viewport và theo prefers-reduced-motion.

## Asset và kiểm tra

Runtime mới: frontend/public/showcase/everyday-{cinema,bus,coffee}.webp. Xem assets.md và showcase-prompts.md cho nguồn, prompt và bản master. Audio hiện hành là mimi-greeting-*; bỏ hai WAV d3 đã thay. Giữ exports cho tài liệu/video. Ảnh QA tái tạo bằng tests với MIMI_CAPTURE_UI=1, dọn khi chốt final.

Kiểm tra web/mobile ở zoom100%, font/ảnh tải xong, 320–1920px. Mobile cho cuộn nội dung dài; không thu nhỏ toàn UI. Test/build không thay việc xem render. Lịch sử các vòng sửa giữ trong ui-review.md.
