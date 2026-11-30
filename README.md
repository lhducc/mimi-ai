# MiMi — repository chung

Mỗi service nằm trong một thư mục độc lập, tự quản lý dependencies, cấu hình và tài liệu.

```text
repo/
├── mimi-ai/       # MiMi: frontend, backend voice/nghiệp vụ local và catalog sandbox
└── vercel.json    # Cầu nối deployment frontend hiện tại từ gốc repo
```

## Chạy MiMi

Yêu cầu Node.js 22.12+ và npm 10+.

```sh
cd mimi-ai
npm ci
npm run dev
```

Chạy kiểm tra bằng `npm run check`, test bằng `npm test` trong `mimi-ai/`.
Xem [README MiMi](mimi-ai/README.md), [kiến trúc](mimi-ai/docs/architecture.md) và [định hướng voice](mimi-ai/docs/voice-architecture.md).

Catalog/adapter sandbox hiện nằm trong MiMi; chưa triển khai service đối tác độc lập. Các service của nhóm sau này sẽ được thêm cùng cấp với `mimi-ai/`. Git được quản lý tại gốc repo. Mỗi service tự sở hữu dependencies/lockfile; không có npm workspace chung cho toàn repo. Hướng dẫn Python, voice và API local nằm trong [README backend](mimi-ai/backend/README.md).

Vercel hiện vẫn có thể build từ gốc repo qua `vercel.json`, cài và build riêng `mimi-ai/`. Khi cấu hình project mới với Root Directory `mimi-ai`, dùng cấu hình Vercel trong service. Xem [deployment](mimi-ai/docs/deployment.md).
