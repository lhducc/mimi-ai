# Một trải nghiệm, nhiều cách tương tác

**MiMi · Product Innovation**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

> AI không chỉ thao tác trên giao diện, mà còn thay đổi cách giao diện truyền tải thông tin đến người dùng.

## 1. Khi giọng nói và màn hình không còn là hai trải nghiệm riêng biệt

Bạn đang xem sơ đồ ghế trong rạp chiếu phim. Bạn muốn tìm hai ghế liền nhau nhưng chưa biết hàng nào phù hợp.

Bạn có thể tự kiểm tra từng hàng. Bạn cũng có thể hỏi một trợ lý giọng nói và nghe danh sách các ghế được đề xuất. Nhưng nếu có nhiều phương án, bạn vẫn cần liên kết những gì vừa nghe với sơ đồ đang nhìn.

MiMi hướng tới một cách tương tác khác: bạn nói nhu cầu, ứng dụng đưa các phương án lên giao diện, sau đó bạn chạm vào phương án phù hợp hoặc nói tên phương án muốn chọn.

![Hội thoại và thao tác chạm trong cùng hành trình](assets/voice-touch.svg)

*Hình 1. Minh họa nguyên lý gợi ý ghế, không phải ảnh chụp màn hình hoặc kết quả nghiên cứu UX.*

Ở đây, giọng nói giúp diễn đạt điều kiện; giao diện giúp so sánh; thao tác chạm giúp đưa ra quyết định. Không phương thức nào phải thay thế hoàn toàn phương thức còn lại.

## 2. Ba năng lực bổ trợ nhau

### Voice-first — bắt đầu từ nhu cầu

Thay vì yêu cầu người dùng biết trước phải mở tính năng nào, MiMi tiếp nhận yêu cầu bằng ngôn ngữ tự nhiên và điều phối đến tác vụ phù hợp trong phạm vi được hỗ trợ.

Voice-first không có nghĩa voice-only. Người dùng vẫn có thể nhập chữ, sử dụng giao diện thông thường hoặc tự sửa lựa chọn.

Hội thoại giọng nói hiện có sử dụng pipeline nhận dạng tiếng Việt, DeepSeek và tổng hợp giọng nói. Pipeline vẫn half-duplex: người dùng và MiMi chủ yếu trao đổi theo lượt; khả năng tự nhận biết khi người dùng nói chen vào lúc MiMi đang phát âm thanh chưa hoàn chỉnh. Nút Ngắt lời là thao tác chủ động, không đồng nghĩa với automatic barge-in.

Nguồn: [Engineering Excellence](../03-engineering-excellence/README.md), [Voice architecture](../../mimi-ai/docs/voice-architecture.md).

### Context-aware Dynamic UI — giao diện tham gia vào câu trả lời

Nếu người dùng hỏi suất phim nào rẻ hơn, chỉ trả lời bằng lời là chưa đủ để hỗ trợ so sánh trực quan. MiMi có thể chuyển góc nhìn của màn hình để hiển thị giá và các lựa chọn liên quan, không tự đổi suất đang chọn.

Dynamic UI ở đây không phải để LLM tự sinh mã giao diện. Các component nghiệp vụ do nhóm xây dựng, được điều khiển bằng hợp đồng lệnh có cấu trúc. Dữ liệu và phép tính đến từ trạng thái ứng dụng cùng nguồn sandbox.

Đi sâu tại [Khi giao diện hiểu điều người dùng đang muốn biết](dynamic-ui/README.md) — chuyên đề giải thích phân tách lựa chọn và thông tin tham khảo, cơ chế kiểm tra lệnh và ca kiểm thử.

### Voice + Touch — tiếp tục bằng cách phù hợp nhất

Điều gì xảy ra nếu người dùng nói chọn hai ghế, sau đó tự chạm bỏ một ghế trên giao diện?

Nếu AI chỉ dựa trên lịch sử hội thoại, nó có thể tiếp tục cho rằng cả hai ghế vẫn đang được chọn. Khi đó lời đáp và màn hình không còn nhất quán.

MiMi dùng chung trạng thái tác vụ giữa hội thoại và thao tác trực tiếp. Giao diện công bố trạng thái mới; lệnh đang xử lý cần được kiểm tra theo phạm vi và phiên bản hiện hành trước khi áp dụng. Các phương án đánh số gắn với ngữ cảnh đang mở, không phải một danh sách tồn tại vĩnh viễn trong lịch sử chat.

Cơ chế này giảm nguy cơ dùng lại lựa chọn cũ, nhưng không bảo đảm mọi tình huống hội thoại đều được hiểu đúng. Xem [hành vi cinema và giới hạn](../../mimi-ai/docs/cinema-context-aware.md).

## 3. Cùng một sản phẩm, nhiều nhu cầu tiếp cận

Khi giọng nói trở thành một cách tương tác thực sự với nghiệp vụ, nó cũng mở ra hướng hỗ trợ người gặp khó khăn với giao diện trực quan.

Nhóm không xây một chatbot trợ năng độc lập bên cạnh MiMi. Thay vào đó, chế độ Accessibility tái sử dụng các surface nghiệp vụ của chế độ thường và bổ sung cách điều khiển, đọc lại thông tin và truy cập phù hợp.

![Hai chế độ dùng chung nghiệp vụ](assets/inclusive-interaction.svg)

*Hình 2. Quan hệ giữa các phương thức tương tác và nghiệp vụ dùng chung. Không phải xác nhận khả năng đặt dịch vụ hoàn toàn không nhìn màn hình.*

Đọc tiếp [Accessibility — Khi nghe thông tin cũng cần đi cùng quyền kiểm tra và lựa chọn](accessibility/README.md).

## 4. Những gì đã được hiện thực hóa

| Năng lực | Phạm vi hiện tại | Bằng chứng / giới hạn |
| --- | --- | --- |
| Hội thoại giọng nói | Calling local, tiếng Việt | Có QA audio tổng hợp; chưa đánh giá rộng mic thật, tiếng ồn và vùng miền. |
| Dynamic UI | Cinema; các panel ngữ cảnh Highlands/FUTA theo snapshot | Có kiểm thử UI và QA sandbox; vẫn có trường hợp lời đáp lệch trạng thái hoặc guard chặn nhầm. |
| Voice + Touch | Dùng chung surface và bản nháp tác vụ | Có kiểm thử chọn phương án qua action/chạm và loại phương án cũ; chưa chứng minh đồng bộ đúng trong mọi tình huống. |
| Accessibility | Giao diện, điều khiển, đọc lại và đường thao tác thay thế | Có kiểm thử frontend; chưa đánh giá với người khiếm thị và screen reader thực tế. |

Nguồn: [Cinema context-aware](../../mimi-ai/docs/cinema-context-aware.md), [Highlands/FUTA integration](../../mimi-ai/docs/highlands-futa-integration.md), [Accessibility Mode](../../mimi-ai/docs/accessibility-mode.md).

Những đổi mới trên không được đánh giá chỉ bằng số lượng tính năng. Câu hỏi quan trọng hơn là người dùng có thể hiểu thông tin, sửa lựa chọn và giữ quyền quyết định thuận tiện hơn hay không. Đây là hướng cần kiểm chứng bằng nghiên cứu người dùng trong tương lai.

---

**Không chỉ hiển thị đúng giao diện, mà còn hiển thị đúng thông tin, đúng ngữ cảnh, đúng thời điểm.**

[Product Strategy](../01-product-strategy/README.md) · [Dynamic UI](dynamic-ui/README.md) · [Accessibility](accessibility/README.md)

*Phạm vi kỹ thuật: [commit 4302399](https://github.com/lhducc/mimi-ai/commit/43023997d5564946410685360b7c5133044dc778). Các hình là minh họa biên tập.*
