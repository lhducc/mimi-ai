# Trạng thái vé
VALID → USED (soát) hoặc VALID → CANCELLED (hoàn/huỷ). USED là cuối cùng và không bị ghi đè.
Soát và hoàn cùng khoá dòng `bookings` trước, nên chỉ một bên thắng. Đơn có bất kỳ vé USED nào thì không hoàn (BR-13); hoàn một phần không có chính sách.
