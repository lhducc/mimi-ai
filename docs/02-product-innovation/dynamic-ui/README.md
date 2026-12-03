# Khi giao diện hiểu điều người dùng đang muốn biết

**MiMi · Product Innovation / Context-aware Dynamic UI**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

> **Cập nhật tích hợp 03/12/2026:** các ví dụ/benchmark ghim `4302399` bên dưới giữ nguyên phạm vi lịch sử. Bản hiện tại bổ sung các hành vi sau, không đồng nghĩa đã xử lý mọi tổ hợp hội thoại.

| Tình huống | Hành vi hiện tại | Nguồn hiện hành |
| --- | --- | --- |
| Tìm phim hôm nay, rồi tìm rạp khác | Tra nhiều chuỗi bằng đúng phim/ngày; không bị khóa vào lịch rạp đang mở | [Tra cứu cinema](../../../mimi-ai/backend/mimi/cinema_search.py) |
| Chốt rạp hoặc cả rạp/phim | Áp dụng lựa chọn, chờ UI ACK, mở Phim hoặc Suất; chọn lại cùng ID vẫn chuyển bước | [Điều phối chuyển bước](../../../mimi-ai/backend/mimi/cinema_navigation.py) |
| Chọn ghế H2 / gợi ý cho cặp đôi | Chọn mã cụ thể không hỏi số người; một ô đôi có capacity=2, không suy số người từ số mã | [Seat policy](../../../mimi-ai/backend/mimi/request_policy.py), [phương án ghế](../../../mimi-ai/frontend/src/features/cinema/cinemaContext.ts) |
| VIP phía phải, ghế số2 tầng dưới | Lọc inventory theo loại/phía; ghế xe tra theo tầng/mã thực, hỏi lại khi mơ hồ | [Cinema context](../../../mimi-ai/frontend/src/features/cinema/cinemaContext.ts), [bus lookup](../../../mimi-ai/backend/mimi/bus_seats.py) |
| Suất sát giờ hoặc gần lịch hẹn | Cảnh báo và giữ quyền quyết định; dưới30 phút là khoảng đệm, chưa phải ETA đường đi | [Showtime readiness](../../../mimi-ai/backend/mimi/showtime_readiness.py), [lịch cá nhân](../../../mimi-ai/docs/personal-calendar.md) |

Kiểm chứng và giới hạn mới: [trạng thái kỹ thuật](../../../mimi-ai/docs/ai-build-status.md), [test điều hướng](../../../mimi-ai/backend/tests/test_cinema_navigation.py), [test phạm vi tra cứu](../../../mimi-ai/backend/tests/test_search_scope.py), [test browser/API](../../../mimi-ai/frontend/tests/personal-calendar.spec.ts). Chưa kiểm toàn bộ tổ hợp ngôn ngữ hay micro người thật cho các bản sửa này.

> Không chỉ hiển thị đúng giao diện, mà còn hiển thị đúng thông tin, đúng ngữ cảnh, đúng thời điểm.

## 1. Xem thêm một lựa chọn không có nghĩa là đổi quyết định

Bạn đang đặt vé xem phim vào tối thứ Bảy. Bạn đã chọn suất chiếu phù hợp, nhưng trước khi tiếp tục, bạn muốn biết liệu thứ Hai có lựa chọn tiết kiệm hơn không.

**Bạn:** “MiMi ơi, thứ Hai có suất nào rẻ hơn không?”

Điều bạn muốn lúc này là *tham khảo*, không phải đặt lại vé. Một trợ lý chỉ trả lời bằng lời có thể cung cấp thông tin, nhưng bạn vẫn phải tự tìm suất chiếu tương ứng trên màn hình. Một trợ lý chỉ biết điều khiển giao diện lại có thể hiểu nhầm rằng bạn muốn đổi ngày.

MiMi hướng đến cách tương tác khác: đưa thông tin cần so sánh lên giao diện, giữ nguyên lựa chọn hiện tại và để bạn quyết định bằng lời nói hoặc thao tác chạm.

![Hai trạng thái độc lập: suất thứ Bảy đang chọn và thông tin thứ Hai đang tham khảo](assets/two-states.svg)

*Hình 1. Minh họa nguyên lý, không phải ảnh chụp sản phẩm hoặc kết quả đo. Thứ Bảy/thứ Hai là ngày giả định.*

Điều đáng chú ý không nằm ở việc màn hình có thể thay đổi. Nó nằm ở **việc màn hình thay đổi để phục vụ câu hỏi mà không tự ý thay đổi quyết định của người dùng**.

## 2. Giao diện trở thành một phần của câu trả lời

Trong một luồng đặt vé thông thường, người dùng phải tự đọc lịch chiếu, giá và sơ đồ ghế. Những dữ liệu đó đã có trong ứng dụng; khó khăn là tìm đúng thông tin và kết nối chúng với nhu cầu hiện tại.

MiMi sử dụng các thành phần giao diện nghiệp vụ đã xây dựng sẵn để thay đổi cách trình bày thông tin theo câu hỏi. Đây không phải cơ chế để LLM sinh và thực thi mã giao diện tùy ý.

| Người dùng muốn biết | Giao diện có thể hỗ trợ | Điều không tự thay đổi |
| --- | --- | --- |
| Suất nào có giá thấp nhất trong tuần? | Hiển thị giá và làm nổi bật các suất đồng hạng trong phạm vi tuần. | Suất đang đặt. |
| Có suất nào sau 17 giờ? | Làm nổi bật suất thỏa điều kiện thời gian. | Ngày và giờ đã chọn. |
| Suất nào còn nhiều ghế? | Hiện số ghế còn khi API cung cấp thông tin. | Ghế đã chọn. |
| Có phương án hai ghế liền nhau không? | Gợi ý tối đa ba nhóm ghế không trùng nhau từ sơ đồ hiện hành, khi số người đã được xác nhận. | Lựa chọn ghế cho đến khi người dùng quyết định. |

Các hành vi trên được mô tả trong [thiết kế cinema theo ngữ cảnh](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/cinema-context-aware.md). Dữ liệu lấy từ API sandbox; giá là giá từ thấp nhất của suất, không phải báo giá cuối. Khi dữ liệu thiếu, hệ thống không nên tự suy ra một con số.

## 3. Một câu hỏi, hai loại trạng thái

Để hiểu vì sao đây là một bài toán kỹ thuật, hãy quay lại tình huống ban đầu. MiMi cần ghi nhận hai thông tin cùng lúc: suất người dùng đang đặt và ngày người dùng đang muốn xem thêm. Nếu chỉ dùng một trường ngày duy nhất cho cả hai mục đích, một câu hỏi tham khảo có thể ghi đè bản nháp đặt vé.

MiMi tách hai loại trạng thái:

| Trạng thái | Trách nhiệm | Trường liên quan |
| --- | --- | --- |
| Booking state | Lưu lựa chọn thực tế trong bản nháp. | `date`, `time`, `sessionId`, `seats` |
| Presentation state | Xác định thông tin cần hiển thị hoặc làm nổi bật. | `contextView`, `focusDate`, `focusTime`, `comparisonScope` |

Ví dụ, khi AI đề nghị xem giá của một ngày khác, nó có thể gửi phần tham số của một lệnh `update_ui` như sau:

```json
{
  "contextView": "price",
  "focusDate": "2026-12-07"
}
```

*Đây là ví dụ payload minh họa phần cập nhật giao diện, không phải log thực nghiệm hay toàn bộ envelope WebSocket.*

Không có trường `date` trong payload này. Mục đích là đổi góc nhìn, không phải đổi ngày đặt vé. Frontend tính thông tin từ lịch chiếu thuộc phạm vi tham khảo. Nếu người dùng chạm chọn một suất mới, ứng dụng mới cập nhật bản nháp theo ngày và mã suất tương ứng.

Để so sánh cả tuần, `comparisonScope: "week"` mở rộng phạm vi tính toán ra các ngày trong calendar, thay vì chỉ xét ngày đang chọn. Các suất có cùng mức giá tốt nhất đều cần được thể hiện, tránh việc chỉ chọn một kết quả tùy ý.

Nguồn: [schema và validator backend](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/backend/mimi/ui_actions.py), [hàm tính thông tin cinema](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/src/features/cinema/cinemaContext.ts).

## 4. AI hiểu yêu cầu; ứng dụng chịu trách nhiệm về dữ liệu

Một LLM có thể hiểu câu “suất nào rẻ hơn?”, nhưng điều đó không khiến nó trở thành nguồn dữ liệu đáng tin cậy về giá hay số ghế. Những thông tin đó thuộc về hệ thống dịch vụ.

MiMi phân chia trách nhiệm để AI tập trung vào ý định, còn nghiệp vụ và giao diện chịu trách nhiệm tính toán, kiểm tra và cập nhật trạng thái.

![Luồng từ ý định qua lệnh có cấu trúc đến UI và xác nhận trạng thái](assets/orchestration.svg)

*Hình 2. Sơ đồ rút gọn trách nhiệm của các lớp, không mô tả mọi nhánh lỗi hoặc toàn bộ giao thức.*

Backend kiểm tra cấu trúc lệnh; frontend kiểm tra điều kiện áp dụng, tính thông tin từ dữ liệu dịch vụ và công bố kết quả. ACK (acknowledgement) là phản hồi cho biết thao tác đã được áp dụng hay bị từ chối. Ngữ cảnh giao diện mới giúp phiên AI tiếp tục dựa trên trạng thái thực tế thay vì chỉ dựa vào những gì model đã định làm.

Vòng xác nhận này tạo thêm độ phức tạp và có thể phát sinh thời gian chờ. Một lệnh hợp lệ cũng chưa đảm bảo mọi lời đáp tự nhiên đều chính xác. Vì vậy, các phiên bản thử nghiệm mới còn kiểm tra một tập khẳng định trong lời đáp cuối trước khi hiển thị hoặc phát giọng nói; cơ chế này vẫn có giới hạn.

## 5. Khi người dùng vừa nói vừa chạm

Giả sử MiMi đã đưa ra ba phương án ghế. Người dùng có thể nói “chọn phương án số hai”, hoặc chạm trực tiếp vào phương án đó. Hai cách tương tác phải cùng tham chiếu một danh sách phương án đang có hiệu lực.

Nhưng nếu người dùng đổi suất, danh sách ghế cũ không còn là căn cứ hợp lệ. Chọn “phương án số hai” lúc này có thể áp dụng ghế thuộc suất khác. MiMi gắn phương án với phạm vi hiện hành và từ chối phương án cũ; thao tác bất đồng bộ còn phải kiểm tra lượt và bản nháp trước khi cập nhật.

```mermaid
flowchart TD
    A[MiMi gợi ý phương án ghế] --> B{Phạm vi còn hiệu lực?}
    B -->|Có| C[Người dùng nói hoặc chạm chọn]
    C --> D[Kiểm tra và cập nhật lựa chọn]
    B -->|Không, đã đổi suất| E[Từ chối phương án cũ]
    E --> F[Tham khảo phương án mới]
```

*Hình 3. Luồng khái niệm về hiệu lực của phương án ghế.*

Ở đây, Voice + Touch không chỉ có nghĩa là ứng dụng cung cấp hai nút nhập liệu. Hai phương thức cần dùng chung trạng thái nghiệp vụ để người dùng có thể chuyển đổi cách tương tác mà không phải bắt đầu lại.

## 6. Nhóm kiểm chứng điều gì?

### 6.1. Tham khảo giá rồi chủ động đổi suất

Ca kiểm thử trình duyệt trong `ai-ui-actions.spec.ts` sử dụng ngày mai/ngày kia, không phải thứ Bảy/thứ Hai trong ví dụ mở đầu. Ca này đưa lệnh có cấu trúc qua WebSocket giả lập và kiểm tra hành vi frontend với dữ liệu fixture.

![Trình tự kiểm thử xem giá rồi chạm đổi suất, mã suất 502 và 504](assets/test-trace.svg)

*Hình 4. Minh họa lại các assertion trong source test, không phải ảnh chụp kết quả chạy test mới.*

| Bước | Điều test kiểm tra |
| --- | --- |
| Chọn suất 20:00 ngày mai | Lựa chọn có mã `cinestar:502`. |
| Yêu cầu xem giá ngày kia | Thẻ suất 504 chứa `60.000`; thẻ 502 không còn trong góc nhìn hiện tại. |
| Chưa chạm suất mới | `date` vẫn là ngày mai và `sessionId` vẫn là `cinestar:502`. |
| Chạm suất 504 | Context cập nhật ngày kia và `sessionId` thành `cinestar:504`. |

[Đọc trực tiếp ca kiểm thử tại dòng 224–234](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/ai-ui-actions.spec.ts#L224-L234).

Ca này được thiết kế để kiểm tra sự phân tách giữa góc nhìn và bản nháp, cùng việc công bố trạng thái sau thao tác chạm. Vì đầu vào AI được mô phỏng, nó không tự chứng minh rằng LLM nhận diện đúng mọi câu tiếng Việt hoặc STT nhận dạng đúng lời nói.

### 6.2. Những kiểm tra bổ sung

- [Phương án ghế hết hiệu lực, dòng 196–223](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/ai-ui-actions.spec.ts#L196-L223): kiểm tra số người, lựa chọn phương án qua lệnh/chạm và từ chối `STALE_SEAT_OPTION` sau đổi ngày.
- [So sánh tuần, dòng 235–268](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/ai-ui-actions.spec.ts#L235-L268): kiểm tra các suất đồng hạng được highlight và lựa chọn được giữ nguyên trước thao tác chủ động.
- [Tài liệu QA cinema](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/cinema-context-aware.md): ghi nhận các lượt tích hợp Cinestar sandbox với DeepSeek Flash, gồm kiểm tra so sánh tuần và một chuỗi năm lượt thoại tổng hợp. Các evidence local được dẫn trong tài liệu gốc; không khẳng định đã truy cập lại mọi artifact hoặc chạy lại QA trong lần biên soạn này.

### 6.3. Giao diện đúng chưa chắc lời đáp đã đúng

Trong benchmark V4, nhóm tách riêng UI pass, answer pass và kết quả cuối. Chẳng hạn Flash baseline có 8/8 tác vụ gọi model đạt tiêu chí UI nhưng chỉ 7/8 đạt tiêu chí lời đáp. Sự chênh lệch cho thấy kiểm tra riêng giao diện là chưa đủ để đánh giá toàn bộ hội thoại.

Nguồn: [protocol V4](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/docs/benchmark-v4-protocol.md), [báo cáo và artifacts V4](https://github.com/lhducc/mimi-ai/tree/43023997d5564946410685360b7c5133044dc778/mimi-ai/output/benchmark-v4). Đây là kết quả của harness cụ thể, mẫu nhỏ và có sai lệch giao thức được ghi nhận; không dùng nó để khẳng định chất lượng chung của Flash hoặc toàn bộ Dynamic UI.

## 7. Phạm vi hiện tại và hướng mở rộng

| Nội dung | Phạm vi |
| --- | --- |
| Giao diện theo ngữ cảnh cinema | Đã triển khai, có kiểm thử và QA sandbox/local ở các phạm vi cụ thể. |
| Highlands và FUTA | Có tích hợp sandbox và các góc nhìn theo ngữ cảnh riêng tại bản main sau PR #12; chuyên đề này không đánh giá đầy đủ hai miền đó. |
| Lịch cá nhân và sở thích dài hạn | Đã đọc lịch theo tài khoản để tư vấn/cảnh báo trong app; chưa đồng bộ lịch ngoài, push khi đóng app hoặc bộ nhớ sở thích dài hạn. |
| Hiệu quả với người dùng thực | Chưa đủ nghiên cứu để định lượng giảm thao tác, thời gian hoặc mức độ hài lòng. |
| Giao dịch và production | Không có bằng chứng về giao dịch tiền thật hoặc vận hành production end-to-end ở bản nền này. |

Xem [PR #12](https://github.com/lhducc/mimi-ai/pull/12) và [snapshot mã nguồn](https://github.com/lhducc/mimi-ai/tree/43023997d5564946410685360b7c5133044dc778) để phân biệt khả năng mới với các tài liệu lịch sử.

## 8. Từ điều khiển ứng dụng đến hỗ trợ quyết định

Giá trị mà MiMi hướng tới không phải là thay người dùng quyết định mọi thứ. Đó là giảm công sức tìm kiếm và kết nối thông tin, để người dùng có thể tập trung vào quyết định của chính mình.

Với một câu hỏi về giá vé, giao diện có thể trở thành công cụ so sánh. Với câu hỏi về ghế, nó có thể trở thành công cụ xem các phương án. Và khi người dùng muốn hành động, lời nói và thao tác chạm cùng tiếp tục trên trạng thái đó.

**Thay vì yêu cầu người dùng thích nghi với công nghệ, MiMi hướng tới việc giúp công nghệ thích nghi với người dùng.**

---

*Nền kỹ thuật: `43023997d5564946410685360b7c5133044dc778` (PR #12). Chuyên đề mẫu Phase 3; các sơ đồ là minh họa biên tập, không phải evidence gốc. Không có phép đo mới trong lần biên soạn này.*
