# MiMi — repository chung

Mỗi service nằm trong một thư mục độc lập, tự quản lý dependencies, cấu hình và tài liệu.

```text
repo/
├── mimi-ai/       # Ứng dụng MiMi, frontend và định hướng voice AI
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

Các service sandbox của nhóm sẽ được thêm ở cùng cấp với `mimi-ai/`; hiện chưa dựng service mới. Git được quản lý tại gốc repo. Mỗi service tự sở hữu package/lockfile; không có npm workspace chung cho toàn repo.

Vercel hiện vẫn có thể build từ gốc repo qua `vercel.json`, cài và build riêng `mimi-ai/`. Khi cấu hình project mới với Root Directory `mimi-ai`, dùng cấu hình Vercel trong service. Xem [deployment](mimi-ai/docs/deployment.md).
