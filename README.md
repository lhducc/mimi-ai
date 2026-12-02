# MiMi — repository chung

Mỗi service nằm trong một thư mục độc lập, tự quản lý dependencies, cấu hình và tài liệu.

```text
repo/
├── mimi-ai/       # MiMi: frontend, backend voice/nghiệp vụ local và catalog sandbox
├── highland/      # Sandbox đặt đồ uống Highlands (Beverage Ordering, P0)
├── futa-bus/      # Sandbox đặt vé xe Phương Trang (Bus Booking, P1)
├── cinema/        # Sandbox CGV/CINESTAR/LOTTE, seed-data và tài liệu cinema
└── vercel.json    # Cầu nối deployment frontend hiện tại từ gốc repo
```

## Sandbox đối tác

Mỗi sandbox cấp dữ liệu và API cho MiMi, không chứa AI.

| Thư mục | Nghiệp vụ | Cổng | Tài liệu cho MiMi |
|---|---|---|---|
| `highland/` | Đặt đồ uống Highlands | API 8080, web 5173 | `highland/docs/mimi-integration.md` |
| `futa-bus/` | Đặt vé xe Phương Trang | API 8081, web 5174 | `futa-bus/docs/MIMI-API.md` |
| `cinema/` | Ba sandbox rạp phim | API 8088/8089/8091 | [Hướng dẫn cinema](cinema/README.md) |

Hai sandbox dùng cổng khác nhau nên chạy song song được. Cách chạy `futa-bus` ở
[futa-bus/RUN.md](futa-bus/RUN.md).

## Chạy MiMi

Yêu cầu Node.js 22.12+ và npm 10+.

```sh
cd mimi-ai
npm ci
npm run dev
```

Chạy kiểm tra bằng `npm run check`, test bằng `npm test` trong `mimi-ai/`.
Xem [README MiMi](mimi-ai/README.md), [kiến trúc](mimi-ai/docs/architecture.md) và [định hướng voice](mimi-ai/docs/voice-architecture.md).

MiMi có adapter đọc catalog cinema từ các sandbox độc lập; tài khoản, đơn và thanh toán trên FE vẫn local. Các sandbox còn lại cần kiểm thử tích hợp riêng. Git được quản lý tại gốc repo. Mỗi service tự sở hữu dependencies/lockfile; không có npm workspace chung cho toàn repo. Hướng dẫn Python, voice và API local nằm trong [README backend](mimi-ai/backend/README.md).

Vercel hiện vẫn có thể build từ gốc repo qua `vercel.json`, cài và build riêng `mimi-ai/`. Khi cấu hình project mới với Root Directory `mimi-ai`, dùng cấu hình Vercel trong service. Xem [deployment](mimi-ai/docs/deployment.md).
