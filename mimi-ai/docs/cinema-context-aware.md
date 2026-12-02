# Cinema: giao diện theo ngữ cảnh hội thoại

Ngày triển khai: 02/12/2026. Phạm vi: cinema, dùng chung surface thủ công và Calling. FUTA và Highlands chưa được mở rộng; chờ tích hợp và kiểm thử riêng.

## Hành vi

- Hỏi giá: hiện giá vé từ thấp nhất của từng suất và gợi ý suất có giá thấp nhất trong phạm vi đang so sánh.
- Hỏi chỗ trống: hiện số ghế còn/tổng ghế khi API có dữ liệu và gợi ý suất còn nhiều ghế nhất.
- Hỏi lịch sau một giờ: làm nổi bật suất thỏa điều kiện, giữ các suất khác để đối chiếu.
- Hỏi giờ kết thúc: hiện giờ phim xong từ `endsAt`; suất qua nửa đêm ghi thêm ngày. Không suy diễn giờ về nhà hoặc lịch cá nhân.
- Đi theo nhóm: đọc sơ đồ để tìm ghế cùng hàng, liền số và còn trống; không ghép ghế đôi hoặc vượt khoảng trống trong sơ đồ.
- Gợi ý ghế: tối đa ba phương án không trùng ghế, đánh số trên sơ đồ và thẻ lựa chọn. “Chọn phương án số 2” và chạm thẻ dùng chung phương án đã công bố. Gợi ý không tự chọn ghế.

Đổi góc nhìn chỉ thay thông tin trình bày. `focusDate`/`focusTime` là tham chiếu, khác `date`/`time` là lựa chọn. Xem ngày khác vẫn giữ suất/ghế đang chọn; bấm một suất của ngày đang xem mới cập nhật booking. Highlight gợi ý và viền tham chiếu tách khỏi trạng thái đã chọn.

## Hợp đồng và nguồn dữ liệu

Chuẩn bị v4: câu hỏi so sánh/gợi ý và chỉ dẫn phủ định được kiểm trước khi phát action thay lựa chọn; lệnh `suggestedSeats` không được làm mất danh sách đánh số đang có. Lời đáp cuối được kiểm lại với snapshot sau mọi action trước text/TTS; thông tin cụ thể sai bị chặn và yêu cầu sửa, có log lời gốc và chi phí lần sửa. Không coi bộ luật là khả năng hiểu mọi câu. Xem [protocol và phạm vi bộ chấm v4](benchmark-v4-protocol.md). Kiểm offline trên lời đáp v3 bắt lại ca Flash nói sai giá và Pro nói sai thứ mà bộ chấm cũ bỏ sót, không ghi đè điểm hoặc artifacts v3.

Sửa sau benchmark v3 (02/12/2026): Session lưu số người từ câu người dùng nói rõ; không lấy từ mặc định, lịch sử lời MiMi hoặc `cinemaContext`. Chưa biết số người mà yêu cầu gợi ý ghế thì hỏi lại, chưa gọi model để tạo phương án. Backend chặn `partySize`, số ghế gợi ý, `cinema_adjacent_seats.count` và lựa chọn phương án cũ nếu số ghế không khớp số người đã xác nhận. “Phương án số 2” không xác nhận hai người. Thay đổi số người cập nhật giá trị; câu mơ hồ/phủ định về số người khiến hệ thống cần xác nhận lại; rời cinema xóa giá trị trong phiên. Bộ luật nhận diện bảo thủ, không khẳng định hiểu mọi cách diễn đạt tiếng Việt.

Kiểm thử hồi quy dùng provider giả lập và UI acknowledgement giả lập, không tính vào benchmark và không gọi API trả phí. Kết quả v3 được giữ nguyên trên mã nguồn trước bản sửa; không dùng kết quả đó để tuyên bố bản sửa đã được benchmark lại.

Kiểm chứng bản sửa: 185 test backend đạt; `ai-ui-actions.spec.ts` có 16 test UI đạt và 6 test live không chạy; `npm run check` đạt. WebSocket của backend mới đang chạy trả đúng câu hỏi số người và 16 audio chunk local cho “Gợi ý vài phương án ghế giúp mình”, không phát action chọn/gợi ý ghế hoặc gọi model ở nhánh này. Chưa chạy lại DeepSeek Flash/Pro sau bản sửa, chưa xác nhận lại mic thật.

So sánh cả tuần dùng `comparisonScope: week`: xét đủ bảy ngày trong calendar, bỏ giới hạn `focusDate`/`focusTime`, làm nổi bật mọi ngày và suất đồng hạng. Phần suất hiển thị các gợi ý kèm ngày để không chỉ mở lịch của ngày đang chọn. So sánh một ngày dùng `comparisonScope: day` và `focusDate`. Chọn một suất gợi ý dùng đúng ngày của suất đó; chạm đổi ngày quay về phạm vi ngày. Booking không đổi khi chỉ hỏi so sánh.

QA live sửa focus tuần: Cinestar + DeepSeek Flash xác nhận đúng hai suất giá 75.000đ: 04/12 10:00 và 08/12 14:25. Cả thẻ ngày và thẻ suất đều được kiểm `data-context-match=true`, giữ suất 03/12 18:00; không có lỗi, action week được UI xác nhận. Evidence local: `backend/artifacts/cinema-voice-qa/1796200061004-cinestar-text/evidence.json`.

`update_ui` cho cinema nhận `contextView`: `schedule`, `price`, `availability`, `adjacent`, `endTime`, `seats`, `clear`; các tham số `afterTime`, `endBefore`, `partySize` (1–8), `focusDate`, `focusTime`. `optionIndex` (1–3) chọn phương án hiện hành và không được trộn với đổi rạp/phim/ngày/giờ/ghế. Backend và frontend đều kiểm schema; dịch vụ khác từ chối những trường này.

Model chỉ chọn góc nhìn và điều kiện. FE tính số liệu bằng `cinemaContext.ts` từ catalog/suất/sơ đồ đối tác, rồi công bố cùng snapshot trong UI context và action acknowledgement. Model không được truyền giá, số ghế trống hoặc giờ kết thúc tự tạo. Dữ liệu thiếu giữ trạng thái chưa có thông tin, không dùng dữ liệu mẫu thay thế.

Góc nhìn và phương án ghế ở bộ nhớ, gắn với rạp/phim/ngày/suất. Đổi scope làm phương án cũ hết hiệu lực; chọn một phương án thì bỏ các gợi ý. Chạm ghế cũng bỏ gợi ý. Hành động bất đồng bộ kiểm tra lượt và draft còn hiện hành trước khi commit, tránh ghi đè thao tác mới.

Đọc sơ đồ cho so sánh ghế liền nhau giới hạn 20 suất trong ngày, bốn request mỗi đợt, deadline chung 6 giây. Những sơ đồ không đọc được vẫn là chưa biết. Số liệu là snapshot sandbox; giá là giá **từ**, không phải báo giá cuối. Chưa giữ ghế, tạo đơn đối tác, phát hành vé hoặc thanh toán. Ghế được kiểm với snapshot đang có khi chọn; chưa có bảo đảm inventory tại giao dịch thật.

## Kiểm chứng và cách thử

Fixture API kiểm desktop 1440 và mobile 390: đổi thông tin inline, so sánh khác ngày không đổi booking, chọn suất từ ngày đang xem, ghế liền nhau, chọn phương án bằng action/chạm, hủy phương án cũ, dữ liệu thiếu, hết chỗ và suất qua ngày. Fixture không thay cho kiểm tra API thật.

Luồng live riêng đã chạy năm lượt với Cinestar sandbox + DeepSeek Flash: chọn suất → hỏi giá → hỏi sau 17 giờ → gợi ý ba cặp ghế → chọn phương án số 2. Lựa chọn suất giữ nguyên khi so sánh; các action được UI xác nhận, phương án số 2 áp dụng đúng E6/E7. Bằng chứng local: `backend/artifacts/cinema-voice-qa/1796198922197-cinestar-text/evidence.json`. Đây là kiểm tra tích hợp local, chưa phải benchmark hai model hoặc production.

Mở Calling với backend local và lần lượt nói:

1. “Đặt phim [tên phim] tại [rạp] ngày mai suất [giờ], chưa chọn ghế.”
2. “Suất nào rẻ nhất ngày mai? Hiện giá để mình so sánh, giữ nguyên suất đang chọn.”
3. “Có suất nào sau 17 giờ?”
4. “Gợi ý ba phương án hai ghế liền nhau.”
5. “Chọn phương án số 2.”

Tên phim/rạp/giờ phải có trong sandbox hiện hành. Với giá/giờ kết thúc không có dữ liệu, UI báo thiếu thay vì bịa thông tin.

Kiểm tra thoại tổng hợp cũng đạt đủ năm lượt: d3 tạo WAV → micro ảo Chrome → PhoWhisper → DeepSeek Flash → action UI → d3 trả lời. STT nghe lệch tên rạp nhưng model đối chiếu catalog đúng; lượt cuối chọn đúng E6/E7, không có error và mọi action được xác nhận. Evidence: `backend/artifacts/cinema-voice-qa/1796199255902-cinestar-voice/evidence.json`. Đây là audio tổng hợp, chưa thay cho việc người dùng thử mic thật với tính năng context-aware mới.
