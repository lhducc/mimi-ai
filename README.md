# MiMi — Your Everyday AI Companion

<p align="center">
  <img src="docs/assets/readme/cover.svg" width="100%" alt="MiMi — Bạn cứ nói, MiMi lo! Trợ lý AI cho những nhu cầu mỗi ngày." />
</p>

<p align="center"><strong>MoMo Tech Contest 2026</strong> &nbsp; · &nbsp; 404 Sleep Not Found</p>

<p align="center">
  <a href="docs/README.md"><strong>Khám phá sản phẩm</strong></a> &nbsp; · &nbsp;
  <a href="docs/03-engineering-excellence/README.md">Kiến trúc</a> &nbsp; · &nbsp;
  <a href="docs/04-research-benchmark/README.md">Nghiên cứu</a> &nbsp; · &nbsp;
  <a href="#chạy-local">Chạy local</a>
</p>

## Product Showcase

<p align="center">
  <a href="https://youtu.be/jTVZb4RAEPg">
    <img src="https://i.ytimg.com/vi/jTVZb4RAEPg/maxresdefault.jpg?v=2" width="860" alt="Introducing MiMi — Product Launch &amp; Demo" />
  </a>
</p>

<p align="center"><a href="https://youtu.be/jTVZb4RAEPg"><strong>▶ Introducing MiMi — Xem video giới thiệu và demo sản phẩm</strong></a></p>

Video kết hợp Product Launch và Product Demo trong một hành trình, từ vấn đề người dùng đến trải nghiệm MiMi trong thực tế.

## Khi công nghệ thích nghi với người dùng

Một hệ sinh thái dịch vụ số có thể cung cấp rất nhiều tiện ích. Nhưng khi muốn xem phim, tìm chuyến xe hay đặt một ly nước, người dùng vẫn thường phải tìm đúng tính năng, đi qua nhiều màn hình, đọc và kết nối thông tin trước khi đưa ra quyết định.

**Ứng dụng có đầy đủ dữ liệu, nhưng người dùng phải tự tìm kiếm, xử lý và kết nối những dữ liệu đó.**

MiMi đề xuất một phương thức tương tác khác: người dùng nói điều mình cần, giao diện đưa thông tin phù hợp đến ngay trong tác vụ, rồi người dùng tiếp tục bằng giọng nói hoặc thao tác chạm.

![Hai cách tiếp cận cùng một nhu cầu](docs/01-product-strategy/assets/interaction-journey.svg)

*Minh họa nguyên lý tương tác, không phải phép đo số thao tác hoặc thời gian.*

> Thay vì người dùng đi tìm tính năng, tính năng được đưa đến người dùng.

MiMi hướng tới vai trò **Your Everyday AI Companion** — trợ lý đồng hành trong những nhu cầu thường ngày, thay vì chỉ là chatbot hỏi đáp hay công cụ đặt một loại dịch vụ.

## Một trải nghiệm, nhiều cách tương tác

| Năng lực | Vai trò |
| --- | --- |
| **Voice-first** | Diễn đạt nhu cầu và điều kiện bằng ngôn ngữ tự nhiên. |
| **Context-aware Dynamic UI** | Đưa đúng thông tin vào đúng ngữ cảnh của tác vụ. |
| **Voice + Touch** | Xem, so sánh, sửa và quyết định bằng cách tương tác phù hợp. |

### Khi một câu hỏi không có nghĩa là đổi quyết định

Bạn đã chọn một suất phim tối thứ Bảy, nhưng muốn hỏi: “Thứ Hai có suất nào rẻ hơn không?”

MiMi có thể hiển thị các suất thứ Hai để tham khảo mà vẫn giữ suất thứ Bảy trong bản nháp. Chỉ khi bạn chọn suất mới, ứng dụng mới cập nhật lựa chọn.

![Phân biệt lựa chọn đang giữ và thông tin tham khảo](docs/02-product-innovation/dynamic-ui/assets/two-states.svg)

*Minh họa trạng thái; ca kiểm thử thực tế và giới hạn được giải thích trong chuyên đề bên dưới.*

**Không chỉ hiển thị đúng giao diện, mà còn hiển thị đúng thông tin, đúng ngữ cảnh, đúng thời điểm.**

[Đọc chuyên đề Dynamic UI →](docs/02-product-innovation/dynamic-ui/README.md)

## Từ trải nghiệm đến giá trị

### Nhiều nhu cầu, cùng một cách tiếp cận

| Miền dịch vụ | Phạm vi hiện có trong sandbox |
| --- | --- |
| Cinema — Cinestar / CGV / Lotte | Catalog, lịch, ghế, so sánh giá và phương án; giữ ghế Cinestar local opt-in. |
| Highlands Coffee | Catalog, tùy chọn món, giỏ server, xác nhận đơn và checkout mô phỏng. |
| FUTA — Phương Trang | Tìm chuyến, chọn chỗ, hold, quote, guest booking và checkout mô phỏng. |

Ba miền nghiệp vụ giúp nhóm hiện thực hóa và kiểm tra cách tương tác trên các loại dữ liệu, trạng thái và quyết định khác nhau. Đây là sandbox do nhóm chuẩn bị, không phải API thương mại chính thức hay bằng chứng hợp tác với các thương hiệu. Chưa có thanh toán tiền thật hoặc phát hành vé thật.

### Công nghệ cần có nhiều đường tiếp cận

Giọng nói không chỉ là một cách thao tác thuận tiện. Nó còn mở ra hướng hỗ trợ người gặp khó khăn với giao diện trực quan. MiMi xây dựng Accessibility Mode trên cùng nghiệp vụ, bổ sung điều khiển hội thoại, nhãn truy cập, đọc lại từ bản nháp và đường tìm vé trực tiếp khi không dùng AI.

Đây là hướng thiết kế đã triển khai một phần và có kiểm thử frontend, chưa được xác nhận bằng nghiên cứu người khiếm thị, VoiceOver/TalkBack hay chứng nhận WCAG.

[Khám phá Accessibility →](docs/02-product-innovation/accessibility/README.md)

### Tầm nhìn: hiểu yêu cầu, rồi hiểu hoàn cảnh

MiMi đã có lịch cá nhân theo tài khoản backend: người dùng thêm khoảng hẹn qua form, xem nhắc việc trong app và nhận cảnh báo khi suất phim/chuyến xe gần hoặc trùng lịch. Hội thoại có thể tham khảo lịch đã lưu để tư vấn; người dùng vẫn quyết định lựa chọn. Sở thích dài hạn, đồng bộ lịch bên ngoài và push khi đóng app còn là hướng phát triển. Xem [phạm vi lịch cá nhân](mimi-ai/docs/personal-calendar.md).

Personal Assistant xuyên dịch vụ, đồng bộ lịch và nhắc nhở chủ động chưa được triển khai đầy đủ. Đây là tầm nhìn, không phải tính năng đã hoàn tất.

[Product Strategy →](docs/01-product-strategy/README.md)

## Đằng sau trải nghiệm

MiMi không để model tự tạo giá, ghế trống hay kết quả thanh toán. Model đề xuất lệnh; hệ thống kiểm tra, áp dụng vào nghiệp vụ, nhận ACK và trạng thái mới trước khi phản hồi theo phạm vi kiểm chứng.

![Kiến trúc logic MiMi](docs/03-engineering-excellence/assets/architecture.svg)

*Kiến trúc logic local/sandbox; không phải sơ đồ triển khai production.*

Nhóm nghiên cứu khả năng thay đổi model, tác động của feedback lỗi, độ chính xác STT và tính nhất quán giữa UI và lời đáp. V1–V4 sử dụng các phạm vi/harness khác nhau. V2 ghi nhận cả hai model đạt 8/8 tác vụ chữ theo bộ chấm của phiên đó; V4 tách thêm tiêu chí UI, lời đáp và giữ trạng thái, đồng thời phát hiện các lỗi còn cần xử lý.

Không dùng những kết quả này để khẳng định model tương đương, xếp hạng chung hoặc hiệu quả nhân quả của kiến trúc. Báo cáo, CSV và evidence nguyên bản được giữ riêng.

[Engineering Excellence](docs/03-engineering-excellence/README.md) · [Research & Benchmark](docs/04-research-benchmark/README.md)

## Khám phá bộ tài liệu MiMi

| Trụ cột | Câu hỏi dẫn đường |
| --- | --- |
| [01 · Product Strategy](docs/01-product-strategy/README.md) | Vì sao MiMi cần tồn tại? |
| [02 · Product Innovation](docs/02-product-innovation/README.md) | Voice, Dynamic UI và Touch bổ trợ nhau thế nào? |
| [03 · Engineering Excellence](docs/03-engineering-excellence/README.md) | Vì sao AI hiểu đúng vẫn chưa đủ? |
| [04 · Research & Benchmark](docs/04-research-benchmark/README.md) | Model tốt hơn có luôn tạo trải nghiệm tốt hơn? |
| [05 · Compliance & Responsible AI](docs/05-compliance-responsible-ai/README.md) | AI được phép làm gì, ai có quyền quyết định? |
| [06 · Quality & Production Readiness](docs/06-quality-production/README.md) | Điều gì xảy ra khi kết quả giao dịch chưa rõ? |
| [07 · Product Validation](docs/07-product-validation/README.md) | Đã kiểm chứng được điều gì, còn cần đánh giá gì? |
| [08 · Product Presentation](docs/08-product-presentation/README.md) | Launch, demo và evidence bổ trợ nhau ra sao? |

[Tới mục lục đầy đủ](docs/README.md). Mỗi chuyên đề dẫn tới source, test hoặc báo cáo tương ứng; tài liệu kỹ thuật gốc và evidence được giữ tại các thư mục tương ứng; lịch sử bản tổng hợp cũ có trong Git.

## Phạm vi hiện tại và trải nghiệm

- **Frontend:** Web/PWA; domain được ghi nhận là [mimi-ai.online](https://mimi-ai.online). Tài liệu deployment xác nhận một bản frontend trước đó; trạng thái bản main sau PR #12 và backend công khai chưa được xác minh trong lượt biên soạn.
- **Voice:** pipeline local tiếng Việt, half-duplex; DeepSeek Flash mặc định, V4 Pro cho nghiên cứu. Chưa có đánh giá rộng mic người thật, tiếng ồn hoặc nhiều vùng giọng.
- **Nghiệp vụ:** ba miền sandbox như trên; đăng ký/đăng nhập, hồ sơ, địa chỉ và lịch cá nhân đã nối API backend, dữ liệu riêng được kiểm tra quyền sở hữu. Khách chưa đăng nhập xem nội dung công khai; dùng dịch vụ hoặc gọi MiMi cần đăng nhập. Vé/đơn và phiên đối tác vẫn theo phạm vi sandbox, không có giao dịch tài chính production.
- **Video:** [Product Showcase](https://youtu.be/jTVZb4RAEPg) kết hợp Product Launch và Product Demo; bản demo ghi nhận voice/UI thực trong môi trường ghi hình, có cắt khoảng chờ, không phải benchmark latency. [Nguồn và hướng dẫn tái dựng](mimi-ai/video/README.md).

Tài liệu giữ cấu trúc tám trụ cột của nhánh `docs/revamp`. Các benchmark và nguồn lịch sử vẫn ghim nền [4302399 — PR #12](https://github.com/lhducc/mimi-ai/commit/43023997d5564946410685360b7c5133044dc778); phần tài khoản/lịch và Dynamic UI có cập nhật ngày 03/12/2026. Xem [phạm vi readiness](docs/06-quality-production/README.md), [trạng thái kỹ thuật hiện tại](mimi-ai/docs/ai-build-status.md) và [triển khai EC2](deploy/ec2/README.md) trước khi đánh giá khả năng vận hành.

---

## Cấu trúc repository

```text
repo/
├── README.md
├── THIRD_PARTY_NOTICES.md
├── docs/                      # Tám trụ cột, chuyên đề và evidence
│   ├── README.md              # Mục lục
│   ├── 01-product-strategy/
│   ├── 02-product-innovation/
│   ├── 03-engineering-excellence/
│   ├── 04-research-benchmark/
│   ├── 05-compliance-responsible-ai/
│   ├── 06-quality-production/
│   ├── 07-product-validation/
│   ├── 08-product-presentation/
│   └── research/              # Báo cáo gốc và evidence đã lưu
├── mimi-ai/                   # Frontend, backend, tài liệu và video
├── cinema/                    # Sandbox CGV/Cinestar/Lotte
├── highland/                  # Sandbox Highlands Coffee
├── futa-bus/                  # Sandbox FUTA
└── vercel.json                # Cấu hình build frontend
```

Mỗi service sở hữu dependencies, lockfile, cấu hình và tài liệu riêng. Tài liệu vận hành, API contract và QA gốc nằm trong service sở hữu.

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

Mở `http://localhost:5173` và chạy backend ở bước dưới để dùng tài khoản/dịch vụ. Đăng nhập bằng **số điện thoại (username) + mật khẩu**. Chưa có tài khoản thì chọn **Đăng ký**, nhập mật khẩu ít nhất 6 ký tự và xác nhận mật khẩu, rồi hoàn tất hồ sơ. Tài khoản, hồ sơ và lịch lưu trong backend SQLite; phiên đăng nhập của tab được khôi phục bằng API. Không tự chuyển tài khoản localStorage cũ sang backend. Dùng thông tin thử nghiệm khi trải nghiệm; số điện thoại chưa được xác minh bằng SMS. Xem [luồng tài khoản](mimi-ai/docs/account-flow.md).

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
| Highlands Coffee | `8080` | [README service](highland/README.md) |
| FUTA | `8081` | [Cách chạy](futa-bus/RUN.md) |

Chỉ trải nghiệm MiMi thì không cần mở frontend quản trị của mọi sandbox. MiMi đọc API cinema và đã tích hợp Highlands/FUTA sandbox theo PR #12. Khi chạy đồng thời, dùng MiMi `5173`, Highlands `5175`, FUTA `5174`. Backend và các sandbox cần chạy cùng phiên bản contract. Xem [hướng dẫn tích hợp, cấu hình và checkout](mimi-ai/docs/highlands-futa-integration.md). Chế độ fixture cần cấu hình chủ động; live không tự fallback sang fixture khi API lỗi.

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
- **Dữ liệu:** catalog/poster cinema từ bộ dữ liệu nhóm thu thập; lịch, giá, ghế và giao dịch là sandbox. Các mẫu FE vẫn là dữ liệu mô phỏng. Ảnh FUTA/Highlands có danh sách nguồn riêng.
- **Thư viện mã nguồn mở:** React/React DOM, Vite, TypeScript, Lucide, FastAPI, Uvicorn, HTTPX, ONNX Runtime, faster-whisper/CTranslate2, Spring Boot, Flyway, Playwright, pytest và dependencies trong từng manifest/lockfile. Font Be Vietnam Pro và media có khai báo riêng. Đây là các thành phần chính; kiểm kê license của mọi dependency bắc cầu cần được rà riêng.
- **AI trong sản phẩm:** DeepSeek Flash; Silero, PhoWhisper hoặc VietASR và d3 theo cấu hình. **AI cho nghiên cứu:** DeepSeek V4 Pro. **AI hỗ trợ phát triển:** ChatGPT, Codex, ImageGen đã dùng; nhóm cần rà bổ sung nếu còn công cụ khác.

[THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md) tập hợp nguồn khai báo và quyền/giấy phép cần xác nhận. Không suy ra quyền sử dụng thương mại chỉ từ việc có file hoặc tải được model.

## Hồ sơ dự thi

Theo yêu cầu thể lệ nhóm ghi nhận, thành phần bài nộp gồm hướng dẫn PDF tối đa một trang A4, mã nguồn ZIP có README, mô tả PDF tối đa mười slide và video MP4 tối đa ba phút. Nghiên cứu và evidence trong repository là phần bổ sung, không thay thế các thành phần bắt buộc.

URL/tài khoản trải nghiệm, quyền tài sản và danh sách AI cần được nhóm xác nhận trước khi đóng gói. Danh sách thành viên và phần đóng góp của **404 Sleep Not Found** cần nhóm bổ sung.

---

<p align="center"><strong>MiMi — Your Everyday AI Companion</strong></p>

<p align="center">Thay vì yêu cầu người dùng thích nghi với công nghệ,<br/>MiMi hướng tới việc giúp công nghệ thích nghi với người dùng.</p>
