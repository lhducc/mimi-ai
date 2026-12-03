# Một model thông minh hơn có luôn tạo ra trải nghiệm tốt hơn?

**MiMi · Research & Benchmark**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

## 1. Câu hỏi nghiên cứu xuất phát từ đâu?

Khi người dùng nói “chọn phương án số hai”, model có thể hiểu đúng nhưng gửi một lệnh chứa cả số phương án và danh sách ghế. Ứng dụng từ chối vì hai cách chọn không được phép trộn lẫn. Nếu model tiếp tục gửi cùng lệnh, người dùng vẫn không hoàn thành được tác vụ.

Một lần thất bại như vậy không chỉ đặt câu hỏi về độ thông minh của LLM. Nó đặt câu hỏi về cách MiMi cung cấp context, kiểm lệnh, giải thích lỗi và tiếp nhận kết quả.

Nhóm đã thực hiện bốn lượt nghiên cứu LLM cùng các thử nghiệm STT và kiểm chứng reliability. Mỗi lượt giữ nguyên evidence của nó; tài liệu này là lớp diễn giải, không sửa điểm hoặc thay thế báo cáo gốc.

## 2. V1 và V2 — cùng một MiMi, thử thay model

V1 đặt nền cho so sánh DeepSeek Flash/Pro nhưng trần chi phí khiến độ phủ hai model lệch. Không dùng V1 để xếp hạng.

V2 điều chỉnh cách chạy: tám tác vụ chữ, hai tác vụ thoại tổng hợp cho mỗi model; output tối đa 1.024 token, tối đa 30 request/model và ba request/lượt, non-thinking.

| V2 | Flash | Pro |
| --- | ---: | ---: |
| Thành công cuối, tác vụ chữ | 8/8 | 8/8 |
| Tác vụ chữ không cần sửa lệnh | 6/8 | 7/8 |
| Thành công cuối, thoại tổng hợp | 2/2 | 1/2 |
| Request model | 18 | 19 |

Điều thú vị không phải hai model đều đạt 8/8 ở chữ, mà là **đường đi đến kết quả không giống nhau**. Flash có hai ca và Pro có một ca bị từ chối vì thiếu số người rồi mới hỏi lại. Pro có một ca thoại gửi lệnh chọn phương án không hợp lệ ba lần trước khi giới hạn lượt/quota dừng quá trình.

Review còn ghi nhận cách gọi ghế thường liền nhau thành “ghế đôi”. Điểm tự động không thay đổi hồi tố. Thành công tác vụ không bảo đảm từng câu trả lời đều chính xác.

V2 ước tính token/cache 0,04506511 USD, upper 0,2828931 USD; chưa đối soát hóa đơn.

**Evidence:** [V1/V2, phương pháp và các bản gốc](../research/01-llm-interchangeability/README.md) · [V2 CSV/PDF/ZIP](https://github.com/lhducc/mimi-ai/tree/4302399/docs/research/01-llm-interchangeability/preliminary/v2).

## 3. V3 — nếu model nhận thông báo lỗi hữu ích hơn thì sao?

Hãy so sánh hai kiểu phản hồi minh họa: “lệnh không hợp lệ” và “không được gửi số phương án cùng danh sách ghế; hãy gửi số phương án thuộc danh sách hiện tại”. Kiểu thứ hai cho model thông tin để sửa. Đây là ví dụ giải thích ý tưởng, không phải trích nguyên văn payload benchmark.

V3 thử bốn nhóm: Flash/Pro × baseline/detailed. Protocol chủ đích chỉ đổi thông tin feedback lỗi, giữ schema, validator, UI và system prompt. Chạy text, tắt STT/TTS; controller và ACK thật với HTTP sandbox replay và frozen clock. Có 4 pilot, 32 phiên main và 8 fault target, tổng 56 lượt gồm setup, 103 paid requests.

![Kết quả main V3](assets/v3-results.svg)

| Nhóm | Thành công cuối | Đúng lần đầu | Median first text (ms) |
| --- | ---: | ---: | ---: |
| Flash baseline | 5/8 | 5/8 | 2.446,63 |
| Flash detailed | 7/8 | 6/8 | 2.414,06 |
| Pro baseline | 8/8 | 7/8 | 4.874,05 |
| Pro detailed | 8/8 | 7/8 | 5.586,92 |

Main chỉ tính tám tác vụ đích mỗi nhóm, không cộng lượt chuẩn bị G. Fault target đều 2/2 ở cả bốn nhóm, nên không quan sát được cải thiện tỷ lệ phục hồi cuối ở hai lỗi được đưa vào.

**Điều cần thận trọng:** audit ghi 20/24 cặp clean-start giống byte, bốn cặp O khác lịch sử chuẩn bị G/tool IDs/lời đáp. Pilot decision-file ghi trễ do lỗi encoding Windows; audit ghi pilot được đọc trước main nhưng đây không phải xác nhận độc lập. Review không mù, không độc lập nhiều người.

Bộ chấm V3 còn bỏ sót một số sai giá, thứ trong tuần và tự giả định số người. Vì vậy 8/8 theo bộ chấm V3 không đồng nghĩa tám lời đáp hoàn toàn đúng.

**Evidence V3:** [PDF báo cáo](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v3/MiMi-Benchmark-v3-Bao-cao.pdf) · [CSV từng lượt](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v3/MiMi-Benchmark-v3-tung-luot.csv) · [ZIP minh chứng](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v3/MiMi-Benchmark-v3-Minh-chung.zip).

## 4. V4 — khi giao diện đúng và lời đáp đúng là hai tiêu chí khác nhau

Một màn hình có thể hiện đúng suất rẻ nhất nhưng lời MiMi nói sai giá hoặc sai ngày. Nếu chỉ kiểm UI, ca đó có thể được tính thành công dù người dùng nhận thông tin mâu thuẫn.

V4 bổ sung oracle (kỳ vọng được xác định trước khi đo), chấm UI, lời đáp và khả năng giữ lựa chọn riêng; thêm trusted party size, guard câu hỏi/phủ định và kiểm lời cuối. Đây là phiên bản hệ thống khác V3, không phải phép A/B trực tiếp giữa hai phiên bản.

Mỗi nhóm main có chín target, trong đó một policy-only không gọi model và tám tác vụ có gọi model. Bảng dưới chỉ dùng tám tác vụ model. Tổng 130 paid requests, 76 lượt ghi nhận gồm main, setup, pilot và fault/setup.

![Kết quả thành công cuối main V4](assets/v4-results.svg)

| Nhóm | UI đúng | Lời đáp đúng | Giữ trạng thái | Thành công cuối | Đúng lần đầu |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flash baseline | 8/8 | 7/8 | 8/8 | 7/8 | 6/8 |
| Flash detailed | 8/8 | 8/8 | 8/8 | 8/8 | 7/8 |
| Pro baseline | 6/8 | 6/8 | 7/8 | 5/8 | 5/8 |
| Pro detailed | 6/8 | 7/8 | 7/8 | 6/8 | 6/8 |

Median first text lần lượt 2.326,31; 2.315,73; 4.749,86; 5.338,45 ms. Đây là mốc text trong harness, không phải thời gian người dùng nghe âm thanh.

### Vì sao Pro không đạt như V3?

Trong V4 có trường hợp guard chặn null/mảng rỗng và lời đáp lệch với thao tác đổi ngày. Model, contract và validator cùng tham gia tạo kết quả. Việc phát hiện lỗi tương thích không có nghĩa toàn bộ chênh lệch do một nguyên nhân. Giả thuyết kiểm context quá sớm sau ACK ở các ca prep vẫn cần tái hiện độc lập.

Không kết luận Flash luôn tốt hơn Pro. Cũng không lấy việc detailed tăng điểm trong mẫu nhỏ để tuyên bố hiệu ứng ổn định.

### Fault injection và các sai lệch protocol

Fault injection là chủ động đưa lỗi vào để xem cách hệ thống phản ứng, không phải đếm lỗi do model tự sinh. V4 fault target lần lượt 2/2, 2/2, 1/2, 2/2. Tám trên tám lượt chuẩn bị tạo options/trusted party nhưng không hoàn tất lời đáp, lịch sử prep không commit. Case party-size-zero không đạt raw equality do revision 10/8; bỏ revision để so chỉ là phân tích khám phá. Case option-and-seats có bốn payload trước feedback giống hệt theo audit.

Có chín lần ghi nhận CINEMA_RESPONSE_NOT_VERIFIED; một main target và tám prep chạm giới hạn bảy vòng. Không ghi nhận HTTP error của provider trong dữ liệu nêu trên. Không quy lỗi điều phối thành lỗi nhà cung cấp.

Ước tính chi phí V4 theo usage/cache 0,126120488 USD; upper không cache giờ cao điểm 1,04854536 USD, chưa đối soát. Tổng request bao gồm cả setup và repair.

**Evidence V4:** [Protocol và hậu kiểm](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/benchmark-v4-protocol.md) · [PDF báo cáo](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v4/MiMi-Benchmark-v4-Bao-cao.pdf) · [CSV từng lượt](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v4/MiMi-Benchmark-v4-tung-luot.csv) · [ZIP minh chứng](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v4/MiMi-Benchmark-v4-Minh-chung.zip).

## 5. STT — nhận đúng tên riêng quan trọng như thế nào?

Khi người dùng nói tên rạp hoặc thương hiệu, chỉ một từ nhận sai có thể làm đổi đối tượng nghiệp vụ. Nhóm thử VietASR, context hints theo catalog, decoder bias/hotword và PhoWhisper-small CT2.

Dữ liệu một giọng: 83 câu, train 59, dev 12, test 12, tổng 342,18 giây; test holdout chưa đánh giá trong hai report. Train/dev/test chia theo cụm câu, không phải theo người nói mới.

![So sánh STT trên tập dev](assets/stt-tradeoff.svg)

| Dev 12 câu | VietASR | PhoWhisper |
| --- | ---: | ---: |
| WER chuẩn hóa | 25,86% | 23,28% |
| Mean sau endpoint | 102,90 ms | 291,31 ms |
| Môi trường | CPU INT8 | CUDA int8_float16 |

WER là tỷ lệ lỗi từ (thay, bỏ, thêm) so với transcript tham chiếu, không phải tỷ lệ tác vụ thất bại. PhoWhisper có WER thấp hơn 2,58 điểm phần trăm trong tập dev này nhưng thời gian sau endpoint cao hơn. Hai cấu hình phần cứng khác nhau; feed WAV nhanh hơn realtime; không suy ra tốc độ cuộc gọi hoặc hiệu năng model độc lập.

Context hints trên dev có 13 mention, raw exact 3, hints cover 7; bao gồm cả tên trong câu phủ định. Đây là coverage tên ứng viên, không phải WER mới. Decoder bias có mức gây lặp và chưa đưa vào Calling. Nhóm chưa hoàn tất fine-tune trọng số STT.

Nguồn: [STT training/experiments](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/training/README.md) · [Voice research](../research/02-voice-pipeline/README.md).

## 6. Bằng chứng nào trả lời câu hỏi nào?

| Bằng chứng | Trả lời | Không trả lời |
| --- | --- | --- |
| Unit/browser test dùng fixture | Contract, UI, state, race có hoạt động theo ca? | Model thật có hiểu câu nói? |
| QA sandbox + model thật | Luồng cụ thể có phối hợp được không? | Tỷ lệ thành công dân số người dùng |
| Audio tổng hợp / mic ảo | Chuỗi voice hoạt động trong ca xác định? | WER nhiều giọng hoặc p95 latency thật |
| Fault injection | Phục hồi ra sao với lỗi được đưa vào? | Tần suất lỗi tự nhiên |
| V1–V4 | Quan sát theo phiên bản/harness | Chứng minh nhân quả riêng kiến trúc hoặc xếp hạng chung |

## 7. Nhóm học được gì?

Việc kiểm soát ứng dụng không thể dừng ở kiểm lệnh model. Cần kiểm cả trạng thái thật và lời đáp phản ánh trạng thái đó. Feedback chi tiết là một hướng hữu ích để nghiên cứu, nhưng còn cần thiết kế đối chứng chặt hơn, nhiều tác vụ và review độc lập.

Các bước nghiên cứu tiếp theo được đề xuất: tái hiện riêng lỗi V4, giữ input tương đương giữa nhóm, chốt tiêu chí và mẫu số trước chạy, đánh giá STT trên test holdout và nhiều người nói, đo end-to-end voice theo thiết bị/điều kiện.

Không có dữ liệu mới từ những đề xuất này.

---

**Mục tiêu của benchmark không phải chứng minh mọi lựa chọn của nhóm đều đúng, mà giúp nhóm biết lựa chọn nào cần tiếp tục kiểm chứng.**

*Dữ liệu lấy từ handover ngày 03/12 và các report đã tồn tại. Không chạy benchmark mới; không kiểm độc lập toàn bộ frozen source/hash hoặc hóa đơn. V3 dùng Git base 0d948ce cùng frozen source 111 file; không gán phép đo cũ cho main 4302399. Chi tiết và artifacts giữ nguyên tại các đường dẫn trên.*
