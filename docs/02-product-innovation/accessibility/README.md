# Khi nghe thông tin cũng cần đi cùng quyền kiểm tra và lựa chọn

**MiMi · Product Innovation / Accessibility**  
MoMo Tech Contest 2026 · 404 Sleep Not Found

## 1. Một nút micro chưa đủ

Hãy hình dung một người gặp khó khăn khi nhìn màn hình muốn đặt hai vé xem phim. Họ có thể nói tên phim và thời gian mong muốn. Nhưng sau đó, làm thế nào để biết ứng dụng đang ở bước nào, đã chọn đúng suất chưa, tổng tiền bao nhiêu và cách sửa nếu MiMi nghe nhầm?

Nếu trợ lý chỉ nhận lệnh bằng giọng nói, người dùng vẫn có thể gặp rào cản ở các bước kiểm tra và xác nhận.

Mục tiêu của Accessibility Mode là bổ sung một đường tiếp cận nghiệp vụ, trong đó người dùng có thể nghe thông tin, kiểm tra lựa chọn và thực hiện quyết định của mình. Mục tiêu này chưa đồng nghĩa với việc toàn bộ trải nghiệm đã được xác nhận khả dụng cho người khiếm thị.

![Các đường tiếp cận dùng chung nghiệp vụ](../assets/inclusive-interaction.svg)

## 2. Giữ cùng nghiệp vụ, thay đổi cách tiếp cận

MiMi tái sử dụng các surface Cinema, Highlands và FUTA cho chế độ thường và trợ năng. Điều này tránh việc tạo một bộ dữ liệu hoặc một quy trình đặt dịch vụ riêng chỉ dành cho người dùng trợ năng.

Thay đổi nằm ở cách người dùng tiếp cận tác vụ: ưu tiên điều khiển hội thoại, giữ đường nhập chữ và thao tác độc lập, bổ sung nhãn truy cập, focus bàn phím và cơ chế thông báo trạng thái.

| Tình huống | Cách tiếp cận trong thiết kế hiện tại |
| --- | --- |
| Bắt đầu hội thoại | Nút bắt đầu rõ ràng; tự bắt đầu chỉ khi người dùng bật tùy chọn, hệ thống sẵn sàng và micro đã được cấp quyền. |
| Không muốn thu âm tiếp | Tắt micro không đồng nghĩa hủy phản hồi đang phát. |
| Muốn dừng lời đáp | Nút Ngắt lời dừng phản hồi và mở lượt nghe nếu khả dụng. |
| Kết thúc phiên | Đóng hội thoại nhưng không xóa bản nháp nghiệp vụ đang dang dở. |
| Micro bị từ chối hoặc kết nối lỗi | Có đường bắt đầu lại, nhập chữ và thao tác thủ công. |

Nguồn: [Accessibility Mode — thiết kế và cách dùng](../../../mimi-ai/docs/accessibility-mode.md).

## 3. Đọc lại từ dữ liệu hiện tại, không từ trí nhớ của AI

Giả sử một người dùng yêu cầu MiMi chọn hai ghế. Sau đó họ sửa lựa chọn bằng bàn phím hoặc thao tác trực tiếp. Khi yêu cầu đọc lại, thông tin cần phản ánh lựa chọn mới, không phải những gì AI đã nói trước đó.

MiMi cung cấp thao tác Đọc lại thông tin ở review, lấy dữ liệu từ bản nháp hiện tại. Thao tác đọc không tạo đơn, không giữ chỗ mới và không xác nhận thanh toán.

```mermaid
flowchart TD
    A[Người dùng sửa lựa chọn] --> B[Bản nháp nghiệp vụ hiện tại]
    B --> C[Đọc lại thông tin]
    C --> D{Người dùng quyết định}
    D -->|Cần sửa| A
    D -->|Xác nhận| E[Tiếp tục luồng nghiệp vụ]
```

*Hình 2. Minh họa nguyên tắc đọc lại và xác nhận; không phải sơ đồ triển khai đầy đủ.*

Các đơn đối tác có thể thay đổi trạng thái trong sandbox. Khi đọc thông tin đơn, hệ thống cần lấy trạng thái hiện tại, đồng thời tránh để một phản hồi đến muộn ghi đè yêu cầu mới hơn.

## 4. Khi AI không hoạt động, vé vẫn cần tìm được

Một người dùng đã đặt vé không nên phải phụ thuộc hoàn toàn vào khả năng hiểu câu lệnh của AI để mở lại thông tin đã lưu.

Vì vậy, MiMi giữ khu vực Vé & đơn với bộ lọc loại dịch vụ và thao tác xem trực tiếp. Đối với dữ liệu local đã lưu, có đường truy cập không phụ thuộc hội thoại AI. Với đơn đối tác, thông tin trạng thái mới nhất vẫn phụ thuộc khả năng kết nối sandbox; không giả lập kết quả khi không đọc được.

Giọng đọc MiMi có thể bật hoặc tắt. Khi tắt, ứng dụng vẫn cung cấp văn bản và semantics phục vụ công nghệ hỗ trợ của thiết bị. MiMi không tự bật hay điều khiển VoiceOver/TalkBack và không tuyên bố thay thế trình đọc màn hình.

## 5. Nhóm đã kiểm tra điều gì?

| Ca kiểm thử | Điều được kiểm tra | Nguồn |
| --- | --- | --- |
| Micro bị từ chối hoặc mất kết nối | Có đường phục hồi, không giả vờ đang nghe | [Accessibility test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/accessibility-mode.spec.ts#L184) |
| Quản lý vé khi AI hoặc mạng không khả dụng | Truy cập dữ liệu local đã lưu | [Ticket management test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/accessibility-mode.spec.ts#L122) |
| Đọc lại ở review | Dùng lựa chọn hiện tại, không tự xác nhận hoặc tạo đơn | [Review readback test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/accessibility-mode.spec.ts#L493) |
| Phản hồi đọc đơn đến muộn | Không thay thế nội dung đọc được yêu cầu gần nhất | [Partner readout test](https://github.com/lhducc/mimi-ai/blob/43023997d5564946410685360b7c5133044dc778/mimi-ai/frontend/tests/partner-readout.spec.ts#L3) |

Các ca trên kiểm tra hành vi phần mềm trong môi trường test. Chúng không thay thế việc quan sát người khiếm thị thực sự sử dụng ứng dụng. Tài liệu này không chạy lại các test hoặc xác nhận kết quả mới.

## 6. Những gì cần đánh giá tiếp

- Khả năng hoàn thành tác vụ với VoiceOver, TalkBack và người dùng mục tiêu.
- Mức độ dễ hiểu của thông báo trạng thái, thứ tự focus và khả năng tự sửa lựa chọn.
- Khả năng phục hồi khi nhận dạng giọng nói sai hoặc mất kết nối.
- Khả năng kiểm tra và xác nhận toàn bộ quy trình mà không cần nhìn màn hình.

Chưa có chứng nhận WCAG, nghiên cứu người dùng khiếm thị hoặc bằng chứng thanh toán thật end-to-end. Các checkout Highlands/FUTA hiện thuộc sandbox; cinema chưa phát hành vé thật.

Về lâu dài, việc xác nhận giao dịch cần tích hợp với hệ thống thanh toán chính thức và giữ quyền quyết định của người dùng. Không yêu cầu họ cung cấp PIN hoặc OTP trong hội thoại AI.

---

Giá trị của hướng tiếp cận này nằm ở việc mở rộng cách con người có thể sử dụng công nghệ, đồng thời bảo toàn khả năng kiểm tra, sửa và quyết định.

[Quay lại Product Innovation](../README.md) · [Thiết kế trợ năng gốc](../../../mimi-ai/docs/accessibility-mode.md) · [Tích hợp sandbox](../../../mimi-ai/docs/highlands-futa-integration.md)

*Phạm vi kỹ thuật: commit 4302399. Các sơ đồ là minh họa; chưa đánh giá khả năng tiếp cận thực tế.*
