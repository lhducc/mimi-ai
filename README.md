# MiMi

<p align="center">
  <img src="docs/assets/readme/cover.svg" width="100%" alt="MiMi — Bạn cứ nói, MiMi lo! Trợ lý AI cho những nhu cầu mỗi ngày." />
</p>

MiMi khám phá cách đặt vé và sử dụng dịch vụ bằng hội thoại: người dùng nói yêu cầu, xem thông tin phù hợp trên màn hình rồi tiếp tục lựa chọn bằng giọng nói hoặc thao tác chạm.

<p align="center"><strong>MoMo Tech Contest 2026</strong> &nbsp; · &nbsp; 404 Sleep Not Found</p>

[Tài liệu](docs/README.md) · [Điểm nhấn kỹ thuật](docs/ENGINEERING_HIGHLIGHTS.md) · [Nghiên cứu](docs/research/README.md) · [Chạy local](#chạy-local) · [Phạm vi đã kiểm chứng](docs/IMPLEMENTATION_STATUS.md)

<details>
<summary><strong>Mục lục</strong></summary>

- [Bài toán và cách tiếp cận](#bài-toán-và-cách-tiếp-cận)
- [Những gì đã quan sát được](#những-gì-đã-quan-sát-được)
- [Cấu trúc repository](#cấu-trúc-repository)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Chạy local](#chạy-local)
- [Tài sản, thư viện và công cụ AI](#tài-sản-có-sẵn-thư-viện-và-công-cụ-ai)
- [Phạm vi hiện tại và bài nộp](#phạm-vi-hiện-tại-và-bài-nộp)
- [Nhóm và tài liệu chuyên sâu](#nhóm-và-tài-liệu-chuyên-sâu)

</details>

## Bài toán và cách tiếp cận

Một yêu cầu như “trong tuần suất nào rẻ nhất?” không chỉ cần một câu trả lời. Người dùng cần nhìn thấy các suất phù hợp, đối chiếu giá và giữ được lựa chọn trước đó. Nếu vừa chạm đổi ghế vừa trò chuyện, trợ lý cũng cần biết trạng thái mới nhất.

MiMi chia trách nhiệm giữa model, nghiệp vụ và giao diện. Model hiểu yêu cầu và đề xuất lệnh; ứng dụng kiểm tra lệnh, lấy thông tin từ dữ liệu dịch vụ và xác nhận kết quả thực tế trước khi trợ lý trả lời.

| Trải nghiệm | Cách tiếp cận | Đọc thêm |
| --- | --- | --- |
| Hội thoại tiếng Việt | Ghép VAD, STT, LLM và TTS qua WebSocket | [AI và voice](docs/03-AI-VOICE-PIPELINE.md) |
| Giao diện theo câu hỏi | Hiện giá, lịch hoặc phương án ghế theo ngữ cảnh cinema | [Dynamic UI](docs/04-DYNAMIC-UI.md) |
| Kết hợp nói và chạm | Dùng chung bản nháp, gửi trạng thái UI mới về phiên AI | [Đồng bộ trạng thái](docs/ENGINEERING_HIGHLIGHTS.md) |
| Quyền quyết định | Gợi ý tách khỏi lựa chọn; giữ ghế cần xác nhận riêng | [Kiểm tra hành động](docs/08-QUALITY-SECURITY.md) |
| Khả năng tiếp cận | Chế độ trợ năng, bàn phím và lối thao tác thay thế voice | [Accessibility](docs/05-ACCESSIBILITY.md) |

## Những gì đã quan sát được

Lượt đánh giá sơ bộ cinema thứ hai ghi nhận Flash và Pro cùng đạt kết quả cuối **8/8 lượt nhập chữ**. Phần thoại tổng hợp: Flash **2/2**, Pro **1/2**. Có lệnh bị hệ thống từ chối rồi model mới hỏi lại, và có ca Pro chưa phục hồi được. Mẫu nhỏ này chưa chứng minh hai model tương đương hoặc xác định được riêng đóng góp của kiến trúc.

[Kết quả và giới hạn](docs/research/01-llm-interchangeability/README.md). Hai lượt đo được giữ riêng; nghiên cứu có đối chứng chưa có kết quả mới.

## Cấu trúc repository

```text
repo/
├── README.md                  # Giới thiệu và cách bắt đầu
├── THIRD_PARTY_NOTICES.md      # Tài sản, dữ liệu, dependencies và phần cần rà soát
├── docs/                      # Tầng tổng hợp dành cho người đọc bài dự thi
│   ├── README.md              # Mục lục theo nhu cầu đọc
│   ├── ENGINEERING_HIGHLIGHTS.md
│   ├── 01-…08-….md            # Tám chuyên đề dẫn đến tài liệu gốc
│   ├── IMPLEMENTATION_STATUS.md
│   └── research/              # Báo cáo và bằng chứng được chọn
├── mimi-ai/                   # MiMi: frontend, backend, tài liệu và video
├── cinema/                    # Sandbox CGV/Cinestar/Lotte và dữ liệu cinema
├── highland/                  # Sandbox đồ uống Bamboo Bean
├── futa-bus/                  # Sandbox vé xe FUTA
└── vercel.json                # Build frontend từ gốc repository
```

Mỗi service sở hữu dependencies, lockfile, cấu hình và tài liệu riêng. `docs/` ở gốc tổng hợp và dẫn chiếu; tài liệu gốc vẫn ở cạnh service. Xem [quy ước tổ chức](docs/REPOSITORY_GUIDE.md).

## Công nghệ sử dụng

| Thành phần | Công nghệ chính | Khai báo phiên bản |
| --- | --- | --- |
| Web/PWA | React, TypeScript, Vite, CSS Modules, vite-plugin-pwa | [package](mimi-ai/frontend/package.json), [lockfile](mimi-ai/package-lock.json) |
| Backend MiMi | Python, FastAPI, Uvicorn, HTTPX, WebSocket; SQLite cho API nghiệp vụ local | [requirements](mimi-ai/backend/requirements.txt), [lockfile](mimi-ai/backend/requirements.lock.txt) |
| Voice | Silero VAD, PhoWhisper hoặc VietASR, d3 qua VieNeu/ONNX | [model manifest](mimi-ai/backend/model-manifest.json), [PhoWhisper lockfile](mimi-ai/backend/requirements-phowhisper.lock.txt) |
| LLM | DeepSeek Flash cho phiên chính; DeepSeek V4 Pro cho benchmark | [Adapter](mimi-ai/backend/mimi/providers.py) |
| Sandbox | Java 21, Spring Boot, Maven; PostgreSQL/H2 theo service/profile; React/Vite | [cinema](cinema/README.md), [đồ uống](highland/README.md), [vé xe](futa-bus/README.md) |
| Kiểm thử/video | pytest, Playwright; Remotion cho video | [backend tests](mimi-ai/backend/tests), [frontend tests](mimi-ai/frontend/tests), [video](mimi-ai/video/README.md) |

## Chạy local

### 1. Frontend MiMi

Yêu cầu Node.js **22.12+**, npm **10+**. Từ gốc repository:

```sh
cd mimi-ai
npm ci
npm run dev
```

Mở `http://localhost:5173`. Đăng nhập bằng **số điện thoại (username) + mật khẩu**. Chưa có tài khoản thì chọn **Đăng ký**, nhập mật khẩu ít nhất 6 ký tự và xác nhận mật khẩu, rồi hoàn tất hồ sơ. Tài khoản hiện được lưu trên trình duyệt đã tạo; dùng thông tin thử nghiệm khi trải nghiệm. Xem [luồng tài khoản](mimi-ai/docs/account-flow.md).

### 2. Backend và voice

Môi trường backend đã kiểm tra dùng Windows/Python 3.13. Từ `mimi-ai/`:

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.lock.txt
npm run backend
```

Backend ở cổng `8765`. [README backend](mimi-ai/backend/README.md) hướng dẫn chuẩn bị model, môi trường PhoWhisper riêng và cấu hình theo [file mẫu](mimi-ai/backend/config.example.env). Model weights và giọng tham chiếu cần chuẩn bị riêng theo manifest và quyền truy cập tương ứng.

Voice cần STT/TTS sẵn sàng cùng key, quota và opt-in DeepSeek. `npm run backend:voice` bật **gọi API trả phí** và giữ ghế Cinestar sandbox trong tiến trình; không cần chạy lệnh này chỉ để xem frontend. Khi đã cấu hình đúng, mở `http://127.0.0.1:5173/?ai=local#voice` và chủ động bắt đầu hội thoại/cấp quyền micro.

### 3. Sandbox

| Service | API local | Hướng dẫn |
| --- | --- | --- |
| Cinema | Cinestar `8088`, CGV `8089`, Lotte `8091` | [Chạy dữ liệu cinema của nhóm](cinema/README.md) |
| Đồ uống Bamboo Bean | `8080` | [README service](highland/README.md) |
| FUTA | `8081` | [Cách chạy](futa-bus/RUN.md) |

Chỉ trải nghiệm MiMi thì không cần mở frontend quản trị của mọi sandbox. Các frontend độc lập có thể trùng cổng `5173/5174`; đổi cổng khi chạy cùng lúc. API cinema đã nối local; không suy ra FUTA/Bamboo Bean đã tích hợp end-to-end với MiMi.

### 4. Kiểm tra

Từ `mimi-ai/`:

```sh
npm run check
npm run test:backend
npm test
```

Frontend tests dùng Chrome qua Playwright. Scripts QA/benchmark có `--live` có thể gọi API trả phí; không nằm trong các lệnh kiểm tra thông thường trên.

## Tài sản có sẵn, thư viện và công cụ AI

- **Artwork MiMi:** ảnh gốc do nhóm cung cấp; ảnh bổ sung tạo bằng ImageGen. Nguồn/prompt trong [danh mục asset](mimi-ai/docs/design/assets.md).
- **Dữ liệu:** catalog/poster cinema từ bộ dữ liệu nhóm thu thập; lịch, giá, ghế và giao dịch là sandbox. Các mẫu FE vẫn là dữ liệu mô phỏng. Ảnh FUTA/Bamboo Bean có danh sách nguồn riêng.
- **Thư viện mã nguồn mở:** React/React DOM, Vite, TypeScript, Lucide, FastAPI, Uvicorn, HTTPX, ONNX Runtime, faster-whisper/CTranslate2, Spring Boot, Flyway, Playwright, pytest và dependencies trong từng manifest/lockfile. Font Be Vietnam Pro và media có khai báo riêng. Đây là các thành phần chính; kiểm kê license của mọi dependency bắc cầu cần được rà riêng.
- **AI trong sản phẩm:** DeepSeek Flash; Silero, PhoWhisper hoặc VietASR và d3 theo cấu hình. **AI cho nghiên cứu:** DeepSeek V4 Pro. **AI hỗ trợ phát triển:** ChatGPT, Codex, ImageGen đã dùng; nhóm cần rà bổ sung nếu còn công cụ khác.

[THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md) tập hợp nguồn khai báo và quyền/giấy phép cần xác nhận. Không suy ra quyền sử dụng thương mại chỉ từ việc có file hoặc tải được model.

## Phạm vi hiện tại và bài nộp

Cinema có đọc API sandbox, điều khiển UI và thử giữ/hủy/hết hạn ghế **Cinestar local** có phạm vi. Chưa có thanh toán/vé rạp thật. API tài khoản/đơn local đã có nhưng FE nghiệp vụ vẫn dùng localStorage. Trợ năng đã có UI, chưa kiểm chứng với người khiếm thị hoặc chứng nhận WCAG. [Bảng trạng thái](docs/IMPLEMENTATION_STATUS.md) tách phần đã triển khai, đã đánh giá và định hướng.

[Deployment](mimi-ai/docs/deployment.md) ghi domain frontend và cấu hình Vercel. Build frontend không tự triển khai backend voice/model/API đối tác; tầng tài liệu mới chưa xác nhận lại production.

Bài nộp gồm hướng dẫn PDF tối đa một trang A4, mã nguồn ZIP có README, slide PDF tối đa mười trang và video MP4 tối đa ba phút theo yêu cầu nhóm cung cấp. Nghiên cứu trong ZIP là phần bổ sung. Xem [danh sách chuẩn bị](docs/SUBMISSION_CHECKLIST.md); tài liệu tổng hợp đang ở bước để nhóm rà nội dung.

## Nhóm và tài liệu chuyên sâu

**404 Sleep Not Found** — danh sách thành viên và phần đóng góp chờ nhóm bổ sung trước khi chốt bài nộp.

[Tám chuyên đề](docs/README.md) · [Tài liệu ứng dụng](mimi-ai/README.md) · [Sandbox](docs/06-PARTNER-ECOSYSTEM.md) · [Nguồn thiết kế](mimi-ai/docs/design/ui-ux-standard.md)
