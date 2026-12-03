# Từ một hệ sinh thái dịch vụ đến một người bạn đồng hành

**MiMi · Product Strategy**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

> Thay vì yêu cầu người dùng thích nghi với công nghệ, MiMi hướng tới việc giúp công nghệ thích nghi với người dùng.

## 1. Nhiều dịch vụ hơn, nhưng trải nghiệm đã dễ dàng hơn chưa?

Hãy hình dung một buổi tối cuối tuần. Bạn muốn đi xem phim, nhưng chưa biết rạp nào có suất phù hợp, giá vé ra sao và còn ghế đẹp hay không.

Một ứng dụng có thể cung cấp đầy đủ những thông tin này. Tuy nhiên, để đưa ra quyết định, bạn vẫn cần mở dịch vụ, chọn rạp, tìm phim, đọc lịch chiếu, xem giá và đối chiếu sơ đồ ghế. Khi thay đổi điều kiện, bạn có thể phải quay lại các bước trước.

Vấn đề không nhất thiết nằm ở việc ứng dụng thiếu tính năng. Vấn đề nằm ở khoảng cách giữa **nhu cầu người dùng đang có** và **cách ứng dụng tổ chức các tính năng để đáp ứng nhu cầu đó**.

Ứng dụng có đầy đủ dữ liệu, nhưng người dùng phải tự tìm kiếm, xử lý và kết nối những dữ liệu đó.

Đây là giả thuyết vấn đề mà MiMi lựa chọn giải quyết; nhóm chưa thực hiện nghiên cứu đại diện để định lượng mức độ phổ biến hoặc chi phí thao tác của vấn đề này.

![So sánh hai cách tiếp cận dịch vụ](assets/interaction-journey.svg)

*Hình 1. So sánh ở cấp độ nguyên lý tương tác. Hai hành trình không phải kết quả đo số bước hoặc thời gian trên ứng dụng MoMo.*

## 2. MiMi đề xuất thay đổi điều gì?

MiMi — Your Everyday AI Companion — là định hướng trợ lý AI đồng hành với người dùng trong các nhu cầu hằng ngày. Thay vì bắt đầu từ danh mục dịch vụ, MiMi bắt đầu từ điều người dùng muốn thực hiện.

Một người dùng có thể nói điều kiện của mình, xem thông tin phù hợp xuất hiện ngay trong tác vụ, rồi tiếp tục bằng giọng nói hoặc thao tác chạm.

Điều quan trọng là MiMi không yêu cầu người dùng từ bỏ giao diện truyền thống để chuyển hoàn toàn sang hội thoại. Giọng nói và giao diện đảm nhận hai vai trò bổ trợ nhau.

| Phương thức | Vai trò trong trải nghiệm |
| --- | --- |
| **Voice-first** | Diễn đạt nhu cầu, câu hỏi và điều kiện bằng ngôn ngữ tự nhiên. |
| **Context-aware Dynamic UI** | Đưa thông tin liên quan đến câu hỏi vào giao diện hiện tại, như giá, giờ chiếu hoặc phương án ghế. |
| **Voice + Touch** | Cho phép người dùng tiếp tục lựa chọn, sửa hoặc xác nhận bằng cách tương tác phù hợp. |

Ví dụ, nếu bạn đang chọn suất tối thứ Bảy và hỏi giá ngày thứ Hai, MiMi có thể chuyển góc nhìn để bạn tham khảo ngày khác mà vẫn giữ bản nháp đặt vé. Khi bạn thực sự chọn suất mới, ứng dụng mới cập nhật lựa chọn.

Đó là một khác biệt nhỏ trên giao diện nhưng có ý nghĩa lớn đối với quyền quyết định: **tham khảo không phải là cam kết**.

Đọc [chuyên đề Context-aware Dynamic UI](../02-product-innovation/dynamic-ui/README.md) để xem tình huống, cơ chế kỹ thuật và ca kiểm thử cụ thể.

## 3. Vì sao không chỉ xây dựng một chatbot đặt dịch vụ?

Hội thoại là một cách tiếp nhận nhu cầu rất tự nhiên, nhưng không phải mọi thông tin đều phù hợp để truyền tải bằng lời.

Nếu có nhiều suất chiếu, việc nghe lần lượt từng giờ và từng mức giá có thể khiến người dùng khó đối chiếu. Nếu cần chọn vị trí ghế, giao diện trực quan lại hữu ích. Ngược lại, việc tự đi qua từng màn hình để lọc theo điều kiện bằng tay cũng có thể gây bất tiện.

MiMi kết hợp hai phương thức thay vì xem chúng là lựa chọn loại trừ lẫn nhau.

| Tình huống | Hội thoại hỗ trợ | Giao diện hỗ trợ |
| --- | --- | --- |
| Tìm suất chiếu | Nêu điều kiện về giờ, giá | Làm nổi bật suất phù hợp |
| Chọn chỗ ngồi | Yêu cầu phương án ghế liền nhau | Xem sơ đồ và chọn phương án |
| Đặt đồ uống | Nêu món, kích cỡ, tùy chọn | Kiểm tra và sửa giỏ hàng |
| Tìm chuyến xe | Nêu tuyến, ngày, điều kiện | So sánh chuyến, chọn chỗ và xem báo giá |

Những ví dụ trên mô tả cách tiếp cận và các phạm vi sandbox hiện có, không phải cam kết nhận diện chính xác mọi cách diễn đạt.

MiMi không trao toàn bộ quyền xử lý nghiệp vụ cho LLM. Model hỗ trợ hiểu yêu cầu và đề xuất hành động; dữ liệu giá, inventory, lựa chọn và trạng thái đơn được kiểm soát ở tầng ứng dụng và dịch vụ. Việc gửi đơn, xác nhận và thanh toán không phải quyền tự quyết của model.

Điều này cũng giúp giữ một định hướng lâu dài: cải thiện hoặc thay thế thành phần AI mà không nhất thiết phải xây dựng lại toàn bộ nghiệp vụ. Khả năng duy trì chất lượng khi đổi model là câu hỏi nghiên cứu, chưa phải kết luận đã được chứng minh cho mọi model.

## 4. Từ ý tưởng đến phạm vi có thể kiểm chứng

Nhóm lựa chọn ba miền nghiệp vụ khác nhau để hiện thực hóa trải nghiệm. Mỗi miền đặt ra một loại quyết định riêng: thời gian và ghế trong cinema, cấu hình món và giỏ hàng trong đồ uống, tuyến/chuyến và giữ chỗ trong vé xe.

| Miền nghiệp vụ | Khả năng ở bản hiện tại | Ranh giới |
| --- | --- | --- |
| Cinema (Cinestar, CGV, Lotte) | Đọc catalog, suất, ghế và dữ liệu liên quan; giao diện so sánh; giữ chỗ Cinestar local khi bật opt-in. | Chưa phát hành vé thật; không suy rộng giữ chỗ sang CGV/Lotte. |
| Highlands | Catalog, tùy chọn món, giỏ server, xác nhận đơn và checkout sandbox. | Không kết nối hệ thống thương mại chính thức. |
| FUTA | Tìm chuyến, chọn ghế, hold, quote, guest booking, checkout và kiểm tra trạng thái sandbox. | Chưa có tích hợp production, xác thực tài khoản khách hàng đối tác hoặc đầy đủ nghiệp vụ sau bán. |

Sandbox được đội xây dựng để có thể thực hiện luồng nghiệp vụ với API, trạng thái, dữ liệu và quy tắc riêng, trong điều kiện chưa có quyền truy cập API đối tác chính thức. Các hệ thống sandbox là môi trường kiểm chứng giải pháp, không đại diện cho quan hệ hợp tác với thương hiệu.

Việc mở checkout không đồng nghĩa đã thanh toán. MiMi đọc trạng thái từ dịch vụ sandbox; không có giao dịch tiền thật trong phạm vi này.

**Nguồn kiểm chứng:** [Cinema context-aware](../../mimi-ai/docs/cinema-context-aware.md), [Highlands/FUTA integration](../../mimi-ai/docs/highlands-futa-integration.md), [hardening ngày 03/12](../../mimi-ai/docs/highlands-futa-hardening-2026-12-03.md).

## 5. Từ hiểu yêu cầu đến hiểu hoàn cảnh

Một trợ lý đặt vé có thể giúp bạn tìm một suất chiếu. Một người bạn đồng hành cần tiến xa hơn: giúp bạn nhận ra suất chiếu đó có phù hợp với cuộc sống của mình hay không.

Hãy hình dung bạn đã có lịch ăn tối lúc 19:00 và đang cân nhắc một bộ phim dài hai giờ.

Nếu chọn suất 17:00, phim dự kiến kết thúc đúng lúc lịch hẹn bắt đầu. Trong tầm nhìn Personal Assistant, MiMi có thể đưa lịch hẹn vào ngay giao diện chọn suất, cảnh báo khoảng thời gian quá sát và đề xuất lựa chọn sớm hơn. Nếu chưa biết thời gian di chuyển, MiMi không khẳng định bạn chắc chắn sẽ đến trễ.

Bạn vẫn có thể giữ lựa chọn ban đầu.

| Suất chiếu minh họa | Kết thúc dự kiến | Thông tin để cân nhắc |
| --- | --- | --- |
| 15:30 | 17:30 | Còn 90 phút trước lịch hẹn |
| 16:30 | 18:30 | Còn 30 phút, cần cân nhắc di chuyển |
| 17:00 | 19:00 | Không còn khoảng đệm trước lịch hẹn |

*Đây là kịch bản tầm nhìn với thời gian giả định, không phải kết quả chạy hệ thống hiện tại.*

![Phân biệt năng lực hiện tại và tầm nhìn đồng hành](assets/companion-vision.svg)

*Hình 2. Context-aware hiện tại chủ yếu ở cấp độ hội thoại và tác vụ; ngữ cảnh cá nhân dài hạn là hướng mở rộng.*

Một nguyên tắc quan trọng của tầm nhìn này là **không yêu cầu người dùng cung cấp lại dữ liệu hệ thống đã có quyền sử dụng**. Ví dụ, vé xe hoặc vé phim đã đặt thành công có thể tự trở thành sự kiện liên quan trong lịch cá nhân, với điều kiện phù hợp về quyền riêng tư và trạng thái giao dịch. Khi đơn thay đổi hoặc bị hủy, sự kiện liên quan cần được đồng bộ.

Tại thời điểm bàn giao, MiMi có reminder và dữ liệu tài khoản/đơn phạm vi local, nhưng chưa có hệ thống lịch cá nhân định kỳ đầy đủ, đồng bộ giao dịch sang lịch, bộ nhớ dài hạn xuyên dịch vụ, scheduler/push hoặc phát hiện xung đột lịch trình hoàn chỉnh.

Nguồn định hướng: [Personal Assistant Vision](../../mimi-ai/docs/personal-assistant-vision.md) và [quyết định ưu tiên sản phẩm ngày 01/12](../../mimi-ai/docs/product-direction.md).

## 6. Giá trị chiến lược đối với hệ sinh thái MoMo

Một hệ sinh thái càng có nhiều dịch vụ thì khả năng kết nối chúng theo nhu cầu người dùng càng trở nên đáng quan tâm.

MiMi đề xuất một lớp tương tác có thể hỗ trợ việc khám phá và sử dụng các dịch vụ dựa trên nhu cầu, thay vì buộc người dùng luôn biết trước tính năng mình cần tìm ở đâu.

| Hướng giá trị | Giả thuyết sản phẩm | Cần kiểm chứng |
| --- | --- | --- |
| Tiếp cận dịch vụ | Người dùng dễ tìm được dịch vụ phù hợp hơn. | Tỷ lệ tìm đúng dịch vụ; tỷ lệ hoàn tất tác vụ. |
| Hỗ trợ quyết định | Người dùng dễ hiểu và so sánh các lựa chọn hơn. | Thời gian ra quyết định; số lần sửa lựa chọn; mức độ tự tin. |
| Kết nối liên dịch vụ | Ngữ cảnh được cấp quyền có thể giúp lựa chọn phù hợp hơn. | Khả năng đồng bộ dữ liệu và chất lượng đề xuất trên nhiều dịch vụ. |
| Everyday Companion | Tạo thêm lý do sử dụng ứng dụng ngoài thời điểm giao dịch. | Mức độ quay lại và giá trị cảm nhận trong nghiên cứu dài hạn. |
| Inclusive Technology | Giảm rào cản với người gặp khó khăn khi sử dụng giao diện truyền thống. | Kiểm thử với người dùng mục tiêu và công nghệ hỗ trợ thực tế. |

Đây là các hướng giá trị và chỉ số đề xuất, không phải kết quả kinh doanh đã đo được. MiMi chưa được tích hợp với MoMo/MoNi production. Việc tích hợp trong tương lai phụ thuộc vào hợp đồng API, xác thực, quyền sử dụng dữ liệu, quy trình giao dịch và yêu cầu vận hành.

## 7. Giá trị không chỉ nằm ở giao dịch

Với một người dùng có thể thao tác thành thạo trên màn hình, hội thoại có thể là một lựa chọn tiện lợi hơn trong một số tình huống.

Với người gặp khó khăn khi sử dụng giao diện trực quan, khả năng nghe, kiểm tra và sửa thông tin bằng các phương thức thay thế có thể mang ý nghĩa khác: tiếp cận một dịch vụ với ít rào cản hơn.

MiMi đã xây dựng một chế độ trợ năng sử dụng chung luồng nghiệp vụ, có hỗ trợ đọc thông tin và các thành phần giao diện có ngữ nghĩa. Tuy vậy, nhóm chưa kiểm chứng đầy đủ với người khiếm thị, VoiceOver/TalkBack hoặc đánh giá WCAG độc lập. Không thể khẳng định mọi bước giao dịch đã có thể thực hiện hoàn toàn không nhìn màn hình.

Điều nhóm hướng tới là mở rộng lựa chọn tương tác, chứ không ép mọi người sử dụng cùng một cách.

---

**MiMi không chỉ đề xuất một tính năng mới, mà đề xuất một phương thức tương tác mới với hệ sinh thái dịch vụ MoMo.**

### Đọc tiếp

- [Context-aware Dynamic UI — từ tham khảo đến quyết định](../02-product-innovation/dynamic-ui/README.md)
- [Kiến trúc hệ thống](../03-engineering-excellence/README.md) — tài liệu kỹ thuật hiện có.
- [Accessibility](../02-product-innovation/accessibility/README.md) — phạm vi triển khai và kiểm chứng hiện có.
- [Nghiên cứu và Benchmark](../04-research-benchmark/README.md) — tài liệu tổng hợp hiện có.

*Phạm vi kỹ thuật đối chiếu tại [commit 4302399](https://github.com/lhducc/mimi-ai/commit/43023997d5564946410685360b7c5133044dc778). Các hình là minh họa biên tập; không phải ảnh sản phẩm hoặc dữ liệu đo. Các tài liệu nguồn cũ có thể ghi phạm vi trước PR #12; xem mốc thời gian trước khi diễn giải.*
