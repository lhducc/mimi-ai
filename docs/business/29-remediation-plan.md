# 29 — Kế hoạch khắc phục ưu tiên

Chưa sửa gì; mọi mục cần người dùng duyệt trước. Ước lượng là kích cỡ tương đối (S ≤ ½ ngày, M ≤ 2 ngày, L > 2 ngày).

## Đợt 1 — Toàn vẹn tiền và vé (làm trước)
| # | Mục | Project | Cỡ | Phụ thuộc |
|---|---|---|---|---|
| 1 | F-001: cờ cấu hình cho simulator, mặc định tắt ngoài local; UI ẩn nút | cả 3 | S | SD-01 |
| 2 | F-002: khoá booking trong `redeem` (hoặc khoá tickets trong refund); LUMIO lọc `status='VALID'` | cả 3 | S | — |
| 3 | F-003: LOTTE ghi lượt voucher lúc SUCCESS, trả lượt khi hoàn; migration dọn redemption của đơn EXPIRED/CANCELLED | LOTTE | M | — |
| 4 | F-009: chặn sửa giỏ/giữ ghế mới khi có đơn MoMo CREATED còn hiệu lực | cả 3 | S | — |
| 5 | F-011: `check` hỏi mọi đơn CREATED; job đối soát định kỳ | cả 3 | M | — |

## Đợt 2 — Khuyến mãi và điểm
| 6 | F-005: kẹp điểm trong `recompute` | LUMIO | S | — |
| 7 | F-006, F-007: kiểm lượt/người và hiệu lực voucher trong `onConfirmed` | LUMIO | S | — |
| 8 | F-008: trả `ticket_type` + `requires_id` cho soát vé; chặn loại vé theo phân loại phim | LUMIO | S | SD-08 |
| 9 | F-004: giới hạn lượt/người, trần % | LOTTE | S | SD-07 |

## Đợt 3 — Vận hành
| 10 | F-010 + MR-01/02: màn "Thanh toán cần xử lý", hoàn qua MoMo test | cả 3 | L | — |
| 11 | F-012 + MR-03: luồng huỷ suất chiếu kèm hoàn hàng loạt; chặn tắt ghế/phòng đã bán | cả 3 | L | SD-10 |
| 12 | F-014 + MR-05: nhân viên theo chi nhánh; F-013 khung giờ soát | cả 3 | M | SD-11 |
| 13 | F-022: NEMA cho khách tự hoàn | NEMA | S | SD-02 |

## Đợt 4 — Nợ kỹ thuật
F-015 chuẩn hoá ghi nhận hoàn; DB-01 ràng buộc chồng lịch; TD-03 cấu hình chính sách; TD-01 quyết định gộp lõi chung.

Mỗi mục: test tái hiện đỏ trước → sửa → chạy toàn bộ test project đó → ghi kết quả.
