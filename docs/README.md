# MiMi · Product & Engineering Documentation

MoMo Tech Contest 2026 · 404 Sleep Not Found

> Thay vì yêu cầu người dùng thích nghi với công nghệ, MiMi hướng tới việc giúp công nghệ thích nghi với người dùng.

Bộ tài liệu tổ chức theo tám trụ cột, từ câu chuyện sản phẩm đến cách hiện thực hóa, nghiên cứu và giới hạn. Không cần đọc tuần tự: chọn câu hỏi bạn quan tâm, rồi theo đường dẫn đến source, test hoặc báo cáo gốc.

## Tám trụ cột

| Trụ cột | Câu hỏi dẫn đường |
| --- | --- |
| [01 · Product Strategy](01-product-strategy/README.md) | Vì sao một hệ sinh thái nhiều dịch vụ cần một phương thức tương tác mới? |
| [02 · Product Innovation](02-product-innovation/README.md) | Giọng nói, Dynamic UI và thao tác chạm bổ trợ nhau thế nào? |
| [03 · Engineering Excellence](03-engineering-excellence/README.md) | Vì sao AI hiểu đúng vẫn chưa đủ để hệ thống hoạt động đúng? |
| [04 · Research & Benchmark](04-research-benchmark/README.md) | Một model thông minh hơn có luôn tạo ra trải nghiệm tốt hơn? |
| [05 · Compliance & Responsible AI](05-compliance-responsible-ai/README.md) | AI được phép làm gì, và quyền quyết định thuộc về ai? |
| [06 · Quality & Production Readiness](06-quality-production/README.md) | Hệ thống phản ứng thế nào khi kết quả chưa rõ hoặc kết nối lỗi? |
| [07 · Product Validation](07-product-validation/README.md) | Những bằng chứng nào xác nhận hành vi, và còn cần đo giá trị gì? |
| [08 · Product Presentation](08-product-presentation/README.md) | Launch, demo, tài liệu và evidence bổ trợ nhau ra sao? |

### Hai chuyên đề trải nghiệm

- [Context-aware Dynamic UI](02-product-innovation/dynamic-ui/README.md) — xem thông tin ngày khác mà giữ nguyên lựa chọn.
- [Accessibility](02-product-innovation/accessibility/README.md) — nghe, kiểm tra, sửa và xác nhận trên cùng nghiệp vụ.

## Nguồn và phạm vi

Giữ cách tổ chức tám trụ cột của `docs/revamp`. Các phân tích và benchmark lịch sử lấy nền kỹ thuật [4302399](https://github.com/lhducc/mimi-ai/commit/43023997d5564946410685360b7c5133044dc778) sau PR #12; các mục cập nhật 03/12/2026 dẫn tới code/test hiện tại, không chạy lại hay gán lại kết quả V3/V4. Các sơ đồ biên tập không phải screenshot hoặc phép đo mới.

### Cập nhật tích hợp 03/12/2026

- [Dynamic UI](02-product-innovation/dynamic-ui/README.md): tìm rạp theo phim/ngày ngoài rạp đang mở, chọn ghế theo sức chứa/loại/phía, chọn rạp/phim chuyển bước sau UI ACK.
- [Engineering Excellence](03-engineering-excellence/README.md): tài khoản, hồ sơ, địa chỉ và lịch đã nối API; bản nháp UI và phiên đối tác vẫn có ranh giới riêng.
- [Quality & Production](06-quality-production/README.md): kết quả kiểm tra và giới hạn hiện tại, giữ CI/EC2 từ `main`.
- [Product Validation](07-product-validation/README.md): hồi quy trình duyệt và API, phân biệt kiểm thử phần mềm với nghiên cứu người dùng.
- Tài liệu vận hành chi tiết vẫn thuộc service: [lịch cá nhân](../mimi-ai/docs/personal-calendar.md), [trạng thái AI](../mimi-ai/docs/ai-build-status.md), [EC2](../deploy/ec2/README.md).

- [Research evidence](research/README.md) — kho nghiên cứu ban đầu, xem trụ cột 04 để tìm V3/V4.
- [Trạng thái và readiness cập nhật theo handover](06-quality-production/README.md).
- [Tài sản, dữ liệu, thư viện và AI](../THIRD_PARTY_NOTICES.md).
- Hướng dẫn chạy và thành phần bài nộp: [README sản phẩm](../README.md).

[Về README sản phẩm](../README.md)
