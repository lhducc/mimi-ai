> Context do người dùng cung cấp ngày 01/12/2026. Đây là định hướng phát triển sau landing/video, không phải yêu cầu triển khai ngay hoặc xác nhận tính năng đã hoàn thành. Các ưu tiên P0/P1/P2 trong tài liệu là đề xuất bên trong bản context; quyết định mới nhất xem [định hướng sản phẩm](product-direction.md).

# MiMi – Personal AI Assistant & Context-aware Intelligence

**Project:** MiMi – Your Everyday AI Companion
**Competition:** MoMo Tech Contest 2026
**Team:** 404 Sleep Not Found

## 1. Bối cảnh và tầm nhìn sản phẩm

MiMi được định hướng trở thành **Your Everyday AI Companion – Trợ lý AI đồng hành cùng người dùng trong cuộc sống hằng ngày**.

MiMi không đơn thuần là một AI Agent giúp người dùng đặt vé xem phim, đặt vé xe, đặt đồ ăn, thức uống hay sử dụng các dịch vụ trong hệ sinh thái MoMo thông qua giọng nói.

MiMi cần có khả năng hiểu lịch trình, sở thích, thói quen, các giao dịch và những thông tin cá nhân mà người dùng cho phép sử dụng. Từ đó, MiMi có thể vận dụng những thông tin này để hỗ trợ người dùng đưa ra quyết định phù hợp hơn với hoàn cảnh thực tế.

Thay vì chỉ hiểu người dùng đang muốn làm gì, MiMi còn cần hiểu việc đó có phù hợp với lịch trình và nhu cầu của người dùng hay không.

Personal Assistant không phải một module hoạt động độc lập, mà là một năng lực dùng chung xuyên suốt hệ sinh thái MiMi.

## 2. Triết lý sản phẩm

### 2.1. Voice-first

Người dùng có thể quản lý lịch trình, thiết lập lời nhắc, cung cấp thông tin cá nhân và sử dụng các dịch vụ thông qua hội thoại giọng nói tự nhiên.

Không yêu cầu người dùng phải đi qua nhiều màn hình hoặc nhập liệu thủ công nếu MiMi có thể hỗ trợ thực hiện thông qua hội thoại.

### 2.2. Context-aware

MiMi cần hiểu ngữ cảnh ở nhiều cấp độ:

- Ngữ cảnh hội thoại hiện tại.
- Trạng thái giao diện người dùng đang tương tác.
- Lịch trình cá nhân.
- Sở thích và thói quen.
- Các dịch vụ đã sử dụng.
- Các giao dịch và đơn hàng.
- Thời gian hiện tại.
- Những sự kiện sắp diễn ra.

Các nguồn thông tin này cần được kết nối để tạo ra trải nghiệm cá nhân hóa xuyên suốt các dịch vụ.

### 2.3. Automatic Awareness

MiMi không yêu cầu người dùng cung cấp lại những thông tin mà hệ thống đã có.

Ví dụ, sau khi người dùng đặt vé xem phim thành công thông qua MiMi, hệ thống đã biết thông tin bộ phim, rạp chiếu, giờ chiếu và thời lượng phim.

Người dùng không cần nói thêm:

> MiMi ơi, nhớ lưu lịch xem phim này cho mình nha.

MiMi phải tự nhận biết đây là một sự kiện trong lịch trình của người dùng.

### 2.4. Proactive Assistance

MiMi không chỉ phản hồi khi người dùng đặt câu hỏi, mà còn có thể chủ động hỗ trợ khi phát hiện thông tin hữu ích hoặc những vấn đề có khả năng ảnh hưởng đến người dùng.

Tuy nhiên, sự chủ động phải đúng thời điểm, đúng ngữ cảnh và không gây phiền nhiễu.

### 2.5. Human-in-the-loop

MiMi hỗ trợ người dùng đưa ra quyết định, không quyết định thay người dùng.

Khi phát hiện xung đột lịch trình, MiMi có thể cảnh báo và đề xuất lựa chọn phù hợp hơn. Người dùng vẫn có quyền tiếp tục với lựa chọn ban đầu.

MiMi không tự ý thay đổi lịch trình, hủy vé, đặt dịch vụ hoặc thực hiện giao dịch tài chính khi chưa được người dùng cho phép.

## 3. Các năng lực chính

### 3.1. Personal Memory – Bộ nhớ cá nhân

MiMi có khả năng ghi nhớ những thông tin dài hạn mà người dùng chủ động cung cấp hoặc cho phép lưu trữ.

Ví dụ:

- Lịch học cố định.
- Lịch làm việc.
- Sinh nhật người thân.
- Sở thích ăn uống.
- Thức uống thường xuyên sử dụng.
- Rạp chiếu phim yêu thích.
- Các địa điểm thường xuyên lui tới.
- Những thói quen cá nhân có liên quan đến trải nghiệm sử dụng dịch vụ.

Ví dụ hội thoại:

**Người dùng:** MiMi ơi, mình có lịch học vào thứ Tư và thứ Bảy hằng tuần, từ 7 giờ sáng đến 3 giờ 30 chiều nha.

**MiMi:** MiMi đã lưu lịch học của bạn vào thứ Tư và thứ Bảy hằng tuần rồi nha.

Thông tin này cần được lưu trữ lâu dài và có thể sử dụng trong những phiên hội thoại tiếp theo.

Người dùng có quyền xem, chỉnh sửa và xóa những thông tin MiMi đang ghi nhớ.

### 3.2. Personal Calendar – Quản lý lịch trình cá nhân

MiMi hỗ trợ người dùng tạo, tra cứu, cập nhật và xóa các sự kiện thông qua giọng nói hoặc thao tác trực tiếp trên giao diện.

Hỗ trợ các loại sự kiện:

- Sự kiện một lần.
- Sự kiện định kỳ.
- Lịch học và lịch làm việc.
- Cuộc họp và lịch hẹn.
- Sinh nhật và ngày kỷ niệm.
- Sự kiện phát sinh từ các dịch vụ trong MiMi.

Ví dụ hội thoại:

**Người dùng:** MiMi ơi, tối thứ Sáu tuần này lúc 7 giờ mình có hẹn ăn tối với bạn nha.

**MiMi:** MiMi đã thêm lịch ăn tối vào lúc 7 giờ tối thứ Sáu rồi. Bạn có muốn MiMi nhắc trước khi đến giờ hẹn không?

Dynamic UI đồng thời hiển thị thông tin sự kiện vừa được tạo để người dùng kiểm tra hoặc chỉnh sửa.

### 3.3. Smart Reminder – Nhắc nhở thông minh

MiMi hỗ trợ thiết lập lời nhắc một lần hoặc định kỳ bằng ngôn ngữ tự nhiên.

Ví dụ:

- Tối nay 8 giờ nhắc mình học tiếng Anh.
- Nhắc mình đóng tiền điện vào ngày 15 hằng tháng.
- Nhắc mình trước giờ phỏng vấn 30 phút.
- Mỗi sáng thứ Hai nhắc mình kiểm tra lịch làm việc.
- Nhắc mình trước giờ khởi hành của chuyến xe.

Lời nhắc phải được lưu trữ và xử lý bởi backend thông qua cơ chế lập lịch phù hợp.

Không phụ thuộc vào khả năng ghi nhớ của LLM hoặc yêu cầu người dùng duy trì phiên Voice Calling.

Việc gửi thông báo khi ứng dụng không hoạt động cần phụ thuộc vào khả năng hỗ trợ của nền tảng và quyền thông báo mà người dùng đã cấp.

### 3.4. Automatic Service Context – Tự động nhận biết dữ liệu dịch vụ

Các dịch vụ trong hệ sinh thái MiMi cần chia sẻ ngữ cảnh nghiệp vụ với Personal Assistant.

| Dịch vụ | Thông tin MiMi có thể nhận biết |
|---|---|
| Vé xem phim | Bộ phim, rạp, giờ chiếu, thời lượng, thông tin vé |
| Vé xe | Điểm đi, điểm đến, giờ khởi hành, giờ đến dự kiến, điểm đón |
| Đặt thức uống | Thức uống, cửa hàng, thời gian nhận hàng dự kiến |
| Đặt đồ ăn | Đơn hàng, cửa hàng, thời gian nhận hàng dự kiến |
| Thanh toán hóa đơn | Loại hóa đơn, kỳ thanh toán, thời hạn nếu có dữ liệu |
| Lịch cá nhân | Sự kiện, thời gian, địa điểm, lịch định kỳ |

Khi một giao dịch hoặc đơn đặt dịch vụ thành công, những sự kiện có liên quan đến lịch trình cần được tự động đồng bộ vào lịch cá nhân.

Ví dụ:

- Đặt vé xem phim thành công → tự động xuất hiện lịch xem phim.
- Đặt vé xe thành công → tự động xuất hiện lịch chuyến đi.
- Vé bị hủy → cập nhật hoặc loại bỏ sự kiện tương ứng.
- Vé được đổi giờ → cập nhật lịch trình theo thông tin mới.

Không tạo dữ liệu trùng lặp và không yêu cầu người dùng xác nhận lại việc ghi nhớ thông tin mà hệ thống đã biết.

Đối với các đơn hàng ngắn hạn như đồ ăn hoặc thức uống, MiMi có thể sử dụng thông tin trong ngữ cảnh hiện tại mà không nhất thiết phải tạo một sự kiện lâu dài trong lịch cá nhân.

### 3.5. Daily Briefing – Tổng quan lịch trình

Người dùng có thể hỏi MiMi về lịch trình trong ngày hoặc những sự kiện sắp diễn ra.

**Người dùng:** MiMi ơi, hôm nay mình có lịch gì không?

**MiMi:** Hôm nay bạn có lớp tiếng Anh lúc 7 giờ tối. Ngoài ra, bạn có một vé xem phim lúc 3 giờ chiều tại Cinestar.

Dynamic UI hiển thị lịch trình theo thứ tự thời gian, bao gồm cả những sự kiện người dùng tự tạo và những sự kiện phát sinh từ các dịch vụ.

Người dùng có thể tương tác trực tiếp với sự kiện để xem thông tin chi tiết, chẳng hạn như mở vé xem phim hoặc xem thông tin chuyến xe.

### 3.6. Conflict Detection – Phát hiện xung đột lịch trình

Khi người dùng sử dụng một dịch vụ có liên quan đến thời gian, MiMi cần kiểm tra lịch trình cá nhân và các sự kiện đã có để phát hiện:

- Trùng thời gian.
- Khoảng cách giữa hai sự kiện quá ngắn.
- Không đủ thời gian chuẩn bị.
- Có khả năng không đủ thời gian di chuyển.
- Xung đột với lịch định kỳ.
- Xung đột với các dịch vụ đã đặt trước đó.

Hệ thống có thể phân loại mức độ phù hợp:

| Trạng thái | Ý nghĩa |
|---|---|
| Available | Không phát hiện xung đột |
| Tight Schedule | Lịch trình tương đối sát nhau |
| Conflict | Có xung đột thời gian |
| Unknown | Không đủ dữ liệu để đánh giá |

Việc xác định xung đột cần dựa trên dữ liệu thực tế và các quy tắc nghiệp vụ rõ ràng.

Nếu chưa có dữ liệu về thời gian di chuyển, MiMi chỉ nên đưa ra cảnh báo dựa trên khoảng thời gian giữa các sự kiện, không khẳng định chắc chắn người dùng có thể hoặc không thể đến đúng giờ.

### 3.7. Context-aware Recommendation – Gợi ý dựa trên ngữ cảnh

MiMi sử dụng lịch trình, sở thích và thông tin dịch vụ để đề xuất những lựa chọn phù hợp hơn với người dùng.

Ví dụ:

- Ưu tiên suất chiếu phim không trùng lịch cá nhân.
- Ưu tiên chuyến xe sau giờ tan học.
- Cảnh báo thời gian nhận đồ ăn sát giờ họp.
- Gợi ý thanh toán hóa đơn khi gần đến hạn.
- Gợi ý thức uống dựa trên sở thích đã biết.

MiMi cần giải thích ngắn gọn lý do đưa ra đề xuất để người dùng hiểu và có thể tự quyết định.

## 4. Các kịch bản nghiệp vụ

### 4.1. Đặt vé xem phim có kiểm tra lịch cá nhân

**Ngữ cảnh:**

- Người dùng có lịch ăn tối với bạn bè lúc 19:00.
- Bộ phim có thời lượng 120 phút.
- Rạp có nhiều suất chiếu trong ngày.

**Người dùng:** MiMi ơi, đặt cho mình vé xem phim suất 5 giờ chiều đi.

MiMi truy xuất thông tin suất chiếu, thời lượng phim và lịch trình cá nhân của người dùng.

Hệ thống phát hiện suất chiếu 17:00 dự kiến kết thúc lúc 19:00, trùng với thời điểm người dùng có lịch ăn tối.

**MiMi:** Suất 5 giờ chiều sẽ kết thúc khoảng 7 giờ tối, mà bạn có lịch ăn tối với bạn bè lúc 7 giờ đó. MiMi thấy suất 3 giờ 30 sẽ thoải mái hơn cho bạn. Bạn muốn đổi sang suất đó không?

**Dynamic UI hiển thị:**

| Suất chiếu | Kết thúc dự kiến | Trạng thái |
|---|---|---|
| 15:30 | 17:30 | Phù hợp lịch trình |
| 16:30 | 18:30 | Hơi gấp |
| 17:00 | 19:00 | Xung đột lịch trình |

Ngay trong giao diện chọn suất chiếu, hiển thị thêm thông tin:

**Lịch trình của bạn**

19:00 – Ăn tối cùng bạn bè.

Dynamic UI có thể sử dụng timeline hoặc contextual card để trực quan hóa khoảng cách giữa thời điểm kết thúc phim và lịch hẹn.

Không điều hướng người dùng sang màn hình Calendar chỉ để xem thông tin xung đột.

Người dùng có thể lựa chọn suất chiếu khác bằng giọng nói hoặc thao tác trực tiếp.

Nếu người dùng vẫn muốn đặt suất 17:00, MiMi tiếp tục quy trình đặt vé bình thường sau khi người dùng xác nhận.

### 4.2. Đặt vé xe dựa trên lịch học hoặc lịch làm việc

**Ngữ cảnh:**

- Người dùng có lịch học thứ Bảy từ 07:00 đến 15:30.
- Người dùng muốn đặt vé xe đi Đà Lạt vào thứ Bảy.

**Người dùng:** MiMi ơi, thứ Bảy này tìm cho mình vé xe đi Đà Lạt nha.

**MiMi:** Thứ Bảy bạn có lịch học đến 3 giờ 30 chiều. MiMi tìm được một số chuyến xe sau giờ học phù hợp với bạn nè.

**Dynamic UI hiển thị:**

| Giờ khởi hành | Trạng thái |
|---|---|
| 14:00 | Trùng lịch học |
| 16:00 | Chỉ cách giờ tan học 30 phút |
| 17:30 | Có thêm thời gian chuẩn bị |
| 19:00 | Không phát hiện xung đột |

Giao diện ưu tiên hiển thị những chuyến xe phù hợp với lịch trình nhưng không loại bỏ các lựa chọn khác.

Nếu người dùng chọn chuyến 16:00, MiMi có thể nhắc:

**MiMi:** Chuyến này chỉ cách giờ tan học của bạn 30 phút. Bạn nhớ cân nhắc thời gian di chuyển đến điểm đón nha.

Sau khi đặt vé thành công, lịch chuyến đi tự động xuất hiện trong lịch trình cá nhân.

### 4.3. Nhận biết xung đột giữa các dịch vụ

MiMi không chỉ kiểm tra những lịch trình do người dùng nhập thủ công mà còn phải kiểm tra những sự kiện phát sinh từ các dịch vụ khác.

**Ngữ cảnh:**

- Người dùng đã đặt vé xe khởi hành lúc 18:00.
- Người dùng tiếp tục đặt vé xem phim suất 15:30.
- Bộ phim có thời lượng 150 phút.

**MiMi:** Bộ phim dự kiến kết thúc lúc 6 giờ chiều, nhưng bạn cũng có chuyến xe khởi hành lúc 6 giờ. MiMi tìm suất chiếu sớm hơn cho bạn nha?

Dynamic UI hiển thị thông tin suất chiếu cùng với thẻ chuyến xe đã đặt.

Kịch bản này thể hiện khả năng Cross-service Context Awareness: các dịch vụ không hoạt động độc lập mà có thể tận dụng dữ liệu của nhau để hỗ trợ người dùng.

### 4.4. Chủ động hỗ trợ trước giờ sử dụng dịch vụ

**Ngữ cảnh:**

- Người dùng đã đặt vé xe đi Đà Lạt.
- Chuyến xe khởi hành lúc 18:00.
- Người dùng mở MiMi vào buổi chiều.

**MiMi:** Chiều nay bạn có chuyến xe đi Đà Lạt lúc 6 giờ đó. Bạn có muốn MiMi mở thông tin vé cho bạn không?

Khi người dùng đồng ý, Dynamic UI hiển thị:

- Thông tin chuyến xe.
- Giờ khởi hành.
- Điểm đón.
- Mã vé.
- Thông tin liên quan đến việc sử dụng vé.

Người dùng không cần nhớ vị trí lưu vé hoặc thực hiện nhiều thao tác để tìm kiếm.

Tương tự, MiMi có thể hỗ trợ mở vé xem phim khi gần đến giờ chiếu.

### 4.5. Thanh toán hóa đơn định kỳ

**Ngữ cảnh:**

Người dùng đã thiết lập lời nhắc thanh toán tiền điện vào ngày 15 hằng tháng.

Khi đến thời điểm nhắc nhở:

**MiMi:** Hôm nay là ngày bạn thường thanh toán tiền điện. Bạn có muốn MiMi kiểm tra hóa đơn tháng này không?

Khi người dùng đồng ý, MiMi chuyển sang Dynamic UI của dịch vụ thanh toán hóa đơn.

Nếu hệ thống được phép truy cập dữ liệu hóa đơn, MiMi có thể hiển thị số tiền, kỳ thanh toán và thời hạn thanh toán.

MiMi hỗ trợ người dùng đến bước kiểm tra và xác nhận giao dịch, sau đó điều hướng sang luồng thanh toán phù hợp.

Không tự động thực hiện giao dịch tài chính.

Trong trường hợp chưa có dữ liệu hóa đơn thực tế, chỉ sử dụng dữ liệu mô phỏng được khai báo rõ ràng.

### 4.6. Đặt thức uống dựa trên sở thích và lịch trình

**Ngữ cảnh:**

- Người dùng thường xuyên đặt một loại thức uống tại Highlands.
- Người dùng có cuộc họp lúc 14:00.
- Thời gian nhận hàng dự kiến là 13:45.

**Người dùng:** MiMi ơi, đặt cho mình một ly Highlands như mọi khi nha.

**MiMi:** MiMi tìm được món bạn thường đặt rồi nè. Tuy nhiên, bạn có cuộc họp lúc 2 giờ chiều, mà đơn hàng dự kiến sẽ sẵn sàng lúc 1 giờ 45. Bạn vẫn muốn đặt chứ?

Dynamic UI hiển thị món thường đặt, thông tin đơn hàng, thời gian nhận hàng dự kiến và lịch họp liên quan.

Kịch bản này kết hợp Personal Memory, Personal Calendar và Service Context trong cùng một trải nghiệm.

### 4.7. Ghi nhớ sinh nhật và các sự kiện quan trọng

**Người dùng:** MiMi ơi, sinh nhật mẹ mình là ngày 20 tháng 12 nha.

MiMi lưu thông tin và có thể hỏi người dùng về nhu cầu nhắc nhở hằng năm.

Khi ngày sinh nhật đến gần:

**MiMi:** Còn 3 ngày nữa là đến sinh nhật mẹ bạn rồi đó.

Nếu người dùng có nhu cầu, MiMi có thể hỗ trợ tìm kiếm những dịch vụ phù hợp trong hệ sinh thái.

Mục tiêu chính vẫn là giúp người dùng ghi nhớ những điều quan trọng, không biến lời nhắc cá nhân thành quảng cáo dịch vụ.

## 5. Yêu cầu UI/UX

### 5.1. Dynamic UI Integration

Personal Assistant phải được tích hợp vào Dynamic UI hiện tại của MiMi.

Không xây dựng một giao diện quản lý lịch trình tách biệt hoàn toàn với trải nghiệm sử dụng dịch vụ.

Khi MiMi đề cập đến một sự kiện, lịch hẹn hoặc xung đột thời gian, giao diện cần hiển thị thông tin tương ứng ngay trong ngữ cảnh hiện tại.

Ví dụ, tại màn hình chọn suất chiếu phim:

- Hiển thị trạng thái phù hợp của từng suất chiếu.
- Highlight suất chiếu được MiMi đề xuất.
- Hiển thị contextual card về lịch hẹn liên quan.
- Hiển thị thời gian kết thúc phim dự kiến.
- Trực quan hóa khoảng thời gian giữa hai sự kiện nếu cần.
- Cho phép người dùng tiếp tục lựa chọn bằng Voice hoặc Touch.

Không sử dụng popup hoặc modal gây gián đoạn nếu thông tin có thể được hiển thị trực tiếp trong giao diện nghiệp vụ.

### 5.2. Voice & Touch Synchronization

Giọng nói và thao tác trực tiếp phải được đồng bộ hai chiều.

Ví dụ:

- MiMi đề xuất suất chiếu 15:30 → giao diện highlight suất chiếu tương ứng.
- Người dùng chạm vào suất 17:00 → MiMi nhận biết lựa chọn và cảnh báo xung đột nếu có.
- Người dùng nói đổi sang suất 16:30 → giao diện cập nhật lựa chọn.
- Người dùng chỉnh sửa lịch cá nhân bằng Touch → MiMi sử dụng thông tin mới trong những tương tác tiếp theo.

Voice Calling không được hoạt động như một chatbot độc lập với giao diện.

### 5.3. Personal Assistant Management

Mặc dù Voice là phương thức tương tác chính, người dùng vẫn cần có khu vực quản lý thủ công để:

- Xem lịch trình.
- Quản lý lời nhắc.
- Xem thông tin MiMi đang ghi nhớ.
- Chỉnh sửa hoặc xóa thông tin.
- Truy cập những vé và dịch vụ đã đặt.
- Quản lý quyền sử dụng dữ liệu và thông báo.

Giao diện quản lý cần đơn giản, trực quan và phù hợp với Design System hiện tại của MiMi.

Không biến MiMi thành một ứng dụng quản lý công việc phức tạp như Notion hoặc Google Calendar.

### 5.4. Design Quality

Không triển khai UI theo hướng generic dashboard hoặc generic AI-generated interface.

Giao diện cần thể hiện rõ tính chất của một sản phẩm consumer fintech hiện đại:

- Visual hierarchy rõ ràng.
- Thông tin quan trọng được ưu tiên.
- Màu sắc và typography nhất quán với thương hiệu MiMi.
- Contextual information được tích hợp tự nhiên vào giao diện.
- Không lạm dụng card, border, badge hoặc các thành phần trang trí không cần thiết.
- Không hiển thị quá nhiều thông tin cùng lúc.
- Responsive và phù hợp với trải nghiệm mobile-first.

Dynamic UI cần tạo cảm giác giao diện đang thích ứng với nhu cầu của người dùng, thay vì chỉ hiển thị một tập hợp component được tạo sẵn.

## 6. Accessibility – Hỗ trợ người khiếm thị

Personal Assistant cần tương thích với chế độ hỗ trợ người khiếm thị của MiMi.

Người dùng có thể thực hiện các thao tác bằng giọng nói:

- Tạo và tra cứu lịch trình.
- Thiết lập lời nhắc.
- Kiểm tra các sự kiện sắp tới.
- Đặt vé dựa trên lịch trình.
- Nhận cảnh báo xung đột.
- Tra cứu thông tin vé đã đặt.
- Yêu cầu MiMi đọc lại thông tin quan trọng.

Ví dụ:

**Người dùng:** MiMi ơi, chiều nay mình có rảnh để đi xem phim không?

**MiMi:** Chiều nay bạn không có lịch hẹn nào trước 6 giờ tối. MiMi có thể tìm những suất chiếu kết thúc trước thời gian đó cho bạn.

Các thông tin quan trọng không được truyền tải chỉ bằng màu sắc hoặc hình ảnh.

Giao diện cần hỗ trợ screen reader, nhãn truy cập phù hợp và các phương thức tương tác thay thế khi Voice Calling gặp sự cố.

## 7. Định hướng kiến trúc hệ thống

Personal Assistant được định hướng như một **Cross-service Intelligence Layer**, cung cấp năng lực hiểu ngữ cảnh dùng chung cho các dịch vụ trong MiMi.

### 7.1. Các thành phần logic

| Thành phần | Trách nhiệm |
|---|---|
| MiMi Agent | Hiểu ý định và điều phối nghiệp vụ |
| Conversation Context | Quản lý ngữ cảnh hội thoại hiện tại |
| Personal Memory | Quản lý thông tin cá nhân dài hạn |
| Calendar | Quản lý sự kiện và lịch trình |
| Reminder | Quản lý tác vụ nhắc nhở |
| Service Context | Truy xuất thông tin dịch vụ và giao dịch |
| Context Aggregation | Tổng hợp ngữ cảnh liên quan |
| Conflict Detection | Kiểm tra xung đột lịch trình |
| Recommendation | Đề xuất lựa chọn phù hợp |
| Dynamic UI Renderer | Hiển thị thông tin theo ngữ cảnh |
| Notification | Gửi thông báo khi được hỗ trợ và cấp quyền |

Đây là các thành phần logic, không đồng nghĩa với việc phải triển khai mỗi thành phần thành một microservice riêng biệt.

Ưu tiên tận dụng kiến trúc và các module hiện có, tránh overengineering.

### 7.2. Phân biệt các loại dữ liệu

**Conversation Context**

Thông tin tạm thời phục vụ phiên hội thoại hiện tại.

**Persistent Memory**

Thông tin dài hạn về người dùng, sở thích và thói quen được phép lưu trữ.

**Calendar Events**

Các sự kiện có thời gian xác định, bao gồm sự kiện cá nhân và sự kiện phát sinh từ dịch vụ.

**Reminders**

Các tác vụ được lên lịch thực thi tại một thời điểm hoặc theo chu kỳ.

**Service Data**

Dữ liệu nghiệp vụ như vé xem phim, vé xe, đơn hàng và hóa đơn.

Không lưu tất cả thông tin dưới dạng một đoạn văn bản memory duy nhất.

Những dữ liệu có cấu trúc và liên quan đến nghiệp vụ cần được quản lý bằng mô hình dữ liệu phù hợp.

### 7.3. Trách nhiệm của LLM

LLM chịu trách nhiệm:

- Hiểu ý định của người dùng.
- Trích xuất thông tin từ ngôn ngữ tự nhiên.
- Xác định công cụ nghiệp vụ cần sử dụng.
- Tổng hợp ngữ cảnh được cung cấp.
- Giải thích kết quả và đưa ra đề xuất.
- Điều phối nội dung hội thoại và Dynamic UI.

LLM không phải nguồn dữ liệu chính thức của lịch trình, vé, giao dịch hoặc lời nhắc.

Không phụ thuộc vào khả năng suy luận của LLM để thực hiện những phép tính thời gian hoặc xác định trạng thái nghiệp vụ có thể xử lý bằng logic xác định.

### 7.4. Trách nhiệm của Backend

Backend chịu trách nhiệm:

- Lưu trữ dữ liệu.
- Quản lý lịch trình và lời nhắc.
- Truy xuất thông tin dịch vụ.
- Đồng bộ sự kiện từ giao dịch.
- Xử lý thời gian và múi giờ.
- Tính toán xung đột lịch trình.
- Kiểm tra tính hợp lệ của dữ liệu.
- Quản lý trạng thái nghiệp vụ.
- Lập lịch và thực thi lời nhắc.
- Đảm bảo phân quyền và quyền riêng tư.

Database và các nguồn dữ liệu nghiệp vụ có thẩm quyền đóng vai trò Single Source of Truth.

### 7.5. Luồng xử lý tham khảo

Khi người dùng yêu cầu đặt vé xem phim:

1. MiMi tiếp nhận yêu cầu thông qua Voice Calling.
2. Agent xác định ý định đặt vé xem phim.
3. Truy xuất thông tin bộ phim và các suất chiếu.
4. Truy xuất lịch trình liên quan của người dùng.
5. Backend tính toán thời gian kết thúc dự kiến của từng suất chiếu.
6. Conflict Detection đánh giá mức độ phù hợp.
7. Agent sử dụng kết quả để đưa ra đề xuất bằng giọng nói.
8. Dynamic UI hiển thị suất chiếu, lịch trình và trạng thái tương ứng.
9. Người dùng lựa chọn và xác nhận.
10. Hệ thống tiếp tục quy trình đặt vé.
11. Sau khi giao dịch thành công, lịch trình được tự động đồng bộ.

Không yêu cầu người dùng nhập lại thông tin đã có.

### 7.6. Data Consistency

Các sự kiện phát sinh từ dịch vụ cần có liên kết với dữ liệu nghiệp vụ gốc.

Ví dụ, một sự kiện xem phim cần có tham chiếu đến booking tương ứng.

Khi booking thay đổi hoặc bị hủy, lịch trình phải phản ánh trạng thái mới.

Cần đảm bảo:

- Idempotency – xử lý lặp lại không tạo sự kiện trùng.
- Data Integrity – đảm bảo tính toàn vẹn dữ liệu.
- Data Consistency – đảm bảo dữ liệu nhất quán.
- Không tạo sự kiện từ giao dịch thất bại.
- Không tạo lịch trình chính thức từ đơn hàng chưa được xác nhận.
- Không hiển thị vé đã hủy như một sự kiện sắp diễn ra.

### 7.7. Model Independence

Personal Assistant không được phụ thuộc vào một LLM cụ thể.

Các quy tắc nghiệp vụ, dữ liệu lịch trình, cơ chế phát hiện xung đột và trạng thái Dynamic UI cần được quản lý ở tầng hệ thống.

LLM đóng vai trò điều phối và giao tiếp.

Kiến trúc cần phù hợp với định hướng benchmark DeepSeek Pro và DeepSeek Flash của dự án, đồng thời tạo điều kiện thay thế hoặc tích hợp model khác trong tương lai mà không phải xây dựng lại toàn bộ nghiệp vụ.

## 8. Privacy & Responsible AI

Personal Assistant liên quan trực tiếp đến dữ liệu cá nhân của người dùng.

Cần đảm bảo:

- Người dùng biết MiMi đang ghi nhớ những thông tin nào.
- Người dùng có quyền quản lý và xóa dữ liệu cá nhân.
- Không tự ý truy cập dữ liệu ngoài phạm vi được cấp quyền.
- Không chia sẻ thông tin cá nhân giữa các tài khoản.
- Chỉ truy xuất ngữ cảnh cần thiết cho nghiệp vụ hiện tại.
- Không gửi toàn bộ dữ liệu cá nhân vào LLM nếu không cần thiết.
- Không sử dụng thông tin cá nhân để gây áp lực mua hàng.
- Không tự động thực hiện giao dịch tài chính.
- Phân biệt rõ dữ liệu thực tế, dữ liệu mô phỏng và dữ liệu ước tính.

MiMi không mặc định có quyền truy cập dữ liệu nội bộ của MoMo hoặc các nhà cung cấp dịch vụ bên ngoài.

Trong phạm vi MoMo Tech Contest 2026, các tích hợp chưa có API hoặc Sandbox chính thức cần sử dụng dữ liệu mô phỏng hợp pháp và khai báo rõ phạm vi sử dụng.

## 9. Giá trị đối với người dùng

Personal Assistant giúp người dùng:

- Giảm gánh nặng ghi nhớ thông tin.
- Giảm thao tác thủ công.
- Hạn chế bỏ lỡ những sự kiện quan trọng.
- Hạn chế đặt dịch vụ trùng lịch.
- Đưa ra quyết định phù hợp hơn với hoàn cảnh cá nhân.
- Tiếp cận các dịch vụ số một cách tự nhiên hơn.
- Sử dụng công nghệ thông qua hội thoại thay vì phải học cách thao tác trên nhiều giao diện.

Giá trị của MiMi không chỉ nằm ở tốc độ thực hiện giao dịch mà còn nằm ở khả năng hỗ trợ người dùng lựa chọn đúng dịch vụ, đúng thời điểm và đúng nhu cầu.

## 10. Giá trị chiến lược đối với hệ sinh thái MoMo

### 10.1. Từ Transaction-oriented sang Everyday Companion

Thông thường, người dùng mở ứng dụng tài chính hoặc thanh toán khi có nhu cầu thực hiện một giao dịch cụ thể.

Personal Assistant tạo thêm giá trị sử dụng ngay cả khi người dùng chưa có nhu cầu giao dịch.

Người dùng có thể mở MiMi để hỏi lịch trình, ghi nhớ thông tin, thiết lập lời nhắc hoặc chuẩn bị cho các hoạt động trong ngày.

### 10.2. Tăng User Engagement và User Retention

Việc đồng hành cùng người dùng trong các hoạt động thường ngày có thể tạo thêm lý do để người dùng quay lại ứng dụng.

Đây là giá trị kỳ vọng về mặt Product Strategy, cần được kiểm chứng thông qua dữ liệu sử dụng thực tế trong tương lai.

### 10.3. Cross-service Ecosystem

Các dịch vụ không còn là những module hoàn toàn độc lập.

Một vé xe đã đặt có thể ảnh hưởng đến việc lựa chọn suất chiếu phim.

Một lịch họp có thể ảnh hưởng đến việc đặt thức uống.

Một lời nhắc định kỳ có thể kết nối người dùng với dịch vụ thanh toán hóa đơn.

Giá trị của hệ sinh thái không chỉ đến từ số lượng dịch vụ mà còn đến từ khả năng kết nối các dịch vụ dựa trên ngữ cảnh người dùng.

### 10.4. Context-aware Service Discovery

Thay vì yêu cầu người dùng tự tìm kiếm dịch vụ trong một danh sách lớn, MiMi có thể hỗ trợ khám phá những dịch vụ phù hợp với nhu cầu tại thời điểm hiện tại.

Không đặt mục tiêu thúc đẩy giao dịch bằng mọi giá.

Mọi đề xuất phải ưu tiên lợi ích và quyền quyết định của người dùng.

### 10.5. Inclusive Technology

Khả năng tương tác bằng giọng nói kết hợp với hiểu ngữ cảnh cá nhân giúp giảm rào cản tiếp cận công nghệ, đặc biệt đối với những người gặp khó khăn khi sử dụng giao diện truyền thống.

Personal Assistant góp phần hiện thực hóa định hướng xây dựng một trợ lý AI có ích trong cuộc sống hằng ngày, không chỉ phục vụ mục tiêu thương mại.

## 11. Phạm vi triển khai đề xuất cho MoMo Tech Contest

### P0 – Core Experience

Ưu tiên chứng minh giá trị khác biệt cốt lõi:

- Tạo và tra cứu lịch cá nhân bằng giọng nói.
- Lưu trữ lịch trình xuyên phiên hội thoại.
- Hỗ trợ sự kiện định kỳ.
- Tự động nhận biết vé xem phim và vé xe đã đặt.
- Đồng bộ sự kiện từ dịch vụ vào lịch cá nhân.
- Phát hiện xung đột lịch trình.
- Gợi ý suất chiếu và chuyến xe phù hợp.
- Hiển thị contextual information trên Dynamic UI.
- Đồng bộ Voice và Touch.
- Cho phép người dùng tiếp tục lựa chọn dù có cảnh báo xung đột.

### P1 – Extended Experience

Mở rộng khi đủ thời gian và điều kiện kỹ thuật:

- Personal Memory Management.
- Smart Reminder.
- Daily Briefing.
- Chủ động hỗ trợ mở vé sắp sử dụng.
- Gợi ý thức uống dựa trên sở thích.
- Kiểm tra lịch trình khi đặt thức uống.
- Nhắc nhở thanh toán hóa đơn.

### P2 – Future Development

Định hướng phát triển trong tương lai:

- Tích hợp dữ liệu thực tế từ hệ sinh thái MoMo.
- Tích hợp lịch từ bên thứ ba khi được người dùng cấp quyền.
- Ước tính thời gian di chuyển dựa trên dữ liệu bản đồ.
- Chủ động hỗ trợ theo ngữ cảnh nâng cao.
- Cá nhân hóa xuyên suốt toàn bộ hệ sinh thái dịch vụ.
- Đánh giá tác động thực tế đến User Engagement và User Retention.

Các mức độ ưu tiên trên là đề xuất triển khai, không phải xác nhận rằng các tính năng đã hoàn thành.

## 12. Acceptance Criteria

Tính năng Personal Assistant được xem là thể hiện đúng giá trị cốt lõi khi đáp ứng được các kịch bản sau:

1. Người dùng có thể cung cấp lịch học hoặc lịch làm việc thông qua hội thoại tự nhiên.
2. MiMi có thể truy xuất lịch trình đó trong một phiên hội thoại khác.
3. Khi người dùng đặt vé phim hoặc vé xe, MiMi tự động kiểm tra lịch trình liên quan.
4. Khi phát hiện xung đột, MiMi giải thích được nguyên nhân.
5. Dynamic UI hiển thị thông tin xung đột ngay trong giao diện nghiệp vụ.
6. MiMi có thể đề xuất lựa chọn khác phù hợp hơn nếu có dữ liệu.
7. Người dùng vẫn có quyền lựa chọn phương án ban đầu.
8. Sau khi đặt vé thành công, lịch trình được tự động cập nhật mà không cần yêu cầu lưu.
9. Khi vé bị hủy hoặc thay đổi, lịch trình tương ứng được đồng bộ.
10. Voice Calling và thao tác Touch sử dụng cùng một trạng thái nghiệp vụ.
11. MiMi không tự tạo thông tin lịch trình hoặc giao dịch không tồn tại.
12. Dữ liệu cá nhân được quản lý đúng phạm vi quyền của người dùng.

## 13. Lưu ý dành cho Coding Agent

Trước khi triển khai, cần đọc và phân tích kiến trúc hiện tại của MiMi, bao gồm backend, frontend, database, Agent Tool Calling, Voice Calling và Dynamic UI.

Không xây dựng Personal Assistant như một chatbot mới hoặc một hệ thống độc lập bên cạnh MiMi.

Không tự ý thay đổi kiến trúc hiện tại nếu có thể mở rộng từ những thành phần đã tồn tại.

Không triển khai toàn bộ định hướng tương lai chỉ vì chúng được đề cập trong tài liệu context.

Ưu tiên hoàn thiện các luồng nghiệp vụ end-to-end có thể trải nghiệm thực tế, thay vì xây dựng nhiều tính năng riêng lẻ nhưng chưa được kết nối.

Các tính năng chưa hoàn thành, chưa kiểm thử hoặc chưa đủ điều kiện tích hợp phải được ghi nhận đúng trạng thái.

## 14. Thông điệp cốt lõi

MiMi không chỉ hiểu người dùng đang muốn làm gì, mà còn hiểu điều đó có phù hợp với cuộc sống của họ hay không.

MiMi không chỉ giúp người dùng sử dụng các dịch vụ trong hệ sinh thái MoMo, mà còn kết nối những dịch vụ đó với lịch trình, sở thích và nhu cầu thực tế của từng người.

Thay vì chờ người dùng có nhu cầu giao dịch rồi mới xuất hiện, MiMi hướng đến việc tạo ra giá trị ngay cả khi người dùng chưa có nhu cầu giao dịch.

**From understanding requests to understanding people.**

**MiMi – Your Everyday AI Companion.**