# MiMi — Research Context

Nền bàn giao: **`43023997d5564946410685360b7c5133044dc778`**, 03/12/2026. Không chạy benchmark/model trả phí trong handover hoặc bước chuẩn bị merge. Số dưới đây được đọc từ artifact/báo cáo đã tồn tại; bản trích aggregate có source SHA-256, không tạo thêm quan sát thực nghiệm.

## Câu hỏi nghiên cứu và phân loại bằng chứng

| Hướng | Câu hỏi đã ghi trong repo | Bằng chứng hiện có |
|---|---|---|
| Đổi model | Cùng MiMi, đổi Flash/Pro có giữ task quality và đồng bộ tool/UI/lời nói? | Hai phép đo sơ bộ cinema v1/v2. Không phải đối chứng chứng minh kiến trúc làm model tương đương. |
| Feedback lỗi | Phản hồi tool cụ thể hơn có giúp sửa lệnh/hoàn thành tác vụ? | v3/v4, 2 model × baseline/detailed, lỗi tự nhiên và fault injection riêng. |
| Voice/STT | Tên riêng sai ở đâu; chờ ở endpoint/STT/LLM/TTS bao lâu? | Dữ liệu một giọng, dev STT, smoke/local latency, QA mic ảo; thiếu benchmark đại diện người dùng thật. |
| Context-aware UI | Khi hỏi/chạm/thay scope, state và lời đáp có khớp? | Unit/browser tests, QA sandbox, một phần kịch bản benchmark. Chưa ablation riêng từng cơ chế. |
| Reliability | Chặn/recover lệnh sai, giữ quyền người dùng và xử lý timeout thế nào? | Test schema/ACK/revision/race; observer giữ ghế Cinestar; fault injection; QA partners. Chưa nghiên cứu tải/production tổng hợp. |

Mục lục nghiên cứu cũ tại `docs/research/README.md` chỉ ghi v1/v2. Đây là mốc trước v3/v4; không coi nó là nguồn cập nhật cuối cùng. `mimi-ai/docs/benchmark-v4-protocol.md` có phần **ghi nhận sau phép đo** ở đầu; phần kế hoạch bên dưới vẫn giữ câu “chưa chạy”. Khi trích phải ghi thời điểm, không ghép hai trạng thái thành mâu thuẫn chưa giải quyết.

## LLM v1 và v2 — sơ bộ đổi model

Nguồn tracked: `docs/research/01-llm-interchangeability/{README,methodology}.md`, `preliminary/v1/{report.pdf,evidence.zip}`, `preliminary/v2/{report.pdf,results.csv,evidence.zip}`. Bản nguồn local: `mimi-ai/backend/artifacts/model-flexibility-2026-12-02/`, `model-flexibility-v2-2026-12-02/`. Hash bản sao tại `docs/research/evidence-manifest.json`.

- **V1:** thiết kế 8 tác vụ chữ và subset audio tổng hợp, Flash/Pro, non-thinking. Trần tiền làm độ phủ hai model lệch; không dùng điểm thành xếp hạng. Handover không phục dựng một tỷ lệ toàn bộ mới từ các lượt không được chạy.
- **V2:** output1024, tối đa30 request/model và3 request/lượt; context theo tác vụ; cùng pipeline STT/TTS trong các ca thoại. Kết quả chữ cuối Flash **8/8**, Pro **8/8**; không cần sửa lệnh Flash **6/8**, Pro **7/8**. Thoại tổng hợp Flash **2/2**, Pro **1/2**.
- Số request Flash18/Pro19. `report-summary.json` ước tính usage/cache **0,04506511 USD**, upper **0,2828931 USD**; không phải hóa đơn đã đối soát hoặc giá hiện hành để dự toán tương lai.
- Pro voice/V2 gửi `optionIndex` kèm danh sách ghế, lặp lệnh không hợp lệ rồi bị quota/lượt chặn. Có nhận đúng “phương án số hai” không đồng nghĩa hoàn thành UI; không đủ cơ sở kết luận STT hoặc model hoàn toàn không hiểu.
- Review có trường hợp gọi ghế thường liền nhau là “ghế đôi”. Điểm tự động giữ nguyên, ghi sai ngữ nghĩa riêng; final task pass không chứng minh mọi câu đúng.

## V3 — can thiệp thông tin lỗi tool

Nguồn: `mimi-ai/output/benchmark-v3/` (PDF, CSV, ZIP); local `mimi-ai/backend/artifacts/benchmark-v3-2026-12-02/`; [aggregate và record metrics](evidence/benchmark-v3-metrics.json). Harness `benchmark_v3.py` và `frontend/scripts/benchmark-cinema-v3.mjs`.

Protocol `declaration.json`: chỉ đổi nội dung feedback lỗi, giữ schema/validator/UI/system prompt trong phép đo; 4 nhóm Flash/Pro × baseline/detailed. Pilot4 không tính main; main32 phiên (U/O/W/M ×2×4), fault8. O có G chuẩn bị thật, không thay bằng options giả nếu G sai. Tổng56 lượt gồm setup, 103 paid request; injected command không tính là request model/lỗi tự nhiên.

Runtime là text, STT/TTS tắt, UI/controller/ACK thật với sandbox HTTP replay và frozen clock. Non-thinking, output2048 trong harness; Session tối đa7 vòng/60s, HTTP45s; không cap USD/request giữa lượt. Manifest nguồn đo ghi baseGitCommit `0d948ce...`, **kèm source dirty/frozen111 file**; không đồng nhất Git base với toàn bộ code đã đo.

| Main, mỗi nhóm8 tác vụ đích | Thành công theo bộ chấm v3 | Đúng lần đầu | Median first text (ms) |
|---|---:|---:|---:|
| Flash baseline | 5/8 | 5/8 | 2446,63 |
| Flash detailed | 7/8 | 6/8 | 2414,06 |
| Pro baseline | 8/8 | 7/8 | 4874,05 |
| Pro detailed | 8/8 | 7/8 | 5586,92 |

Fault target: cả bốn nhóm2/2 cuối; không có cải thiện tỷ lệ phục hồi cuối ở hai lỗi đã chọn. Một số nhóm detailed cần ít request hơn, nhưng chỉ là quan sát nhỏ, không ước lượng hiệu ứng ổn định. Không trộn lượt G chuẩn bị vào mẫu số target.

Giới hạn đã lưu trong audit: input đầu clean-start giống byte trong20/24 cặp;4 cặp O khác vì lịch sử G/tool IDs/lời đáp khác. Đây là confound; không phải thử nghiệm feedback-only công bằng tuyệt đối cho O. Pilot decision-file ghi trễ do lỗi encoding Windows, không backdate; audit nói pilot đã đọc trước main. Đây là lời ghi nhận audit, không bằng chứng độc lập về toàn bộ trình tự quyết định.

Chi phí theo phase: pilot8 request upper0,05439714; main72 upper0,54078474; fault23 upper0,19266912 USD. Cache estimate tương ứng0,003259498 /0,040507058 /0,008800992. Xem JSON trước khi tổng hợp; không phải đối soát tài chính.

Review Codex không mù, không độc lập nhiều người: Flash có ca tự giả định2 người mà validator chấp nhận; có ca công bố3 options nhưng state mất danh sách gây lỗi nối tiếp; bộ chấm bỏ sót sai giá rẻ nhất và thứ trong tuần. **8/8 tự động v3 không phải 8 câu trả lời hoàn toàn đúng.** Không sửa điểm/ZIP v3 để biến thành kết quả của guard mới.

## V4 — oracle, lời đáp và policy được chấm riêng

Nguồn: `mimi-ai/output/benchmark-v4/`; local run `benchmark-v4-2026-12-02`; protocol `mimi-ai/docs/benchmark-v4-protocol.md`; [aggregate](evidence/benchmark-v4-metrics.json). Harness `benchmark_v4.py`, `benchmark_v4_live.py`, grader offline và frontend runner cùng version.

Thay đổi từ v3: trusted party size, chặn câu hỏi/phủ định làm mutation, giữ numbered options, đối chiếu lời cuối trước text/TTS, oracle UI/preserve/facts lấy trước đo; cần semantic review có tên. Nhánh hỏi số người không gọi model phải tách khỏi denominator chất lượng model. Đây là **hệ thống khác v3**, không dùng điểm hai phiên bản làm A/B trực tiếp.

Run hoàn tất pilot/main/fault, **130 paid requests**, **76 recorded turns**:36 phiên đích chính +20 setup chính +4 pilot +16 lượt fault/setup. Mỗi nhóm main có9 target, trong đó1 policy-only và8 tác vụ gọi model; bảng dưới dùng mẫu số8. UI pass, answer pass, preserve và final success là các trường khác nhau.

| Main | UI pass | Answer pass | Preserve | Final success / model tasks | First attempt | Median first text ms |
|---|---:|---:|---:|---:|---:|---:|
| Flash baseline | 8 | 7 | 8 | 7/8 | 6 | 2326,31 |
| Flash detailed | 8 | 8 | 8 | 8/8 | 7 | 2315,73 |
| Pro baseline | 6 | 6 | 7 | 5/8 | 5 | 4749,86 |
| Pro detailed | 6 | 7 | 7 | 6/8 | 6 | 5338,45 |

Fault target mỗi nhóm2: Flash baseline2/2, detailed2/2, Pro baseline1/2, detailed2/2. Không tự quy phần chênh này cho feedback/model vì điều kiện chuẩn bị không hoàn toàn đạt protocol.

**Deviations bắt buộc công bố:**

-8/8 lượt fault preparation tạo UI options/trusted party nhưng không kết thúc bằng lời; lịch sử chuẩn bị không commit. Không coi chúng là ca prep đạt toàn bộ.
- `party-size-zero`: raw input khác UI revision10/8; normalized bỏ revision giống nhau chỉ là chẩn đoán khám phá. Tiêu chí raw equality ban đầu vẫn fail, không nới hồi tố.
- `option-and-seats`:4 payload trước feedback giống hệt theo audit. Tách case này khi bàn công bằng input.
- `CINEMA_RESPONSE_NOT_VERIFIED` có9 lần ghi nhận; một target main chạm7 vòng, tám prep cũng chạm giới hạn. Provider HTTP errors rỗng, usage không thiếu; không gán lỗi orchestration thành lỗi nhà cung cấp.
- Source/harness đang đo giữ nguyên theo audit; audit/hash được đọc, handover không tự chứng nhận lại mọi byte frozen source. Bản đồ hash handover giúp kiểm tiếp.

Chi phí theo token/cache **0,126120488 USD**, upper không cache giờ cao điểm **1,04854536 USD**, chưa đối soát hóa đơn. Tổng130 gồm pilot9/main106/fault15 và cả setup/repair; không chia số request target để gọi đó là toàn chi phí mỗi phiên.

### Phân tích lỗi và mức xác minh

| Nhận định | Mức độ | Giới hạn |
|---|---|---|
| Có lệnh tự suy số người và lời sai mà v3 vẫn chấm pass | Quan sát trong results/review v3; regression mới tái hiện nhóm lỗi | Không ước lượng tần suất production. |
| Guard chặn nhầm null/mảng rỗng; lời nói có thể không khớp đổi ngày UI | Được nêu trong protocol hậu kiểm/review v4, có code/test liên quan | Chưa sửa/chạy lại để thay điểm; cần tái hiện riêng bản nền trước khi khẳng định đã giải quyết. |
| Một nguyên nhân prep không kết thúc có thể là kiểm context quá sớm sau ACK | **Giả thuyết**, review v4 nói cần xác minh riêng | Chưa có thực nghiệm nhân quả/trace audit độc lập đủ để chốt root cause duy nhất. |
| Detailed feedback có thể giảm một số vòng sửa | Quan sát mô tả trong mẫu nhỏ | Chưa chứng minh hiệu ứng ổn định hoặc cải thiện mọi kiểu lỗi. |
| Flash cao hơn Pro trong v4 | Đúng cho bảng điểm hệ thống/harness này | Không chứng minh Flash luôn tốt hơn, không phải model-only leaderboard. |

## STT — dữ liệu gốc, phương pháp và giới hạn

`mimi-ai/backend/training/README.md` và export local `mimi-ai/backend/data/stt-training/export/`. Dữ liệu83 utterances: train59/dev12/test12;231,82/52,34/58,02 giây (tổng342,18). Cùng một giọng ở các split, phrase holdout; không unseen-speaker evaluation. WAV/nhãn cá nhân **không** đưa lên handover. Aggregate có hash file gốc: [stt-metrics](evidence/stt-metrics.json).

Hai report VietASR/PhoWhisper dùng persistent worker thật + Silero, feed WAV nhanh hơn realtime. VietASR CPU INT8; PhoWhisper CUDA int8_float16; mean sau endpoint **không** gồm người dùng ngừng nói, LLM, TTS hoặc đầu phát browser. Dev12: WER normalized VietASR0,25862069 (25,86%), PhoWhisper0,23275862 (23,28%); latency102,90/291,31ms. WER raw có khác định dạng số; không bằng tỷ lệ intent/UI thất bại. `testEvaluated=false` ở hai report.

Context name hints: train39 mention, raw exact12, hints cover20; dev13, raw3, hints7; unexpected candidates0 trong tập nhỏ. Bao gồm tên trong phủ định; **không** là WER giảm, task success hoặc bằng chứng an toàn tổng quát. Lookup dev mean0,449ms trong report; không cộng thành cải thiện toàn pipeline.

Decoder-bias/hotword experiments trong training README: có mức bias gây lặp, hai thương hiệu chưa đạt; chưa triển khai Calling. PhoWhisper thử trước no-repeat-ngram3 có WER khác nhưng lặp dấu câu; không chọn số thấp nhất của một cấu hình khác để quảng bá cấu hình cuối. **Không có trọng số STT fine-tuned do nhóm đã train/đánh giá.**

## Voice, reliability và QA nghiệp vụ

`ai-build-status.md`, `voice-cinema-qa-2026-12-02.md`, `highlands-futa-integration.md` có các mốc smoke/QA. Phải tách:

1. Test mocked provider/WS: kiểm protocol, validator, race; không voice/model quality.
2. WAV → mic ảo → PhoWhisper → DeepSeek → UI → d3: chuỗi có model thật nhưng audio tổng hợp/recorded và case nhỏ.
3. Người dùng thử mic và xác nhận hoạt động: phản hồi được tài liệu ghi lại, chưa có protocol/dataset mic thật độc lập.
4. Video: happy case cắt khoảng chờ; EDL lưu thao tác dựng, không dùng latency benchmark.

Cinestar hold evidence tracked có independent observer, browser2 conflict, hủy và hết hạn5 phút; idle65s là một kiểm tra giữ phiên không gọi LLM. Partner report ghi API live16 và browser11/skip13 tại mốc cũ; hardening mô tả test fail-before/pass-after. Handover đọc report/tests, **không chạy lại các ca live đó** hoặc cộng chúng vào253/47 test mới.

## Chưa đủ cơ sở để kết luận

Chưa chứng minh model-agnostic quality parity, lợi ích riêng của kiến trúc so baseline đơn giản, tác động nhân quả feedback trên toàn tác vụ, latency p95 voice production, WER đa vùng/ồn/đa người, hiệu quả người khiếm thị, lợi ích kinh doanh hoặc readiness giao dịch thật. Không có nghiên cứu tải, nhiều ngày, người review mù độc lập hoặc benchmark MoMo production. Các con số hiện có phải đi kèm phiên bản/harness/phạm vi thay vì một headline hợp nhất.
