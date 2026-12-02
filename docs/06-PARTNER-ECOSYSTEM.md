# 06. Sandbox và tích hợp dịch vụ

## Vì sao có sandbox?

Nhóm cần API/nghiệp vụ để phát triển trải nghiệm mà không phụ thuộc quyền truy cập API đối tác chính thức. Sandbox cho phép kiểm quy tắc, trạng thái và lỗi trong môi trường do nhóm kiểm soát.

| Service | Phạm vi | Nguồn |
| --- | --- | --- |
| Cinestar/CGV/Lotte | Catalog, lịch, ghế, bắp nước và nghiệp vụ sandbox | [cinema](../cinema/README.md) |
| Highlands Coffee | Sandbox đồ uống, đơn/thanh toán mô phỏng | [highland](../highland/README.md) |
| FUTA | Vé xe, chỗ ngồi, vận hành mô phỏng | [futa-bus](../futa-bus/README.md) |

Sandbox không chứa agent AI của MiMi. Mỗi service sở hữu backend/frontend/dependencies và contract riêng.

## Đã nối ở đâu?

MiMi đọc catalog/lịch/ghế cinema qua HTTP. Gateway giữ ghế Cinestar local có opt-in/xác nhận chủ động; đã kiểm riêng trùng ghế, hủy, hết hạn. Không suy rộng sang CGV/Lotte hoặc rạp thật.

Nhóm thống nhất dùng tên **Highlands Coffee** cho sandbox đồ uống và giữ thư mục `highland/`; phần đổi tên trong service do thành viên phụ trách cập nhật. Contract/danh mục cần được đối chiếu khi tích hợp. FUTA/Highlands chưa có bằng chứng end-to-end MiMi trong các lượt cinema.

## Hướng mở rộng

Tích hợp hệ sinh thái MoMo cần API, định danh, ủy quyền và vận hành phù hợp. Sandbox giúp thử tương tác; không chứng minh đã hợp tác/tương thích MoMo hoặc MoNi.

## Nguồn

- [Adapter backend](../mimi-ai/backend/mimi/partner_cinema.py), [frontend](../mimi-ai/frontend/src/features/cinema/cinemaPartnerApi.ts).
- [Gateway giữ ghế](../mimi-ai/backend/mimi/cinema_holds.py).
- [Dữ liệu cinema](../cinema/seed-data/README.md), [đặc tả](../cinema/docs/business).
- [Contract Highlands Coffee](../highland/docs/mimi-integration.md), [FUTA](../futa-bus/docs/MIMI-API.md).
- [Khai báo nguồn](../THIRD_PARTY_NOTICES.md).

[Về mục lục](README.md)
