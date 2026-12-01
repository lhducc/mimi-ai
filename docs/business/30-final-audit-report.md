# 30 — Báo cáo audit tổng hợp

**Ngày:** 2026-11-27 · **Phạm vi:** `NEMA/`, `LUMIO/`, `LOTTE/` (backend + route frontend) · **Phương pháp:** chỉ đọc code, không sửa, không cài, **không chạy test**.

## Kết luận chính
1. **Lõi chống bán trùng ghế vững chắc ở cả ba**: unique index một phần ở DB, hết hạn giữ ghế đúng, callback MoMo có HMAC và idempotent, giá được snapshot, quyền sở hữu đơn kiểm tra đúng.
2. **Lỗ hổng lớn nhất là simulator thanh toán mở cho khách (F-001)**: ai đăng nhập cũng tự xác nhận được đơn, còn được cộng điểm (LUMIO/LOTTE). Chấp nhận được cho sandbox local; không chấp nhận được nếu deploy công khai.
3. **Race hoàn tiền ↔ soát vé (F-002)** cho phép hoàn 100% đơn đã có vé được soát; LUMIO còn xoá dấu vé đã soát.
4. **Voucher LOTTE (F-003)** chiếm lượt bằng đơn hết hạn và không trả lượt khi hoàn; **LUMIO** vượt được lượt/người khi thanh toán song song (F-006) và có thể tiêu điểm vượt giá trị đơn (F-005).
5. **Tiền đã về nhưng không có vé** vẫn có thể xảy ra (F-009, F-011) và **chưa có quy trình xử lý** (F-010). Sửa ở phiên trước đã giúp dữ liệu không sai, nhưng phần vận hành còn thiếu.
6. Vận hành rạp còn trống: huỷ suất + bồi hoàn, nhân viên theo chi nhánh, POS, ca thu ngân, CSKH (M29–M31, M34–M35).

## Chỉ mục phát hiện
| ID | Mức | Loại | Project | Tóm tắt | Chi tiết |
|---|---|---|---|---|---|
| F-001 | Critical (ngoài local) | Bug / Quyết định | cả 3 | Khách tự xác nhận đơn qua simulator | 23 |
| F-002 | High | Bug | cả 3 | Race hoàn ↔ soát vé | 23 |
| F-003 | High | Bug | LOTTE | Lượt voucher bị chiếm, không trả khi hoàn | 23 |
| F-004 | Medium | Quyết định | LOTTE | Không giới hạn lượt/người, % không trần | 19 |
| F-005 | Medium | Bug | LUMIO | Điểm vượt số phải trả | 23 |
| F-006 | Medium | Bug | LUMIO | Vượt lượt/người khi song song | 23 |
| F-007 | Low–Med | Bug | LUMIO | Voucher không kiểm lại khi thanh toán | 23 |
| F-008 | Medium | Bug | LUMIO | Loại vé không theo tuổi; soát vé sai trường | 23 |
| F-009 | Medium | Bug | cả 3 | Đổi đơn sau khi tạo MoMo → tiền về không có vé | 23 |
| F-010 | Medium | Thiếu yêu cầu | cả 3 | NOT_APPLIED không được xử lý | 23 |
| F-011 | Medium | Bug | cả 3 | `check` chỉ hỏi đơn MoMo mới nhất | 23 |
| F-012 | Medium | Thiếu yêu cầu | cả 3 | Tắt/ẩn tài nguyên đã bán vé không xử lý khách | 23 |
| F-013 | Low–Med | Thiếu yêu cầu | cả 3 | Soát vé không giới hạn thời điểm/rạp | 23 |
| F-014 | Medium | Thiếu yêu cầu | cả 3 | Nhân viên không theo chi nhánh | 23 |
| F-015 | Low | Nợ kỹ thuật | cả 3 | Ghi nhận hoàn không thống nhất | 23 |
| F-016 | Low | Quyết định | LUMIO, LOTTE | Thu hồi điểm kẹp ở 0 | 19 |
| F-017 | Low | Bug nhẹ | cả 3 | Idempotency-Key UI sinh mới mỗi lần bấm | 23 |
| F-018 | Low | Thiếu yêu cầu | cả 3 | Không quy tắc ghế đôi / ghế trống lẻ | 07 |
| F-019 | Low | Nợ kỹ thuật | cả 3 | Chồng lịch chỉ chặn ở ứng dụng; 15' cố định | 21 |
| F-020 | — | Thiếu yêu cầu | cả 3 | Không giá theo khung giờ/loại phòng | 19 |
| F-021 | Low | Quyết định | cả 3 | Phim ARCHIVED vẫn bán được suất tương lai; không kiểm tuổi khi đặt | 27 |
| F-022 | Medium | Thiếu yêu cầu | NEMA | Khách không tự hoàn vé được | 24 |

Phân loại riêng: lỗi xác nhận → `23`; thiếu yêu cầu → `24`; tuỳ chọn → `25`; nợ kỹ thuật → `26`; quyết định stakeholder → `27`.

## Những gì chưa làm / giới hạn
- Không chạy test, không tái hiện lỗi trên runtime; độ tin cậy dựa trên suy luận từ code (đa số "Cao").
- Chưa đọc chi tiết component frontend và các file test hiện có, nên một số hành vi UI ghi UNKNOWN (ví dụ UI có chặn sửa giỏ khi đang thanh toán MoMo không).
- Danh sách 30 tên file và 37 module (M02–M36) là **suy luận** vì danh sách gốc của người dùng không được chuyển tới; cần đối chiếu và đổi tên/ánh xạ nếu khác.
- Không cài Playwright hay skill bên ngoài nào.

## Bước tiếp theo đề xuất
Duyệt Đợt 1 trong `29-remediation-plan.md` (F-001, F-002, F-003, F-009, F-011), trả lời SD-01, SD-07, SD-08, SD-10, SD-11 trong `27-stakeholder-decisions.md`.
