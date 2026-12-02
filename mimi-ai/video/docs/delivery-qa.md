# Bản giao đã chốt

File chính out/final/mimi-launch-demo-final.mp4; bản ngoài dự án E:/Donwload/MiMi-Launch-Demo-Final.mp4 có cùng hash. Launch và demo standalone ở cùng thư mục final, không giữ version thử.

combined-final-export.json ghi5306frames,1080p30, video H.264 sao chép từ hai bản duyệt với VCL NAL giống nguồn theo đúng thứ tự; timestamp video/audio tăng liên tục. Audio nối theo đúng mốc frame và mã hóa AAC256k, không đổi voice/nhạc/mức âm hay nội dung. Khoảng2phút57giây, dưới3phút.

Cleanup kiểm: ESLint/TypeScript; các khung launch/demo trước và sau tách source so pixel trùng nhau; đoạn reference rút gọn cũng so pixel khớp tại bốn mốc; hash final và bản Donwload giữ nguyên. Xem ../docs/cleanup-verification.json và cleanup-manifest.json. Review độc lập đã giữ tại rebuild/launch-v3-review.md. Không đồng nhất đo tín hiệu với chứng nhận đã nghe chủ quan toàn bộ phim.
