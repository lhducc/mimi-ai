# PROJECT CONTEXT — MiMi AI Companion
**MoMo Tech Contest 2026 | Agent Knowledge Transfer**

- **Tên sản phẩm:** MiMi – Your Everyday AI Companion
- **Tên đội:** 404 Sleep Not Found
- **Website:** https://mimi-ai.online
- **Cuộc thi:** MoMo Tech Contest 2026
- **Deadline dự kiến:** 03/12/2026
- **Ngôn ngữ tài liệu:** Tiếng Việt
- **Mục đích:** Cung cấp ngữ cảnh toàn diện cho AI Agent tham gia phát triển Sandbox và tích hợp dịch vụ.

> **Lưu ý quan trọng cho Agent:** Đây là tài liệu mô tả sản phẩm, định hướng và yêu cầu nghiệp vụ. Không được mặc định rằng tất cả thành phần đã được triển khai. Trước khi viết code, cần kiểm tra repository, API hiện có và trao đổi với nhóm về những phần chưa được xác nhận.

---

# 1. Tổng quan dự án

## 1.1. MiMi là gì?

MiMi là một trợ lý AI hướng đến việc giúp người dùng sử dụng các dịch vụ số thông qua hội thoại tự nhiên, ưu tiên giao tiếp bằng giọng nói.

Thay vì phải tự điều hướng qua nhiều màn hình, tìm kiếm dịch vụ, điền biểu mẫu và thực hiện hàng loạt thao tác, người dùng có thể trò chuyện trực tiếp với MiMi.

Ví dụ:

**Người dùng:**

"MiMi ơi, đặt giúp mình 2 vé xem phim Conan tối nay."

**MiMi:**

"Được chứ! MiMi tìm được một vài rạp có suất chiếu tối nay nè. Bạn muốn xem ở rạp nào?"

Đồng thời, giao diện sẽ hiển thị danh sách rạp phù hợp để người dùng lựa chọn.

Người dùng có thể:

- Tiếp tục nói chuyện với MiMi.
- Chạm trực tiếp vào các thành phần giao diện.
- Kết hợp giọng nói và thao tác chạm trong cùng một quy trình.

MiMi không chỉ trả lời câu hỏi mà còn hỗ trợ thực hiện những tác vụ có nhiều bước.

## 1.2. Tầm nhìn sản phẩm

**MiMi hướng tới việc biến các quy trình sử dụng dịch vụ số trở nên đơn giản, tự nhiên và dễ tiếp cận hơn.**

Nhóm tin rằng khi AI ngày càng phát triển, rào cản công nghệ để xây dựng những trải nghiệm hữu ích đang dần được giảm xuống.

Từ đó, nhóm mong muốn ứng dụng AI không chỉ để tối ưu thao tác, mà còn tạo ra giá trị cho cộng đồng.

Đặc biệt, thiết kế Voice-first có tiềm năng hỗ trợ những người gặp khó khăn khi tương tác với giao diện truyền thống, chẳng hạn người khiếm thị hoặc người không quen sử dụng ứng dụng phức tạp.

Đây là **định hướng về khả năng tiếp cận**, không đồng nghĩa sản phẩm hiện đã đáp ứng đầy đủ các tiêu chuẩn accessibility.

---

# 2. Triết lý trải nghiệm người dùng

## 2.1. Voice-first, không phải Voice-only

MiMi được định hướng là một trợ lý **Voice-first Real-time AI Companion**.

Voice-first nghĩa là giọng nói là một phương thức tương tác ưu tiên, nhưng không phải phương thức duy nhất.

MiMi cần đồng thời hỗ trợ:

1. Hội thoại giọng nói liên tục.
2. Nhập nội dung bằng văn bản.
3. Chọn hoặc thao tác trên giao diện.
4. Chuyển đổi linh hoạt giữa các phương thức.

Ví dụ:

- Người dùng nói muốn đặt vé.
- MiMi hiển thị danh sách rạp.
- Người dùng chạm chọn rạp.
- MiMi hiểu rạp đã chọn và tiếp tục hội thoại.
- Người dùng hỏi suất nào còn nhiều ghế.
- MiMi cập nhật giao diện hiển thị các suất chiếu và tình trạng ghế.

**Nguyên tắc:** Voice và UI phải chia sẻ cùng một trạng thái nghiệp vụ.

Không được xây dựng chúng thành hai luồng độc lập dẫn đến thông tin không đồng bộ.

## 2.2. Dynamic UI / Context-aware UI

Một điểm khác biệt cốt lõi của MiMi là giao diện thay đổi theo ngữ cảnh hội thoại.

Ví dụ:

| Ngữ cảnh | Giao diện |
|---|---|
| Người dùng muốn xem phim | Danh sách rạp hoặc phim |
| Đã chọn rạp | Danh sách phim/suất chiếu tại rạp |
| Đã chọn suất chiếu | Sơ đồ ghế |
| Đã chọn ghế | Thông tin đặt vé |
| Chuẩn bị thanh toán | Xác nhận đơn hàng |
| Thanh toán thành công | Vé điện tử hoặc mã QR |

Giao diện không nên hiển thị tất cả thông tin cùng lúc.

MiMi chỉ cần đưa ra những thành phần phù hợp với bước hiện tại.

## 2.3. Ghost Interface

Nhóm sử dụng khái niệm **Ghost Interface** để mô tả định hướng trải nghiệm: giao diện xuất hiện khi người dùng cần và giảm sự hiện diện khi không cần thiết.

Không có nghĩa là loại bỏ hoàn toàn giao diện.

Ví dụ:

Khi người dùng chưa yêu cầu dịch vụ, màn hình có thể tập trung vào MiMi và trạng thái hội thoại.

Khi người dùng nói muốn xem phim, giao diện đặt vé xuất hiện.

Khi người dùng hoàn tất một bước, giao diện chuyển sang bước tiếp theo.

Mục tiêu là giảm số lượng quyết định và thao tác không cần thiết.

## 2.4. UI Awareness

AI Agent cần hiểu những gì người dùng đang nhìn thấy và đã thao tác.

Ví dụ:

Người dùng chọn rạp CINestar trên giao diện.

Sau đó nói:

"Cho mình suất nào còn nhiều ghế nhất."

MiMi cần hiểu rằng người dùng đang nói đến rạp CINestar vừa chọn.

Không được hỏi lại rạp nếu thông tin đã có trong trạng thái hội thoại.

---

# 3. Những điểm khác biệt chính

Nhóm định hướng xây dựng MiMi dựa trên các giá trị:

**1. Real-time Voice Calling**

Người dùng giao tiếp theo hình thức cuộc gọi với AI, thay vì bắt buộc phải ghi âm từng câu rồi gửi đi.

**2. Dynamic UI**

Giao diện tự điều chỉnh theo nghiệp vụ và ngữ cảnh.

**3. Multimodal Interaction**

Người dùng kết hợp lời nói, văn bản và thao tác chạm.

**4. Context Awareness**

MiMi ghi nhớ lựa chọn trong phiên làm việc, hạn chế hỏi lại.

**5. Multi-step Task Execution**

MiMi hỗ trợ thực hiện quy trình nhiều bước thay vì chỉ cung cấp thông tin.

**6. Accessibility-oriented Design**

Hướng tới giảm rào cản khi sử dụng dịch vụ số, đặc biệt cho những người gặp khó khăn với giao diện phức tạp.

**7. Multi-platform**

Định hướng hỗ trợ Web, PWA và Mobile trong tương lai.

Đây là những mục tiêu thiết kế, không phải cam kết rằng mọi tính năng đã hoàn chỉnh.

---

# 4. Phạm vi dịch vụ

MiMi tham gia MoMo Tech Contest nên hệ sinh thái dịch vụ được thiết kế theo cảm hứng từ các nhóm tiện ích quen thuộc trong MoMo.

Mục tiêu là giúp ban giám khảo nhận ra sự tương đồng về nghiệp vụ và dễ hình dung cách MiMi có thể trở thành một phương thức tương tác mới.

## 4.1. Các dịch vụ ưu tiên

| Ưu tiên | Dịch vụ | Phạm vi demo |
|---|---|---|
| P0 | Movie Booking | Đặt vé xem phim |
| P0 | Beverage Ordering | Đặt đồ uống Highlands |
| P1 | Bus Booking | Vé xe Phương Trang |
| P1 | Food Ordering | Đặt món Jollibee |
| P2 | Dịch vụ khác | Hiển thị UI, chưa triển khai đầy đủ |

**P0 là hai nghiệp vụ demo chính cần ưu tiên hoàn chỉnh trước.**

Các dịch vụ P1 chỉ mở rộng khi nguồn lực cho phép.

Những dịch vụ P2 có thể hiển thị dưới trạng thái "Đang phát triển" hoặc bị vô hiệu hóa.

## 4.2. Nguyên tắc liên quan đến MoMo

Nhóm muốn mô phỏng cấu trúc dịch vụ và các quy trình nghiệp vụ quen thuộc, nhưng không được giả mạo hệ thống thực tế.

Cần phân biệt:

- **Service Integration:** Kết nối API thực tế khi có quyền sử dụng.
- **Sandbox Integration:** Kết nối môi trường thử nghiệm được nhà cung cấp cho phép.
- **Mock Integration:** Tự xây dựng dữ liệu và API giả lập để demo.

Tại thời điểm viết tài liệu, không được mặc định nhóm đã có quyền truy cập API nội bộ của MoMo hoặc các đối tác.

Nhóm đã chủ động liên hệ ban tổ chức để hỏi về API và dữ liệu thử nghiệm. Agent cần kiểm tra thông tin phản hồi mới nhất từ nhóm trước khi quyết định phương án triển khai.

---

# 5. Kiến trúc tổng thể của MiMi

Kiến trúc dưới đây mô tả các thành phần logic mà nhóm đang hướng tới, không bắt buộc tương ứng một-một với các service đã triển khai.

```text
                  USER
                   |
          Voice / Text / Touch
                   |
                   v
        +--------------------+
        |    MiMi Frontend   |
        | Web / PWA / Mobile |
        +--------------------+
                   |
                   v
        +--------------------+
        |   MiMi AI Agent    |
        | Context + Intent   |
        | Reasoning + Tools  |
        +--------------------+
                   |
        +----------+----------+
        |                     |
        v                     v
+----------------+   +--------------------+
|  Voice Engine  |   | Business Services  |
| STT / TTS      |   | Booking / Ordering |
+----------------+   +--------------------+
                              |
                              v
                     +------------------+
                     |  Sandbox Layer   |
                     | Mock / Test APIs |
                     +------------------+
                              |
             +----------------+----------------+
             |                |                |
             v                v                v
         Movie API       Beverage API     Payment API
```

## 5.1. MiMi Frontend

Phụ trách:

- Hiển thị giao diện cuộc gọi AI.
- Hiển thị Dynamic UI.
- Nhận tương tác bằng chuột, cảm ứng hoặc văn bản.
- Hiển thị trạng thái đặt dịch vụ.
- Kết nối tới AI Agent và các API cần thiết.

## 5.2. MiMi AI Agent

Phụ trách:

- Hiểu yêu cầu người dùng.
- Phân tích ý định.
- Xác định bước nghiệp vụ hiện tại.
- Gọi công cụ/API phù hợp.
- Duy trì ngữ cảnh hội thoại.
- Đưa ra phản hồi tự nhiên.
- Quyết định những thông tin hoặc thành phần UI cần hiển thị.

**AI Agent không được tự tạo ra dữ liệu giao dịch có tính xác thực như giá vé, tình trạng ghế hoặc kết quả thanh toán.**

Các thông tin này phải đến từ Business API hoặc Sandbox.

## 5.3. Voice Engine

Luồng xử lý cơ bản:

```text
Microphone
    |
    v
Speech-to-Text
    |
    v
AI Agent / LLM
    |
    v
Text-to-Speech
    |
    v
Speaker
```

Định hướng kỹ thuật đang được nghiên cứu:

- **STT:** Self-hosted Speech-to-Text, chưa chốt model.
- **LLM:** Đánh giá OpenAI và DeepSeek để so sánh chất lượng/độ trễ.
- **TTS:** VietNeu, ưu tiên khả năng streaming, đang trong giai đoạn thử nghiệm.
- **Transport:** Cần thiết kế kết nối phù hợp cho hội thoại real-time, có thể xem xét WebSocket hoặc WebRTC.

Không được mặc định những công nghệ trên đã được chốt và triển khai đầy đủ.

## 5.4. Business Services

Đây là tầng thực hiện nghiệp vụ thực tế.

Ví dụ:

- Tìm rạp.
- Tìm phim.
- Lấy suất chiếu.
- Lấy sơ đồ ghế.
- Giữ ghế.
- Tạo đơn hàng.
- Lấy menu.
- Tạo yêu cầu thanh toán.
- Tra cứu trạng thái thanh toán.

Business Services cần tách biệt với LLM để bảo đảm logic nghiệp vụ có thể kiểm tra và tái sử dụng.

---

# 6. Sandbox — Phần Agent cần tập trung

## 6.1. Sandbox là gì trong dự án này?

Sandbox là môi trường giả lập các dịch vụ để MiMi có thể thực hiện quy trình nghiệp vụ gần với thực tế mà không cần kết nối hệ thống sản xuất.

Ví dụ:

Người dùng đặt 2 vé xem phim.

MiMi phải có khả năng:

1. Truy vấn danh sách phim.
2. Truy vấn rạp chiếu.
3. Lấy lịch chiếu.
4. Lấy trạng thái ghế.
5. Chọn và giữ ghế.
6. Tạo booking.
7. Tạo thanh toán thử nghiệm.
8. Xử lý kết quả thanh toán.
9. Trả vé giả lập.

Toàn bộ quá trình phải được thực hiện thông qua API và trạng thái nghiệp vụ nhất quán.

**Sandbox không đơn thuần là một tập JSON tĩnh dùng để hiển thị giao diện.**

Mục tiêu là mô phỏng được hành vi của một hệ thống thật, trong phạm vi cần thiết cho demo.

## 6.2. Mục tiêu Sandbox

Sandbox cần đáp ứng:

- Dữ liệu thử nghiệm hợp lý, có tính liên kết.
- API rõ ràng.
- Trạng thái nghiệp vụ nhất quán.
- Có khả năng lưu và cập nhật booking/order.
- Hỗ trợ các tình huống thành công và thất bại.
- Có thể reset dữ liệu demo.
- Có thể kiểm tra độc lập bằng Postman hoặc công cụ tương đương.
- Không phụ thuộc vào một kịch bản hội thoại cố định.

Ví dụ:

Nếu ghế A5 đã được giữ bởi booking hợp lệ thì một booking khác không được giữ thành công ghế đó trong cùng suất chiếu.

Nếu giao dịch thanh toán thất bại, đơn hàng không được chuyển sang trạng thái đã thanh toán.

## 6.3. Các loại môi trường

Đề xuất phân biệt:

**Local Development**

Môi trường chạy trên máy lập trình viên.

**Shared Sandbox**

Môi trường thử nghiệm chung, phục vụ tích hợp và demo.

**Production**

Môi trường sản phẩm thật nếu dự án phát triển trong tương lai.

Đối với Tech Contest, Shared Sandbox đóng vai trò rất quan trọng vì đây có thể là môi trường được sử dụng trong video hoặc phiên trình diễn.

---

# 7. Sandbox Module 01 — Movie Booking

Đây là một trong hai module quan trọng nhất của MiMi.

## 7.1. Business Flow

Ví dụ:

**User:** "MiMi ơi, đặt cho mình hai vé phim Conan tối nay."

**MiMi:** Xác định ý định đặt vé, tên phim, số lượng vé và thời gian mong muốn.

Tiếp theo:

1. Xác định rạp phù hợp.
2. Hiển thị danh sách rạp.
3. Người dùng chọn rạp.
4. Hiển thị phim hoặc suất chiếu phù hợp.
5. Người dùng chọn giờ.
6. Hiển thị sơ đồ ghế.
7. Người dùng chọn 2 ghế.
8. Sandbox kiểm tra và giữ ghế.
9. MiMi xác nhận thông tin và tổng tiền.
10. Người dùng đồng ý thanh toán.
11. Sandbox xử lý thanh toán giả lập.
12. Booking chuyển sang trạng thái hoàn tất.
13. Hiển thị vé điện tử thử nghiệm.

Đặc biệt:

Nếu người dùng đã nhắc tên phim trước khi chọn rạp, MiMi cần ghi nhớ tên phim đó và tự động lọc các suất chiếu sau khi rạp được chọn.

## 7.2. Domain Entities đề xuất

**Cinema**
- id
- name
- address
- city
- status

**Movie**
- id
- title
- duration
- genre
- age_rating
- poster_url
- status

**Showtime**
- id
- cinema_id
- movie_id
- room_id
- start_time
- end_time
- base_price
- status

**Seat**
- id
- room_id
- row
- number
- seat_type

**Seat Availability**
- showtime_id
- seat_id
- status
- hold_expires_at

**Booking**
- id
- showtime_id
- customer_id hoặc guest_info
- selected_seats
- total_amount
- booking_status
- payment_status
- created_at
- expires_at

Đây là các entity gợi ý để Agent thiết kế, không phải schema bắt buộc.

## 7.3. Seat States

Các trạng thái cần phân biệt:

| Trạng thái | Ý nghĩa |
|---|---|
| AVAILABLE | Có thể đặt |
| HELD | Đang được giữ tạm thời |
| BOOKED | Đã đặt thành công |
| BLOCKED | Không thể sử dụng |

`SELECTED` là trạng thái lựa chọn trên giao diện người dùng, không nhất thiết là một trạng thái tồn kho được lưu trong database.

Ví dụ:

User A giữ ghế A5 trong 5 phút.

User B truy vấn cùng suất chiếu phải thấy A5 không còn khả dụng.

Nếu User A hết thời gian giữ mà chưa thanh toán, ghế có thể được giải phóng.

Thời gian giữ ghế cần cấu hình được.

## 7.4. API đề xuất

```http
GET /api/v1/cinemas

GET /api/v1/movies

GET /api/v1/cinemas/{cinemaId}/movies

GET /api/v1/showtimes?cinema_id=&movie_id=&date=

GET /api/v1/showtimes/{showtimeId}/seats

POST /api/v1/seat-holds

POST /api/v1/bookings

GET /api/v1/bookings/{bookingId}

POST /api/v1/bookings/{bookingId}/cancel
```

Các endpoint chỉ là hợp đồng sơ bộ. Agent cần thống nhất với người phụ trách backend trước khi triển khai.

## 7.5. Quy tắc nghiệp vụ quan trọng

- Không cho đặt ghế đã BOOKED.
- Không cho giữ cùng một ghế bởi hai phiên còn hiệu lực.
- Không cho đặt vé với suất chiếu đã diễn ra.
- Giá cuối cùng phải được tính tại backend.
- Booking phải được liên kết với đúng suất chiếu và ghế.
- Không được chuyển booking sang hoàn tất nếu thanh toán chưa thành công.
- Cần hỗ trợ hết hạn giữ ghế.
- Hủy booking và hoàn tiền là hai nghiệp vụ khác nhau.
- Trạng thái cần có cơ chế phục hồi khi một bước xử lý thất bại.

---

# 8. Sandbox Module 02 — Beverage Ordering

Module quan trọng thứ hai là đặt đồ uống, ưu tiên mô phỏng Highlands Coffee.

## 8.1. Business Flow

**User:** "MiMi ơi, mình đang ở trường, muốn uống Highlands."

**MiMi:** "Bạn muốn uống trà hay cà phê nè?"

Giao diện hiển thị các nhóm sản phẩm.

Người dùng chọn trà.

MiMi hiển thị menu trà.

Tiếp theo:

1. Chọn sản phẩm.
2. Chọn size.
3. Chọn lượng đá.
4. Chọn lượng đường.
5. Chọn topping nếu có.
6. Chọn số lượng.
7. Chọn giao hàng hoặc tự đến lấy.
8. Xác nhận địa chỉ hoặc cửa hàng.
9. Tạo order.
10. Thanh toán thử nghiệm.
11. Hiển thị trạng thái đơn hàng.

Đối với các yêu cầu như "ở trường" hoặc "ở nhà", MiMi có thể sử dụng địa chỉ đã được người dùng lưu và cho phép xác nhận trước khi đặt.

Không được tự suy đoán địa chỉ chính xác nếu chưa có dữ liệu hoặc sự xác nhận.

## 8.2. Domain Entities đề xuất

**Store**
- id
- name
- address
- coordinates
- opening_hours
- status

**Category**
- id
- name

**Product**
- id
- category_id
- name
- description
- image_url
- base_price
- availability

**Product Variant**
- id
- product_id
- size
- additional_price

**Product Option**
- id
- product_id
- option_group
- option_name
- price

**Cart**
- id
- session_id
- items
- subtotal

**Order**
- id
- customer_info
- store_id
- items
- fulfillment_type
- delivery_address
- subtotal
- delivery_fee
- total_amount
- order_status
- payment_status

## 8.3. API đề xuất

```http
GET /api/v1/beverage/stores

GET /api/v1/beverage/categories

GET /api/v1/beverage/products

GET /api/v1/beverage/products/{productId}

POST /api/v1/beverage/carts

PATCH /api/v1/beverage/carts/{cartId}

POST /api/v1/beverage/orders

GET /api/v1/beverage/orders/{orderId}
```

## 8.4. Business Rules

- Sản phẩm phải còn khả dụng.
- Size, topping, đá và đường phải tuân theo tùy chọn hợp lệ.
- Không phải sản phẩm nào cũng có mọi tùy chọn.
- Giá phải được tính tại backend.
- Giao hàng cần có địa chỉ hợp lệ.
- Tự đến lấy cần xác định cửa hàng.
- Có thể giả lập phí vận chuyển.
- Không được báo đơn hàng thành công khi chưa đủ điều kiện.
- Cần phân biệt tình trạng đơn hàng và thanh toán.

---

# 9. Sandbox Module 03 — Payment Simulation

Đây là module dùng chung cho Movie Booking, Beverage Ordering và những dịch vụ khác.

## 9.1. Mục tiêu

Mô phỏng quy trình thanh toán để hoàn tất các nghiệp vụ trong bản demo.

**Không sử dụng tiền thật. Không tự ý kết nối API thanh toán production.**

Sandbox Payment có thể là hệ thống giả lập do nhóm tự xây dựng, hoặc môi trường thanh toán sandbox chính thức nếu được cấp quyền.

Cần ghi rõ đó là loại nào.

## 9.2. Payment Flow đề xuất

```text
Booking / Order Created
          |
          v
    Payment Created
          |
          v
       PENDING
          |
    +-----+-----+
    |     |     |
    v     v     v
 SUCCESS FAILED EXPIRED
    |
    v
Business Service verifies result
    |
    v
Booking / Order Completed
```

## 9.3. Domain Entities

**Payment**
- id
- reference_type
- reference_id
- amount
- currency
- payment_method
- status
- transaction_reference
- created_at
- completed_at

**Payment Event**
- id
- payment_id
- event_type
- payload
- created_at

## 9.4. API đề xuất

```http
POST /api/v1/payments

GET /api/v1/payments/{paymentId}

POST /api/v1/sandbox/payments/{paymentId}/simulate

POST /api/v1/payments/webhooks
```

Endpoint simulate chỉ sử dụng trong môi trường thử nghiệm và phải được bảo vệ.

## 9.5. Các tình huống cần hỗ trợ

- Thanh toán thành công.
- Thanh toán thất bại.
- Thanh toán hết hạn.
- Người dùng hủy.
- Webhook đến trễ.
- Webhook gửi trùng.
- API trả timeout.
- Người dùng thử lại.

## 9.6. Idempotency

Đây là nguyên tắc quan trọng.

Ví dụ:

Một yêu cầu tạo thanh toán bị timeout.

Frontend gửi lại.

Backend không được vô tình tạo hai giao dịch hoặc ghi nhận thanh toán hai lần cho cùng một yêu cầu.

Các thao tác quan trọng cần có cơ chế idempotency phù hợp, chẳng hạn sử dụng `Idempotency-Key`.

**Payment Service phải là nguồn xác định trạng thái thanh toán, không phải lời khẳng định của LLM hay việc frontend hiển thị màn hình thành công.**

---

# 10. Tích hợp Sandbox với AI Agent

Sandbox và AI Agent là hai thành phần riêng.

AI Agent hiểu ý định và điều phối quy trình.

Sandbox cung cấp dữ liệu và thực hiện nghiệp vụ.

Ví dụ:

**User:**

"Cho mình suất chiếu nào còn nhiều ghế nhất."

**AI Agent:**

Xác định:
- Cinema đã chọn.
- Movie đã chọn.
- Ngày mong muốn.

Sau đó gọi API lấy danh sách suất chiếu và số ghế khả dụng.

Sandbox trả kết quả.

AI Agent lựa chọn dữ liệu phù hợp và tạo câu trả lời:

"MiMi thấy suất 19:30 đang còn nhiều ghế nhất nè, bạn muốn chọn suất này không?"

Frontend hiển thị suất chiếu tương ứng.

## 10.1. Tool Calling

Định hướng tích hợp thông qua các business tools.

Ví dụ:

```text
search_cinemas()

search_movies()

get_showtimes()

get_available_seats()

hold_seats()

create_movie_booking()

get_beverage_menu()

create_beverage_order()

create_payment()

get_payment_status()
```

Tên tool có thể khác trong implementation thực tế.

## 10.2. Nguyên tắc bắt buộc

**LLM không phải nguồn dữ liệu đáng tin cậy cho các giao dịch.**

LLM có thể:

- Hiểu ý định.
- Hỏi thông tin còn thiếu.
- Đề xuất lựa chọn.
- Giải thích kết quả.
- Điều phối tool.

LLM không được:

- Tự bịa suất chiếu.
- Tự bịa giá.
- Tự xác nhận ghế còn trống.
- Tự xác nhận thanh toán thành công.
- Bỏ qua xác nhận của người dùng để thực hiện giao dịch.
- Tự sửa dữ liệu đơn hàng mà không thông qua nghiệp vụ hợp lệ.

---

# 11. State Management & Context

MiMi cần duy trì trạng thái hội thoại và trạng thái nghiệp vụ.

Ví dụ:

```json
{
  "session_id": "demo-session-001",
  "active_service": "MOVIE_BOOKING",
  "current_step": "SELECT_SEATS",
  "context": {
    "movie_id": "movie-001",
    "cinema_id": "cinema-001",
    "showtime_id": "showtime-001",
    "ticket_quantity": 2,
    "selected_seat_ids": []
  }
}
```

Đây là dữ liệu minh họa, không phải schema đã được phê duyệt.

## 11.1. Nguyên tắc

- Một phiên làm việc cần có session identifier.
- Các bước sau phải hiểu lựa chọn ở bước trước.
- Voice và Touch cập nhật cùng trạng thái.
- Dữ liệu người dùng nhập phải được xác thực.
- Khi thay đổi một lựa chọn, các lựa chọn phụ thuộc có thể phải được đặt lại.

Ví dụ:

Người dùng đã chọn ghế A5 và A6 ở suất 19:30.

Sau đó chuyển sang suất 21:00.

Hệ thống phải xóa lựa chọn ghế cũ khỏi trạng thái hiện tại, đồng thời xử lý giải phóng seat hold cũ nếu có.

Không được giữ nguyên A5 và A6 rồi mặc định chúng thuộc suất mới.

## 11.2. Single Source of Truth

Cần phân biệt:

- **Conversational State:** AI đang hiểu gì về yêu cầu của người dùng.
- **UI State:** Frontend đang hiển thị và chọn gì.
- **Business State:** Booking, order và payment thực tế đang ở trạng thái nào.

Business State phải được xác nhận từ backend.

Frontend và AI chỉ phản ánh trạng thái đó, không tự quyết định kết quả giao dịch.

---

# 12. Dynamic UI Integration

Sandbox cần cung cấp dữ liệu đủ để frontend xây dựng những thành phần giao diện tương ứng.

Ví dụ:

**Cinema Selection UI**

Hiển thị danh sách rạp với tên, địa điểm và trạng thái.

**Showtime Selection UI**

Hiển thị giờ chiếu, giá và số lượng ghế khả dụng nếu có.

**Seat Map UI**

Hiển thị hàng ghế, loại ghế, ghế khả dụng và ghế đã đặt.

**Product Menu UI**

Hiển thị hình ảnh, giá, phân loại và tùy chọn sản phẩm.

**Order Confirmation UI**

Hiển thị những thông tin cần xác nhận trước thanh toán.

## 12.1. UI không nên phụ thuộc vào lời văn của AI

Ví dụ không tốt:

Frontend phân tích câu trả lời của AI:

"MiMi tìm thấy 3 rạp..."

Sau đó tự đoán cần render danh sách rạp.

Cách tốt hơn:

AI Agent trả về một cấu trúc có phân biệt giữa nội dung hội thoại và chỉ dẫn UI.

Ví dụ minh họa:

```json
{
  "message": "MiMi tìm được vài rạp phù hợp nè!",
  "ui": {
    "type": "CINEMA_SELECTION",
    "data": {
      "cinemas": []
    }
  },
  "session": {
    "current_step": "SELECT_CINEMA"
  }
}
```

Dữ liệu trong `cinemas` phải được lấy từ Business API.

Schema chính thức cần thống nhất giữa Agent AI và Frontend.

---

# 13. Dữ liệu giả lập và tính thuyết phục

Sandbox cần sử dụng dữ liệu có tính thực tế để ban giám khảo thấy được khả năng hoạt động của sản phẩm.

Ví dụ:

- Tên rạp.
- Phim.
- Giờ chiếu.
- Phòng chiếu.
- Sơ đồ ghế.
- Tên đồ uống.
- Size.
- Giá.
- Địa chỉ cửa hàng.
- Trạng thái đơn hàng.

Tuy nhiên, phải phân biệt rõ dữ liệu thử nghiệm với dữ liệu chính thức.

## 13.1. Nguồn dữ liệu

Ưu tiên theo thứ tự:

1. API hoặc dữ liệu sandbox chính thức được cấp quyền.
2. Dữ liệu mẫu được cung cấp hợp pháp.
3. Dữ liệu tự xây dựng dựa trên nghiệp vụ phổ biến.
4. Dữ liệu synthetic hoàn toàn.

Nếu sử dụng nhãn hiệu, hình ảnh hoặc thông tin của đối tác thật, cần kiểm tra quyền sử dụng và yêu cầu từ ban tổ chức.

Không sử dụng dữ liệu cá nhân thật khi chưa có cơ sở phù hợp.

## 13.2. Vấn đề Reverse Engineering

Nhóm có ý định nghiên cứu luồng nghiệp vụ đang được cung cấp công khai trên các ứng dụng dịch vụ để hiểu cách tổ chức quy trình.

Mục đích là mô phỏng nghiệp vụ, không phải sao chép hệ thống nội bộ.

Agent cần tuân thủ:

- Không vượt qua cơ chế xác thực.
- Không truy cập endpoint nội bộ khi chưa được phép.
- Không khai thác dữ liệu người dùng.
- Không sử dụng API riêng tư hoặc token thu thập trái phép.
- Không giả mạo tên miền chính thức.
- Không tạo giao diện khiến người dùng nhầm rằng đang giao dịch thật.
- Không thực hiện thanh toán thật trong môi trường demo.

Ứng dụng phải có nhãn phù hợp, ví dụ:

**"Demo Sandbox — Dữ liệu và giao dịch chỉ phục vụ MoMo Tech Contest 2026."**

---

# 14. Yêu cầu kỹ thuật đối với Sandbox

Các yêu cầu nền tảng:

## 14.1. API Design

- RESTful API rõ ràng.
- Request/response nhất quán.
- HTTP status code phù hợp.
- Có validation.
- Có error response thống nhất.
- Có tài liệu OpenAPI/Swagger.
- Phân trang và bộ lọc khi phù hợp.

## 14.2. Data Consistency

- Tránh duplicate booking.
- Tránh double-booking ghế.
- Không cho order dùng sản phẩm không hợp lệ.
- Không cho payment amount khác tổng tiền đã xác nhận mà không xử lý lại giao dịch.
- Các cập nhật quan trọng cần transaction hoặc cơ chế bảo đảm tính nhất quán tương đương.

## 14.3. Reliability

- Có xử lý timeout.
- Có cơ chế retry an toàn.
- Có trạng thái lỗi rõ ràng.
- Có logging.
- Có cách khôi phục những quy trình bị gián đoạn.

## 14.4. Observability

Khuyến nghị log các thông tin như:

```text
request_id
session_id
service
operation
entity_id
status
duration_ms
error_code
```

Không log token, mật khẩu, dữ liệu thanh toán nhạy cảm hoặc thông tin cá nhân không cần thiết.

## 14.5. Security

- Secrets nằm trong environment variables hoặc secret manager.
- Không hardcode credentials.
- CORS được cấu hình phù hợp.
- Phân quyền endpoint quản trị.
- Rate limiting cho các API cần thiết.
- Kiểm tra quyền truy cập booking/order.
- Không cho client tự sửa payment status.
- Có giới hạn riêng đối với sandbox simulation endpoints.

---

# 15. Testing & Demo Scenarios

Sandbox không chỉ cần chạy được happy path mà còn cần hỗ trợ kiểm thử các trường hợp biên.

## 15.1. Movie Booking

**Scenario A — Thành công**

User chọn phim → rạp → giờ → ghế → thanh toán → nhận vé.

**Scenario B — Ghế đã được đặt**

User chọn ghế đã BOOKED → API từ chối → MiMi thông báo và đề xuất ghế khác.

**Scenario C — Hết thời gian giữ ghế**

User giữ ghế nhưng không thanh toán → hold hết hạn → booking không thể hoàn tất theo hold cũ.

**Scenario D — Payment Failed**

Thanh toán thất bại → không phát hành vé hợp lệ → cung cấp tùy chọn thử lại nếu nghiệp vụ cho phép.

## 15.2. Beverage Ordering

**Scenario A — Thành công**

User chọn trà → size → đá/đường → địa chỉ → xác nhận → thanh toán.

**Scenario B — Hết sản phẩm**

API báo sản phẩm không còn → MiMi giới thiệu lựa chọn khác.

**Scenario C — Thiếu địa chỉ**

Người dùng chọn giao hàng nhưng chưa có địa chỉ → MiMi hỏi bổ sung.

**Scenario D — Chỉnh sửa đơn**

Người dùng đổi size hoặc số lượng → backend tính lại tổng tiền trước khi xác nhận.

## 15.3. Multi-modal Scenario

Một kịch bản đặc biệt quan trọng:

1. User nói: "Đặt giúp mình hai vé phim Conan."
2. MiMi hiển thị danh sách rạp.
3. User chạm chọn rạp.
4. User nói: "Cho mình suất tối."
5. MiMi hiển thị các suất tối tại rạp đã chọn.
6. User chạm chọn giờ.
7. User nói: "Chọn giúp mình hai ghế cạnh nhau ở giữa."
8. MiMi tra cứu ghế và đề xuất vị trí phù hợp.
9. User xác nhận.
10. Sandbox xử lý booking và payment giả lập.

Mục tiêu là chứng minh Voice và Touch hoạt động liên tục trên cùng một ngữ cảnh.

---

# 16. Đề xuất phân chia trách nhiệm

Để tránh xung đột giữa các Agent đang làm việc:

| Thành phần | Trách nhiệm |
|---|---|
| AI Agent | Intent, reasoning, tool calling, conversation context |
| Sandbox Agent | Business API, mock data, business state, booking/order logic |
| Frontend Agent | Dynamic UI, user interaction, voice interface |
| Integration | API contracts, auth, environment, end-to-end testing |

Sandbox Agent không nên tự thay đổi giao thức giao tiếp giữa AI và Frontend nếu chưa được nhóm thống nhất.

Ngược lại, AI Agent không nên tự tạo logic giữ ghế hoặc xử lý thanh toán bằng prompt.

---

# 17. Deliverables đề xuất cho Sandbox Agent

Khi được giao nhiệm vụ triển khai, Agent nên hướng đến các đầu ra:

**Phase 1 — Analysis & Contract**

- Phân tích nghiệp vụ Movie Booking và Beverage Ordering.
- Xây dựng entity và state diagram.
- Định nghĩa API contract.
- Thống nhất với các Agent phụ trách AI và Frontend.

**Phase 2 — Core Sandbox**

- Database schema.
- Seed data.
- Movie Booking API.
- Beverage Ordering API.
- Booking/order state management.
- Payment simulation.

**Phase 3 — Integration**

- OpenAPI documentation.
- Environment configuration.
- API examples.
- Tool schemas cho AI Agent.
- Kiểm thử tích hợp với Frontend.

**Phase 4 — Demo Readiness**

- Bộ dữ liệu demo ổn định.
- Script reset sandbox.
- Test cases.
- Logging và xử lý lỗi.
- Kiểm tra các kịch bản trình diễn.

Đây là thứ tự đề xuất, có thể thay đổi theo tiến độ thực tế của nhóm.

---

# 18. Trạng thái dự án và những điều chưa xác nhận

Để Agent không hiểu sai:

**Những thông tin đã được xác định về định hướng:**

- MiMi là trợ lý AI Voice-first.
- Có Dynamic UI tương tác theo ngữ cảnh.
- Kết hợp Voice và Touch.
- Movie Booking và Beverage Ordering là hai demo ưu tiên.
- Nhóm muốn xây dựng Sandbox để có thể trình diễn nghiệp vụ thực tế.
- Sản phẩm tham gia MoMo Tech Contest 2026.
- Website dự án là mimi-ai.online.
- Frontend đã có bản prototype ban đầu.

**Những thông tin còn cần xác minh:**

- Framework/backend thực tế của Sandbox.
- Database và hạ tầng deployment.
- API contract đã được nhóm thống nhất hay chưa.
- Model STT cuối cùng.
- Model LLM và TTS chính thức.
- Danh sách đối tác/dịch vụ cuối cùng.
- Có được cấp API sandbox chính thức hay không.
- Cơ chế tích hợp thanh toán cuối cùng.
- Phạm vi chức năng đã code xong trong repository.

Agent phải kiểm tra trước khi thực thi, không tự suy diễn.

---

# 19. Nguyên tắc làm việc dành cho AI Agent

Khi tham gia dự án MiMi, cần tuân thủ:

1. **Business-first:** Hiểu quy trình nghiệp vụ trước khi thiết kế code.
2. **Contract-first:** Thống nhất API với các thành phần liên quan.
3. **Sandbox-realistic:** Mô phỏng logic nghiệp vụ, không chỉ trả JSON giả.
4. **State consistency:** Tránh sai lệch booking, order, inventory và payment.
5. **Modular architecture:** Thiết kế để có thể thay mock provider bằng provider thật trong tương lai.
6. **Demo-friendly:** Có seed data, kịch bản thử nghiệm và khả năng reset.
7. **Safety:** Không truy cập hệ thống thực tế trái phép hoặc tạo giao dịch thật.
8. **Transparency:** Phân biệt dữ liệu giả lập và dữ liệu chính thức.
9. **Collaboration:** Không tự thay đổi contract đang được thành phần khác sử dụng.
10. **Pragmatism:** Ưu tiên hoàn thành end-to-end flow ổn định thay vì over-engineering.

---

# 20. Kết luận

MiMi không phải một ứng dụng đặt vé xem phim hoặc đặt đồ uống thông thường.

MiMi là một trợ lý AI sử dụng hội thoại tự nhiên để điều phối các quy trình dịch vụ, với khả năng hiển thị giao diện phù hợp và tiếp nhận thao tác từ người dùng.

**AI Agent là lớp hiểu ý định và điều phối.**

**Frontend là lớp tương tác và hiển thị Dynamic UI.**

**Sandbox là lớp cung cấp dữ liệu, thực thi nghiệp vụ và quản lý trạng thái đáng tin cậy trong môi trường demo.**

Ba thành phần phải phối hợp chặt chẽ để tạo ra trải nghiệm hoàn chỉnh.

Đối với MoMo Tech Contest 2026, mục tiêu quan trọng nhất là chứng minh rằng người dùng có thể hoàn thành một quy trình sử dụng dịch vụ nhiều bước bằng cách trò chuyện tự nhiên với MiMi và tương tác với giao diện khi cần.

**Ưu tiên cuối cùng: Xây dựng một demo thực sự hoạt động, có nghiệp vụ nhất quán và mang lại trải nghiệm thuyết phục — thay vì một giao diện đẹp nhưng chỉ chạy theo kịch bản cố định.**

---

**END OF PROJECT CONTEXT**

*Hướng dẫn cho Agent nhận tài liệu: Hãy sử dụng nội dung này làm bối cảnh sản phẩm. Trước khi lập kế hoạch triển khai Sandbox, hãy đọc codebase hiện tại, đối chiếu với các yêu cầu trên và xác định phần nào đã có, phần nào còn thiếu. Không tự ý coi các đề xuất kỹ thuật trong tài liệu là quyết định kiến trúc cuối cùng.*