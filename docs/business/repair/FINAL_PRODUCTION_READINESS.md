# Mức sẵn sàng production: CHƯA
Suite backend cuối: không có test lỗi.

Đạt: mọi lỗi nghiêm trọng đã tái hiện đều sửa và có hồi quy; không còn vi phạm BR-04, bán trùng, trả trùng, tổng âm đã biết.

Còn chặn:
1. Các quyết định trong POLICY_DECISIONS_REQUIRED.md, nhất là F-014 (chi nhánh), F-008 (độ tuổi), F-012 (huỷ suất).
2. Hoàn tiền MoMo thật chưa có; đối soát chỉ ghi sổ.
3. Ghi công OpenStreetMap bị ẩn ở cả 3 rạp (`index.css`): vi phạm điều kiện sử dụng bản đồ, cần khôi phục.
4. V20 chưa chạy trên bản sao DB thật.
5. Khoá MoMo test mặc định nằm trong code (endpoint đã kiểm theo host).
6. Mã nguồn 3 rạp chưa được commit, đang có nhiều tác nhân sửa cùng lúc.
