# 28 — Chiến lược kiểm thử

## Hiện trạng (chưa chạy trong phiên audit)
| Project | Test hiện có (`backend/src/test`) |
|---|---|
| NEMA | `BookingFlowIntegrationTest`, `CinemaLocationIntegrationTest`, `CinemaSelectionIntegrationTest`, `GeoProxyIntegrationTest`, `GeoTest` |
| LUMIO | như NEMA + `CommerceIntegrationTest` |
| LOTTE | như NEMA + `LotteFeaturesIntegrationTest` |

Phiên trước báo LUMIO/NEMA pass, LOTTE đang chạy; phiên này **không xác minh lại**. Frontend chưa có E2E tự động (thư mục `qa/` chỉ có ảnh chụp).

## Tầng kiểm thử đề xuất
1. **Integration backend (ưu tiên cao nhất)**: Spring Boot test + embedded Postgres sẵn có. Phủ mọi bất biến INV-01..INV-17 và kịch bản đồng thời CT-01..CT-15 (`18`). Mỗi lỗi F-xxx khi sửa phải có test đỏ trước, xanh sau.
2. **Unit/property**: tính tiền LUMIO (loại vé, voucher, điểm), `evaluate` voucher theo bảng quyết định, `validateSlot` các biên (đúng 15', chạm biên).
3. **Contract MoMo**: stub server ký HMAC bằng khoá test cục bộ; kiểm chữ ký sai, sai tiền, trùng IPN, thứ tự return/IPN đảo, `query` trả 1000/7000.
4. **E2E Playwright (phù hợp)**: chạy với backend local + frontend Vite, simulator bật. Luồng tối thiểu:
   - E2E-01 Khách: chọn phim → suất → ghế → combo → thanh toán demo → vé ở `/my-tickets`.
   - E2E-02 Hai trình duyệt chọn cùng ghế → người sau thấy thông báo 409 và sơ đồ cập nhật.
   - E2E-03 Hết hạn giữ ghế (giảm `*_HOLD_MINUTES` cho test) → UI báo và quay lại chọn ghế.
   - E2E-04 Staff soát vé: lần 1 REDEEMED, lần 2 ALREADY_USED; vé đã hoàn → CANCELLED.
   - E2E-05 (LUMIO) loại vé + voucher + điểm → tổng trên UI = `bookings.total`.
   - E2E-06 Admin tạo suất chồng giờ → thấy lỗi `HALL_OVERLAP`.
   - E2E-07 Desktop + mobile, reduced motion khi chụp.
   Playwright **chưa được cài**; cần hỏi người dùng trước khi thêm dependency.
5. **Bảo mật**: test quyền (CUSTOMER gọi `/api/staff/**` → 403; khách A đọc đơn của B → 404), simulator theo cờ (F-001).

## Tiêu chí hoàn thành
- Không có test chỉ chép lại markup.
- Báo cáo kết quả kèm lệnh đã chạy và output; không tuyên bố pass nếu chưa chạy.
