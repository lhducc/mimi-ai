# Thu dữ liệu STT MiMi trên máy

Đây là công cụ thu giọng **người thật**, kiểm nhãn và đo baseline, chưa phải bản STT đã fine-tune. Không dùng file clone giọng MiMi/d3 để thay dữ liệu người dùng. Không gửi audio lên Hugging Face, DeepSeek hoặc cloud.

## Chạy

Từ `mimi-ai/`:

```powershell
npm run stt:collect
```

Mở `http://127.0.0.1:8770`. Trang thu âm riêng, không đổi UI ứng dụng hoặc tự bật micro. Mỗi người chọn mã s01/s02…, đồng ý lưu local, đọc câu, dừng thu, **nghe lại**, chỉnh bản chép lời nếu cần rồi xác nhận lưu. Chỉ bấm lưu mới ghi audio xuống máy. WAV PCM16 mono 16 kHz, dài 0,35–20 giây, dùng cùng xử lý micro của Calling. Nếu đọc nhầm, ưu tiên thu lại; không giữ nhãn theo câu mẫu khi audio thực tế khác.

84 câu: 60 train, 12 dev, 12 test. Có MiMi, Cinestar, tên rạp, phim, địa điểm, ngày/giờ, số người, đồ uống, câu sửa ý và các câu chứa “mình” để tránh học nhầm mọi “mình” thành MiMi. Bộ này là điểm bắt đầu thu thử, **không đủ bằng chứng** rằng model sẽ tốt hơn hoặc đáp ứng nhiều giọng/vùng miền. Có thể thu trong nhiều buổi; mỗi người dùng mã riêng. Không trộn các câu dev/test vào dữ liệu luyện. Muốn đánh giá tổng quát cần người đọc/bối cảnh độc lập ngoài nhóm huấn luyện.

## Dữ liệu

Mặc định nằm ở `backend/data/stt-training/`, đã bị Git ignore:

- `recordings/<speaker>/<prompt>-<id>.wav`: bản thu giữ riêng, không ghi đè lần trước.
- `recordings.jsonl`: transcript do người đọc kiểm tra, split, speaker, thời lượng và đồng ý sử dụng.
- `export/train.jsonl`, `dev.jsonl`, `test.jsonl`: dùng lần thu mới nhất của từng người/câu, kiểm tra không trùng audio hoặc nhãn qua split.
- `export/baseline-dev.json`: raw transcript và WER/CER baseline, không sửa bằng alias/catalog trước khi chấm.

```powershell
# Danh sách câu CSV để đọc/chia cho người thu.
npm run stt:dataset -- prompts
# Sau khi đã có bản thu ở cả ba nhóm:
npm run stt:dataset -- export
# Chạy VietASR local trên dev để đo baseline, không gọi API trả phí:
npm run stt:dataset -- evaluate --split dev
```

Kết quả cùng người đọc nhưng câu khác nhau chỉ phản ánh thích nghi cá nhân, không phải đánh giá giọng người chưa gặp. Giữ test để so sánh cuối; không dùng lỗi test làm dữ liệu train rồi báo cải thiện trên chính test đó. Đo lại độ trễ khi có model ứng viên, không chỉ độ chính xác.

## Điều kiện còn thiếu để fine-tune trọng số

### Thử ưu tiên từ khóa ngay trong decoder — 30/11/2026

Sau khi người dùng tiếp tục báo sai MiMi/Highlands/Jollibee, đã thử `sherpa-onnx==2.0.3` trong venv riêng `backend/artifacts/stt-context-env`, không cài vào venv inference hoặc đổi Calling. Dùng đúng bốn file VietASR đã pin/hash, modified beam search và hotwords. Đây là thay cách giải mã âm thanh trong thí nghiệm, không sửa transcript bằng LLM và không fine-tune trọng số. Tài liệu chính thức: [Sherpa hotwords](https://k2-fsa.github.io/sherpa/onnx/hotwords/index.html), [API transducer](https://github.com/k2-fsa/sherpa-onnx/blob/master/sherpa-onnx/python/sherpa_onnx/offline_recognizer.py). Không có BPE training model, nên đường token là các cách ghép hợp lệ từ tokens.txt, chưa thể khẳng định trùng tokenizer gốc.

Tái chạy từ backend với Python của venv thử: `python -m training.decoder_bias --split train --scores 0,1.5,3,5 --token-paths prefix --active-paths 16`. Chỉ có split train/dev, không cho đọc test. Pin dependencies tại requirements-decoder.txt. Báo cáo nằm ở export/decoder-bias-*.json; venv/audio/report đều ignore Git. Train dùng để chọn mức 5, sau đó đo dev mức 0 và 5; không chọn tiếp theo lỗi test.

Kết quả chưa đủ để thay runtime: trên 59 train, cấu hình prefix/16-path/mức 5 nhận đúng 10/12 lượt MiMi, 0/4 Highlands, 0/1 Jollibee. Dev: 2/2 MiMi, 0/1 Highlands; dev không có Jollibee. Không thấy chèn tên vào câu không chứa tên ở các tập nhỏ này. WER dev raw tăng 26,72% → 27,59%, vì có cách viết “Mi Mi”; nếu coi “Mi Mi” tương đương “MiMi”, WER 26,72% → 25,00%. Thời gian decode file dev trung bình khoảng 241 → 260 ms, không gồm micro/VAD và không phải latency hội thoại. Mức ưu tiên cao hơn ở train làm lặp MiMi và giảm chất lượng. So sánh này dùng cùng decoder trên cả WAV, khác baseline SDK/VAD trước đó; không lấy hai kiểu baseline làm cùng một phép đo.

Quyết định: chưa đưa decoder này vào Calling vì hai thương hiệu vẫn chưa đạt. Giữ nguyên STT đang chạy; chưa thử/thay base khác vì người dùng trước đó chọn giữ VietASR. Bước có thể cân nhắc là benchmark một checkpoint khác trong môi trường riêng; chưa tải/cài model đó và không thể hứa nó nhận đúng ba tên trước khi đo.

### Mốc dữ liệu người thật — 30/11/2026

Đã xuất 83 bản s01: 59 train, 12 dev, 12 test, tổng 342,18 giây. Người dùng cho phép bỏ câu `train-cinema-06`; không chuyển câu holdout sang bù train. Kiểm tín hiệu tự động: không im lặng, không RMS dưới −40 dBFS, không clipping quá 1%; đây không thay thế việc nghe kiểm từng nhãn. Baseline VietASR raw trên dev: WER chuẩn hóa 25,86%, CER 20,32%; phép chấm hiện không quy đổi số đọc thành chữ số nên một phần lỗi là khác cách viết số, không thể suy ra tỷ lệ câu hiểu sai từ WER. Chưa chạy test để giữ đánh giá cuối độc lập.

Snapshot manifest và báo cáo nằm trong `data/stt-training/export/snapshots/<dataset-hash>/`; giữ các WAV gốc, không upload. `training-readiness.json` lưu hash dữ liệu, base đã pin, baseline, câu bỏ qua và lý do chưa khởi chạy training. Check lại nguồn chính thức cùng ngày vẫn chỉ thấy INT8 ONNX/tokens, chưa có checkpoint trainable tương thích. Người dùng đã chọn giữ VietASR và tối ưu ngữ cảnh trước, không đổi base/trọng số. Chưa cài thêm framework hoặc tạo trọng số ứng viên.

### Gợi ý tên theo catalog — giữ nguyên STT

`mimi/stt_context.py` tạo gợi ý tên từ catalog hiện tại, không thay transcript. MiMi/My/Mi chỉ được gợi ý khi có ngữ cảnh gọi tên; không thay “mình”. Các dạng “hai lần/hai lên”, “xin thanh” quan sát từ TRAIN được giới hạn theo ngữ cảnh và tên còn trong catalog. Tên mất âm/so gần đúng/nhiều ứng viên yêu cầu xác nhận; executor chặn show_service/update_ui cho lượt đó. Tên trong câu phủ định vẫn chỉ là mention, không phải lựa chọn. Không tự thêm tên bị STT bỏ hoàn toàn.

Đã chạy VietASR local trên 59 câu train, lưu `export/baseline-train.json`. Chạy từ backend: `.venv/Scripts/python.exe -m training.context_eval` để đo từ baseline train/dev đã lưu (không đọc test). Kết quả `export/context-evaluation.json`: train 39 mention catalog, khớp thẳng 12, gợi ý phủ 20; dev 13 mention, khớp thẳng 3, gợi ý phủ 7; không thêm candidate ngoài mention chuẩn ở cả hai tập. Đây là độ phủ tập ứng viên tên, **không phải WER cải thiện, tỷ lệ hiểu ý định hoặc UI thành công**; bao gồm tên trong phủ định, phụ thuộc các biến thể catalog đã biết và chỉ một giọng đọc. WER raw giữ nguyên; còn nhiều tên bị mất hoàn toàn hoặc nghe quá xa. Lookup trung bình dưới 1 ms ở phép đo local nhỏ này; không gọi thêm model.

Lượt DeepSeek riêng xác nhận “Xin Thanh” hỏi lại Cinestar Quốc Thanh, “My ơi” đáp như gọi MiMi và “mình đã nói hai lần rồi” không tự mở Highlands. Chỉ gửi ba câu chữ cho phép thử, không gửi audio/dataset. Báo cáo `export/context-live-check.json`; 96 test backend, npm run check và 7 ca browser ai-ui-actions (gồm 3 DeepSeek thật) đạt. Chưa benchmark hội thoại micro người thật sau cập nhật.

Nguồn model đang dùng (`dangvansam/viet-asr`, snapshot đã pin) hiện cung cấp encoder/decoder/joiner **ONNX INT8 và tokens**, chưa tìm thấy checkpoint huấn luyện cùng recipe tương thích. Thư mục local cũng chỉ có bốn file đó. Không thể gọi việc sửa rule/catalog hoặc thu âm là đã fine-tune model.

Nguồn kiểm tra ngày 30/11/2026: [files model](https://huggingface.co/dangvansam/viet-asr/tree/main), [SDK và mô tả model](https://github.com/dangvansam/viet-asr). Chưa tải checkpoint khác, chưa đổi STT, chưa cài PyTorch vào môi trường inference và chưa thuê GPU/cloud. Máy có RTX 2050 4 GB; khả năng train cần xác minh theo checkpoint/recipe thực tế, không suy ra chỉ từ tên GPU.

Khi có audio/nhãn đã duyệt **và** checkpoint trainable: khóa phiên bản base/recipe, tạo môi trường huấn luyện riêng, fine-tune trên train, chọn checkpoint bằng dev, đo test độc lập và latency, rồi mới xuất model ứng viên và cân nhắc thay runtime. Giữ bản gốc làm đối chứng/rollback.
