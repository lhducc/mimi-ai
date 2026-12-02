# Tổ chức repository và tài liệu

## Hai tầng tài liệu

`docs/` ở gốc tổng hợp cho việc hiểu và đánh giá sản phẩm. Hướng dẫn vận hành, API contract, quyết định kỹ thuật và QA gốc vẫn nằm trong service sở hữu.

| Vị trí | Trách nhiệm |
| --- | --- |
| [README gốc](../README.md) | Giới thiệu, chạy ứng dụng, công nghệ, khai báo |
| [Mục lục](README.md) và tám chuyên đề | Dẫn đến câu hỏi người đọc quan tâm |
| [Engineering Highlights](ENGINEERING_HIGHLIGHTS.md) | Bài toán → cách giải quyết → quan sát → đọc thêm |
| [Nghiên cứu](research/README.md) | Phương pháp, báo cáo và bằng chứng có phạm vi |
| [mimi-ai/docs](../mimi-ai/docs) | Tài liệu gốc của ứng dụng |
| [cinema](../cinema/README.md) | Dữ liệu, đặc tả, API, QA của ba sandbox |
| [highland](../highland/README.md), [futa-bus](../futa-bus/README.md) | Highlands Coffee và vé xe |

## Cách bổ sung

- Giữ code, manifest, lockfile, cấu hình trong service; không tạo repo Git lồng nhau.
- Chuyên đề nêu vấn đề và cách tiếp cận trước, rồi dẫn về tài liệu/source gốc.
- Số liệu phải có phương pháp, thời điểm và phạm vi. Chưa có kết quả thì ghi rõ, không tạo PDF hoặc biểu đồ bằng dữ liệu giả.
- Hai lượt benchmark sơ bộ ở hai thư mục riêng. Bản sao bàn giao kiểm SHA-256 với bản gốc; không ghi đè kết quả khi nghiên cứu tiếp.
- Link nội bộ dùng đường dẫn tương đối, dấu `/`, đúng chữ hoa/thường; tránh đường dẫn máy phát triển.
- Evidence chọn để chia sẻ đặt dưới `evidence/`, tránh `artifacts/` bị Git ignore. Không đưa database, cookie, token, key hoặc dữ liệu người thật vào tài liệu.

## Kiểm tra khi đóng gói

Từ gốc repo chạy `python docs/tools/check_links.py`. Công cụ kiểm tệp đích/anchor Markdown trong README, notices và tầng `docs/` mới; không truy cập Internet/gọi model. Kiểm chữ hoa/thường để tài liệu vẫn mở trên máy Linux.

[Manifest bàn giao](research/evidence-manifest.json) lưu mã băm và nơi lấy bản sao evidence. Mã băm chỉ giúp đối chiếu tệp, không chứng nhận phương pháp nghiên cứu.

ZIP toàn sản phẩm cần giữ manifests/lockfiles, scripts, migrations và tài liệu nguồn để tái tạo; không chỉ gom các file có trong source manifest benchmark. Thư viện cài đặt, model weights, cache, secrets và media có quyền truy cập riêng được xử lý theo hướng dẫn service.

## Giai đoạn hiện tại

Đã bổ sung lớp dẫn đường và bản sao các kết quả có sẵn. Tám chuyên đề là bản ngắn để nhóm rà, chưa phải tám nghiên cứu đã hoàn thành. Nghiên cứu đối chứng, nội dung slide, hướng dẫn một trang và chốt ZIP toàn sản phẩm làm sau khi nhóm thống nhất.

[Về mục lục](README.md)
