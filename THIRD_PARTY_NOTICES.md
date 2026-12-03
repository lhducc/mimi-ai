# Tài sản, dữ liệu, thư viện và công cụ AI

Bản kê nguồn ban đầu để nhóm rà trước nộp. Tệp này không cấp lại quyền cho tài sản bên thứ ba và không xác nhận mọi giấy phép đã được kiểm tra. Giữ attribution/license gốc khi phân phối; quyền dùng một repo/model không tự suy ra quyền đối với dữ liệu, giọng nói hoặc nhãn hiệu liên quan.

## 1. Artwork, dữ liệu và media

| Nhóm | Nguồn khai báo trong repo | Điều cần xác nhận |
| --- | --- | --- |
| Logo/mascot/ảnh tham chiếu MiMi | Nhóm cung cấp; ảnh mở rộng tạo bằng ImageGen, có prompt trong [assets](mimi-ai/docs/design/assets.md) | Quyền với ảnh gốc và ảnh tham chiếu do nhóm cung cấp |
| Poster/catalog cinema | [Bộ dữ liệu cinema](cinema/seed-data/README.md), [SQL dump](cinema/seed-data/sql/README.md); poster demo FE có nguồn TMDB trong [assets](mimi-ai/docs/design/assets.md) | Quyền artwork và phạm vi dùng dữ liệu; lịch/giá/ghế vẫn mô phỏng |
| Hình đồ uống Highlands Coffee sandbox | [CREDITS](highland/backend/src/main/resources/static/images/CREDITS.md) ghi nguồn/author/license, có ảnh minh họa gần đúng | Đối chiếu nguồn và nghĩa vụ attribution theo từng ảnh |
| Hình FUTA/địa điểm | [CREDITS](futa-bus/backend/src/main/resources/static/images/CREDITS.md) ghi source/author/license/mức khớp | Không chú thích ảnh gần đúng như ảnh thật của địa điểm/nhà xe |
| Font | Be Vietnam Pro qua package; [license font video](mimi-ai/video/public/fonts/LICENSE) | Giữ license tương ứng với file font phân phối |
| Video, nhạc, giọng và recording | [Nguồn video](mimi-ai/video/README.md) và manifest/media trong service | Quyền với nhạc, clip mở đầu, giọng/recording, phạm vi phát hành |
| Nhãn hiệu đối tác | Tên/logo/ảnh liên quan CGV, Cinestar, Lotte, Highlands, FUTA, MoMo và dịch vụ khác | Chưa có xác nhận hợp tác/quyền nhãn hiệu trong bước rà này |

Nhóm thống nhất tên sandbox đồ uống là Highlands Coffee, giữ thư mục `highland/`. Đây là môi trường mô phỏng của nhóm, không phải bằng chứng hợp tác với Highlands hoặc API vận hành chính thức. Đổi tên không thay thế việc rà quyền đối với hình ảnh, nhãn hiệu và dữ liệu.

## 2. Dependencies và model

Đây là nhóm thành phần chính được nhận diện từ manifests, không phải bản rà pháp lý hoàn chỉnh hoặc danh sách mọi dependency bắc cầu. Phiên bản phân giải nằm trong lockfiles; license cần đối chiếu với đúng phiên bản/file được phân phối.

| Phạm vi | Thành phần chính | Nơi đối chiếu |
| --- | --- | --- |
| MiMi web | React/React DOM, TypeScript, Vite, Lucide, vite-plugin-pwa, Be Vietnam Pro | [package](mimi-ai/frontend/package.json), [lock](mimi-ai/package-lock.json) |
| Backend AI | FastAPI, Uvicorn, HTTPX, websockets, VieNeu, viet-asr; pytest | [requirements](mimi-ai/backend/requirements.txt), [lock](mimi-ai/backend/requirements.lock.txt) |
| STT và runtime | faster-whisper, CTranslate2, transformers, ONNX Runtime, NumPy, thư viện GPU theo môi trường | [PhoWhisper requirements](mimi-ai/backend/requirements-phowhisper.txt), [lock](mimi-ai/backend/requirements-phowhisper.lock.txt) |
| Checkpoint/codec | Silero VAD, VietASR, PhoWhisper, Blaze d3 và codec phụ trợ | [model manifest](mimi-ai/backend/model-manifest.json), [hướng dẫn](mimi-ai/backend/README.md) |
| Cinema | Spring Boot và dependency Maven; React/Vite theo từng hệ thống | [Cinestar pom](cinema/CINESTAR/backend/pom.xml), [CGV pom](cinema/CGV/backend/pom.xml), [Lotte pom](cinema/LOTTE/backend/pom.xml) |
| Đồ uống/vé xe | Spring Boot, Flyway và dependency Maven; React, bản đồ và thư viện UI theo service | [Highlands Coffee](highland/backend/pom.xml), [FUTA](futa-bus/backend/pom.xml), [web đồ uống](highland/frontend/package.json), [web vé xe](futa-bus/frontend/package.json) |
| Tests/video | Playwright, pytest, Remotion, các thư viện tạo media | [web MiMi](mimi-ai/frontend/package.json), [video package](mimi-ai/video/studio/package.json) |

Model weights/cache không được gom vào tài liệu hoặc source ZIP chỉ vì máy phát triển đã tải được. Nếu model gated hoặc giọng tham chiếu cần quyền riêng, hướng dẫn chuẩn bị phải nêu rõ; không đưa token hoặc recording cá nhân vào evidence công khai.

## 3. AI đã sử dụng

| Vai trò | Công cụ/model nhận diện được | Phạm vi |
| --- | --- | --- |
| Runtime LLM | DeepSeek Flash | Hiểu yêu cầu, tool calling, lời đáp; cần key/opt-in |
| Nghiên cứu LLM | DeepSeek V4 Pro | Hai lượt benchmark sơ bộ; không phải model phiên chính |
| Xử lý âm thanh | Silero, PhoWhisper hoặc VietASR, Blaze d3/VieNeu | VAD, STT, TTS local; lựa chọn theo cấu hình |
| Hỗ trợ phát triển | ChatGPT, Codex | Thảo luận, code, QA và tài liệu trong quá trình làm |
| Hình ảnh bổ sung | ImageGen | Artwork có prompt/nguồn lưu trong tài liệu thiết kế |

Nhóm cần bổ sung nếu thành viên đã dùng công cụ/model khác; không suy đoán tên hay phiên bản từ một ghi chú không có nguồn. Runtime hiện hỗ trợ DeepSeek; không gọi OpenAI trong pipeline đó.

## 4. Phần cần hoàn tất trước khi nộp

- Đối chiếu toàn bộ dependency bắc cầu và license thực tế, gồm điều kiện phân phối media/model/SDK.
- Xác nhận quyền artwork/giọng/nhạc/nguồn dữ liệu, không tự gắn nhãn “nhóm sở hữu” khi thiếu căn cứ.
- Rà source/SQL/evidence để loại dữ liệu cá nhân và secrets trước khi đóng ZIP toàn sản phẩm.
- Chốt danh sách AI hỗ trợ phát triển và ghi công của các thành viên.

[Về README](README.md) · [Chuẩn bị và bàn giao bài nộp](docs/08-product-presentation/README.md)
