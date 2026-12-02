# MiMi — bản video đã chốt

Đã chốt02/12/2026. Bản ghép chính: **out/final/mimi-launch-demo-final.mp4**,1080p30, khoảng2phút57giây. Bản tiện lấy trên máy: E:/Donwload/MiMi-Launch-Demo-Final.mp4. Hai file có cùng SHA-256.

Chỉ giữ ba export: launch được duyệt (mimi-launch-v3.mp4), demo toàn UI được duyệt (mimi-demo-full-ui-voice-music.mp4), và bản ghép final. Các version thử, QA, render trung gian và media không dùng đã dọn qua RecycleBin. Media/voice gốc cần thiết, giấy phép, bằng chứng chạy voice và mã nguồn tái dựng được giữ.

## Mở và dựng lại

Từ video/studio/: npm ci khi thiếu dependencies, npm run dev để xem, npm run lint để kiểm tra. Remotion chỉ còn các composition chính đã chốt:

```powershell
npx remotion render src/index.ts MiMi-Launch ../out/final/mimi-launch-v3.mp4 --codec=h264
npx remotion render src/index.ts MiMi-Demo ../out/final/mimi-demo-full-ui-voice-music.mp4 --codec=h264
```

Sau đó từ mimi-ai/: python video/scripts/export-final.py. Lệnh ghép sao chép hình đã mã hóa; audio nối ở đúng mốc frame và xuất AAC để không chồng encoder padding. Không thêm chuyển cảnh hoặc đổi nội dung. MiMi-Launch-Demo cũng cho phép preview/render toàn timeline trực tiếp. Tắt nhạc bằng --props=no-music.props.json nếu cần xuất thêm sau này.

## Source và media

- studio/src/LaunchV3.tsx: timeline, voice/nhạc của launch được duyệt. LaunchScenes.tsx và BrandScenes.tsx chỉ chứa các cảnh còn dùng.
- studio/src/VoiceDemo.tsx và voiceDemoEdit.json: bản demo đã chốt, toàn bộ ứng dụng nằm trong khung, giữ card/thanh hội thoại MiMi.
- studio/src/Root.tsx: chỉ đăng ký bản chính và ba cảnh review; workbench.ts dùng cùng nguồn.
- public/reference/teammate-opening.mp4: hình gốc0–28s, gồm đủ25s painpoint và câu hỏi. Video-only stream copy; bản teammate đầy đủ ngoài dự án không bị sửa.
- public/voice-proof/voice-*/: recording, response WAV, synchronized WAV và evidence của đúng các lượt dùng trong demo.
- public/audio/voice/: ba master còn dùng, clip runtime và manifest. prepare-voice.py, prepare-requests.py, align-launch-opening.py tái tạo các đoạn từ master. Các script cần Python+NumPy; không tải model hoặc gọi dịch vụ trả phí.
- scripts/capture-voice.mjs chỉ dành cho thu mới có chủ đích; dùng backend thật và có thể phát sinh phí LLM. Không cần chạy để render lại bản đã chốt.

Demo dùng prerecorded Gia Huy qua microphone ảo → PhoWhisper → DeepSeek → UI ack → d3 thật. Có cắt khoảng chờ/câu phản hồi cuối, không phải benchmark độ trễ; dữ liệu nghiệp vụ FE local, chưa phát hành vé/gửi đơn/thanh toán thật.

docs/cleanup-manifest.json ghi phần đã dọn; cleanup-verification.json giữ hash export và kết quả so ảnh trước/sau. Nội dung bản final không bị thay đổi trong quá trình clean.

## Git và media nguồn

Media PNG/WebP/MP3/WAV/MP4/WebM trong public/ được lưu bằng Git LFS. Sau khi clone, cài Git LFS rồi chạy git lfs pull để lấy media trước khi render. Giữ package-lock.json; npm ci khôi phục dependencies. out/, node_modules, cache và nhật ký cleanup-manifest.json chỉ nằm local, không đưa vào commit. File video giao cuối đã lưu riêng tại đường dẫn người dùng chọn; có thể dựng lại từ source này.
