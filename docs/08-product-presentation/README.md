# Từ câu chuyện sản phẩm đến một trải nghiệm có thể kiểm chứng

**MiMi · Product Presentation**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

## 1. Một sản phẩm, ba cách tìm hiểu

Người xem có thể hiểu ý tưởng MiMi thông qua một video ngắn. Nhưng để hiểu sâu hơn, họ cần biết điều gì đã chạy thật, điều gì là minh họa và cơ chế nào đứng sau trải nghiệm.

Nhóm sử dụng các hình thức trình bày bổ trợ nhau: Product Launch để giới thiệu vấn đề và cách tiếp cận, Product Demo để cho thấy tương tác đã ghi nhận, tài liệu và source/evidence để kiểm chứng.

![Ba tầng trình bày sản phẩm](assets/presentation-layers.svg)

*Hình 1. Vai trò của các lớp nội dung, không phải quy trình chấm điểm chính thức.*

## 2. Product Launch — MiMi giải quyết vấn đề gì?

Video launch đã chốt ngày 02/12/2026. Timeline trong LaunchV3.tsx có 2.306 frame tại 30 fps (khoảng 76,9 giây). Mạch kể từ pain point, sự xuất hiện của MiMi, diễn đạt nhu cầu, hiểu/gợi ý, đổi ý, đến những nhu cầu đi lại và đồ uống.

| Mạch câu chuyện | Vai trò |
| --- | --- |
| Pain point và câu hỏi mở | Giới thiệu khoảng cách giữa nhu cầu và thao tác |
| MiMi xuất hiện | Đưa ra cách tiếp cận trợ lý đồng hành |
| Nói nhu cầu, hiểu và gợi ý | Giải thích vai trò Voice-first và context |
| Đổi ý | Nhấn mạnh quyền điều chỉnh của người dùng |
| Nhiều nhu cầu thường ngày | Mở rộng định vị ngoài một dịch vụ |
| Signature | Kết nối trở lại thông điệp thương hiệu |

Launch là nội dung giới thiệu và diễn giải sản phẩm. Không dùng cảnh dựng để khẳng định một API, model hoặc tích hợp production đã được xác nhận.

Nguồn: [Launch timeline](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/video/studio/src/LaunchV3.tsx), [Video README](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/video/README.md).

## 3. Product Demo — xem điều gì thực sự xảy ra?

Bản demo đã chốt có 3.000 frame tại 30 fps (100 giây). EDL (edit decision list — danh sách quyết định dựng) ghi ba lượt cinema, một lượt bus và một lượt drink, cùng các phần request/action/reply của recording.

![Timeline video launch và demo](assets/video-timeline.svg)

*Hình 2. Thời lượng từ source timeline, làm tròn. Bản ghép chính được tài liệu video ghi khoảng 2 phút 57 giây.*

| Nội dung demo | Điều có thể quan sát | Nơi tìm hiểu thêm |
| --- | --- | --- |
| Cinema | Lựa chọn ban đầu D5/D6, tinh chỉnh E5/E6 và lựa chọn E5/E6 theo facts của EDL | [Dynamic UI](../02-product-innovation/dynamic-ui/README.md) |
| Bus | Một lượt request/action/reply được ghi lại | [Engineering](../03-engineering-excellence/README.md) |
| Drink | Một lượt request/action/reply được ghi lại | [Product Innovation](../02-product-innovation/README.md) |

Nguồn: [EDL và hash recording](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/video/studio/src/voiceDemoEdit.json) · [Media proof](https://github.com/lhducc/mimi-ai/tree/4302399/mimi-ai/video/public/voice-proof).

### Video có thể chứng minh điều gì?

Theo tài liệu video, demo dùng recording qua micro ảo → PhoWhisper → DeepSeek → UI ACK → d3 thật. EDL ghi UI được ghi lại ở tốc độ 1x, không tái dựng UI hay chèn transcript/lời đáp; các khoảng chờ và phần cuối câu trả lời được cắt biên tập. Dữ liệu nghiệp vụ ở bản quay thuộc phạm vi FE local, chưa phát hành vé, gửi đơn hay thanh toán thật.

Vì vậy demo minh họa tương tác trong môi trường ghi hình. **Không dùng thời lượng video để tính độ trễ end-to-end hoặc tỷ lệ thành công.** Trạng thái tích hợp Highlands/FUTA sau PR #12 được chứng minh bằng source/QA tương ứng, không suy từ video cũ.

## 4. Tìm tài liệu theo câu hỏi

| Nếu muốn tìm hiểu | Điểm bắt đầu |
| --- | --- |
| Tại sao MiMi tồn tại? | [Product Strategy](../01-product-strategy/README.md) |
| Voice, UI và thao tác chạm kết hợp ra sao? | [Product Innovation](../02-product-innovation/README.md) |
| AI và ứng dụng chia trách nhiệm thế nào? | [Engineering Excellence](../03-engineering-excellence/README.md) |
| Nhóm nghiên cứu model, feedback và STT thế nào? | [Research & Benchmark](../04-research-benchmark/README.md) |
| Ai có quyền quyết định giao dịch và dữ liệu? | [Compliance & Responsible AI](../05-compliance-responsible-ai/README.md) |
| Khi kết nối lỗi hoặc trạng thái chưa rõ thì sao? | [Quality & Production Readiness](../06-quality-production/README.md) |
| Giá trị với người dùng đã được kiểm chứng đến đâu? | [Product Validation](../07-product-validation/README.md) |

Mỗi chuyên đề đưa luận điểm trước, sau đó dẫn tới source, test hoặc report cụ thể. Không bắt người đọc phải giải nén tất cả benchmark để hiểu ý nghĩa chính; evidence gốc vẫn được giữ để kiểm chứng.

## 5. Khả năng tái dựng và bàn giao

Tài liệu video ghi ba export đã chốt (launch, demo và bản ghép); thư mục out/ không được commit. Bản nộp MP4 cần được nhóm xác nhận từ export thực tế, không giả định link source là link tải video cuối.

Source Remotion, lockfile, recording và media cần thiết nằm trong repository; media được quản lý Git LFS. Đọc [hướng dẫn dựng lại](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/video/README.md) để lấy asset và render bản đã chốt. Không cần gọi model trả phí để render lại nội dung đã có; script capture chỉ dùng khi chủ động ghi mới.

### Các thành phần hồ sơ

Theo [checklist chuẩn bị bài nộp](#5-khả-năng-tái-dựng-và-bàn-giao) do nhóm lưu, hồ sơ gồm hướng dẫn sản phẩm PDF tối đa một trang A4, source ZIP có README và khai báo, mô tả PDF tối đa mười slide, MP4 tối đa ba phút quay sản phẩm thật. Checklist dựa trên ảnh thể lệ nhóm cung cấp; cần đối chiếu bản chính thức trước khi nộp.

Cần nhóm chốt URL/tài khoản trải nghiệm và bản deploy, bản export MP4 cuối, slide/PDF, quyền tài sản, ZIP và thời điểm freeze. Không đánh dấu các hạng mục này hoàn tất chỉ vì source hoặc kế hoạch tồn tại.

---

**Câu chuyện giúp người xem hiểu giá trị; demo giúp nhìn thấy cách tương tác; evidence giúp kiểm chứng điều được trình bày.**

[README sản phẩm](../../README.md) · [Checklist nộp bài](#5-khả-năng-tái-dựng-và-bàn-giao) · [Khai báo nguồn](../../THIRD_PARTY_NOTICES.md)

*Phạm vi commit 4302399; chưa xem lại file MP4 xuất cuối, kiểm quyền media hoặc xác nhận hồ sơ nộp hoàn chỉnh trong lượt biên soạn.*
