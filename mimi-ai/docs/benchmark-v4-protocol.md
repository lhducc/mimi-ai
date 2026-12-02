# Chuẩn bị benchmark cinema v4

## Ghi nhận sau phép đo ngày 02/12/2026

Đã hoàn tất, 130 request trả phí; 76 lượt ghi nhận gồm 36 phiên đích chính, 20 lượt chuẩn bị chính, 4 pilot và 16 lượt ở phần lỗi chủ động. Các kết quả chính trên tám tác vụ có gọi model mỗi nhóm: Flash hiện tại 7/8, Flash phản hồi rõ hơn 8/8; Pro hiện tại 5/8, Pro phản hồi rõ hơn 6/8. Bốn câu hỏi đích thiếu số người xử lý bằng policy được tính riêng. Mã đang đo không đổi giữa pilot/main/fault; bản sao và hash nằm trong evidence.

Chi phí ước tính theo token/cache 0,126120488 USD; ước tính bảo thủ giờ cao điểm, không cache 1,04854536 USD; chưa đối soát hóa đơn. Tám lượt chuẩn bị lỗi tạo được UI nhưng không kết thúc bằng lời; lịch sử chuẩn bị không được lưu. Ca số người bằng 0 lệch UI revision 10/8, ca chọn phương án kèm ghế có bốn payload giống hệt trước biến phản hồi lỗi. Không che sai lệch hoặc quy điểm chênh lệch riêng cho model/phản hồi lỗi. Có lỗi guard chặn nhầm null/mảng rỗng; chưa sửa trong phép đo.

Báo cáo và minh chứng tại `output/benchmark-v4/`; dữ liệu local `backend/artifacts/benchmark-v4-2026-12-02/`. Phần dưới giữ mô tả chuẩn bị và các điều kiện dự kiến trước khi chạy; không phải tuyên bố chưa có kết quả hiện tại.

## Kế hoạch trước phép đo

Chưa chạy benchmark trả phí. Tài liệu này mô tả bản sửa và điều kiện cần chốt trước khi chạy. V3, PDF, ZIP và điểm cũ giữ nguyên.

Kiểm tra local ngày 02/12/2026: 215 test backend đạt; 16 test UI đạt, 6 test live không chạy; `npm run check` đạt. Test Session dùng provider/ack giả lập để kiểm action bị chặn trước UI, lời sai chưa được phát, khôi phục lời đáp và bỏ câu trả lời cũ sau thao tác tay. Đây không phải số đo chất lượng Flash/Pro sau bản sửa hoặc kiểm chứng mic thật.

## Những thay đổi được đo

- Số người lấy từ xác nhận của người dùng, không lấy từ suy đoán của model.
- Câu hỏi so sánh/gợi ý và phủ định không cho phép lệnh thay lựa chọn tương ứng. Khi khách chọn rõ hoặc giao chọn, vẫn cho phép thao tác qua schema, revision và acknowledgement hiện có. Bộ luật không bảo đảm hiểu mọi cách diễn đạt.
- Khi đã công bố phương án đánh số, lệnh `suggestedSeats` không được âm thầm thay chúng. Muốn gợi ý lại dùng `contextView=seats`; muốn chọn dùng `optionIndex` sau khi người dùng chọn.
- Lời đáp cuối được đối chiếu với UI sau mọi lệnh, trước khi gửi text/TTS. Bộ kiểm tra phát hiện một số lỗi cụ thể: số phương án không còn đúng, mã ghế ngoài lựa chọn/phương án hiện tại, nhầm ghế liền nhau thành ghế đôi, một số khẳng định giao dịch không có bằng chứng, thứ/ngày, giá và suất rẻ nhất được nhắc bằng định dạng rõ ràng. Lịch thứ/ngày được tính bằng code và cung cấp cho model.
- Nếu phát hiện sai, giữ lại lời đáp bị chặn trong event `CINEMA_RESPONSE_MISMATCH`, yêu cầu model trả lời lại; không sửa UI để hợp thức hóa lời nói. Vẫn áp dụng giới hạn vận hành bảy vòng và timeout hiện có; hết vòng trả lỗi, không phát lời xác nhận sai đã phát hiện. Việc trả lời lại có thể phát sinh thêm chi phí, phải tính đầy đủ.

## Cách chấm

`backend/mimi/benchmark_v4.py` và CLI `backend/scripts/grade_benchmark_v4.py` chỉ chấm offline, không gọi model.

Mỗi lượt phải có ba phần riêng:

1. UI có đúng kết quả dự kiến lấy độc lập từ sandbox không?
2. Lời đáp có đúng mọi thông tin được nói không?
3. Các lựa chọn chưa được phép đổi có giữ nguyên không?

Oracle phải được chốt từ dữ liệu sandbox và yêu cầu tác vụ trước khi chạy. Không lấy chính UI sau lượt làm đáp án chuẩn. Trường `ui` chứa các trường cần khớp, kể cả `cinemaContext`/options khi tác vụ yêu cầu; `preserve` chứa các trường phải giữ nguyên; `facts` là context chuẩn độc lập cho đối chiếu lời đáp. Mỗi lượt có ID riêng cho cả model/cấu hình/lần lặp, không dùng chung ID cho các lượt khác nhau.

Bộ kiểm tra ngôn ngữ không hiểu đầy đủ mọi câu tiếng Việt, không tự chứng nhận toàn bộ tên phim/rạp, giá hoặc hàm ý giao dịch. Vì vậy mọi lượt cần đọc lại toàn bộ lời đáp và đối chiếu sandbox. Chưa có review có tên người/công cụ thực hiện thì `taskPassed=null` nếu các kiểm tra khác đạt; không tự tính là thành công. Sai đã phát hiện không được review ghi đè thành đạt. Công bố rõ người đọc là thành viên nhóm, Codex hay người độc lập; không gọi việc Codex đọc là đánh giá mù độc lập.

Không dùng một tỷ lệ đạt chung để thay cho ba phần trên. Lưu cả lời đáp bị chặn, số lần sửa và số request thực tế; hệ thống cứu được tác vụ không đồng nghĩa model đúng ngay lần đầu.

## So sánh công bằng

- Phép đo tác vụ tự nhiên có thể gồm nhiều lượt nối tiếp; giữ cả lỗi ở bước chuẩn bị và ảnh hưởng đến bước sau. Không âm thầm nạp lại phương án để cứu điểm.
- Phép đo riêng khả năng sửa lỗi phải dùng cùng context, lịch sử, phương án, lệnh sai và UI revision đã đóng băng cho các model/cấu hình. `frozen_recovery_input` tạo seed và SHA-256; `assert_paired_inputs` từ chối khi dữ liệu lệch. Chỉ thay nội dung phản hồi lỗi theo biến thí nghiệm đã khai báo. Không để model tự tạo lịch sử chuẩn bị khác nhau rồi gọi đó là đầu vào giống nhau.
- Mỗi phép đo ghế cần số người đã xác nhận trong phiên; chuẩn bị trạng thái backend này qua cùng lượt xác nhận hoặc cùng seed được khai báo. Không chỉ nhét `partySize` vào UI để vượt kiểm tra nguồn số người.
- Ghi `paidRequestCount` từ log provider thực tế cho từng lượt, bao gồm mọi lần sửa. Nhánh hỏi số người không gọi model được ghi `policy-only`, kiểm riêng tính đúng của hệ thống và loại khỏi mẫu số so chất lượng Flash/Pro. Lệnh lỗi chủ động không phải lỗi model hay request trả phí.
- So cả lời model ban đầu và kết quả cuối sau bảo vệ. Nếu dùng cấu hình output khác production, nêu rõ khác biệt. Không thay giới hạn giữa các nhóm hoặc giấu lượt bị cắt/ngắt/lỗi.

## Kịch bản cần có trước khi chốt chạy

Chưa biết số người; trả lời số người ở lượt sau; đổi hai sang ba; phủ định số cũ; số phương án khác số người; tạo rồi chọn phương án; gợi ý lại; phương án hết hiệu lực sau đổi suất; hỏi giá ngày/cả tuần và suất đồng hạng; nói giờ rảnh nhưng chưa chọn; đồng ý đổi sau khi được gợi ý; đọc lại ghế sau thao tác tay; chạm UI khi model đang xử lý; dữ liệu thiếu/API lỗi; phân biệt chọn ghế và giữ chỗ thực sự.

Chốt số ca, số lần lặp, thứ tự chạy, nguồn dữ liệu, phiên bản code, cấu hình model và tiêu chí review trước khi gọi API. Hiện mới có bộ chấm, seed kiểm đầu vào và test local; chưa tạo bộ dữ liệu v4, runner trả phí, báo cáo hay kết quả v4.
