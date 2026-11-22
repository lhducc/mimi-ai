# Quy ước frontend MiMi

## Hướng phụ thuộc

`app → pages → features → shared`

- `app` khởi tạo ứng dụng và sau này lắp ghép route, provider, layout toàn cục.
- `pages` ghép các tính năng thành màn hình. Đặt logic nghiệp vụ trong feature tương ứng.
- `features` sở hữu UI, hook, kiểu dữ liệu và thao tác của từng chức năng.
- `shared` dùng cho thành phần có thể tái sử dụng giữa các chức năng; không import từ `features`, `pages` hay `app`.
- Các feature không import chi tiết nội bộ của nhau. Ghép chúng ở `pages` hoặc `app`, truyền dữ liệu qua props/callback khi cần.
- Alias `@/` trỏ đến `frontend/src/`.

## Tổ chức một tính năng

Tạo thư mục con khi có code thực sự, không dựng sẵn mọi tầng cho mỗi feature.

```text
features/cinema/
├── components/        # MovieCard.tsx, SeatMap.tsx, CSS module cùng component
├── hooks/             # Hook chỉ dùng trong cinema
├── types.ts           # Kiểu dữ liệu cinema
└── index.ts           # Export phần mà page cần dùng, thêm khi có nhu cầu
```

Đặt test cạnh phần code được kiểm tra khi có logic cần test. Không thêm kho test riêng cho các component chỉ hiển thị.

## Giai đoạn UI/UX

Tuân theo [định hướng custom brand identity của MiMi](design/brand-direction.md) và các ảnh mẫu người dùng đã cung cấp khi xây dựng giao diện.

- Component đặt tên PascalCase, hook bắt đầu bằng `use`, file tiện ích dùng camelCase.
- Dùng CSS Modules (`Component.module.css`) cho style cục bộ. CSS toàn cục chỉ chứa nền tảng chung và tokens.
- Bản prototype hiện có hệ style chung tại `src/app/styles/`, chia file theo khu vực sản phẩm (shell, home, cinema, voice, food, checkout, account, library) và nhóm điều khiển/form. `responsive.css` điều chỉnh breakpoint, `polish.css` chứa các chỉnh sửa sau visual QA. Component riêng phát sinh thêm nên dùng CSS Modules để giữ phạm vi nhỏ.
- Bắt đầu từ mobile theo ảnh mẫu. Responsive desktop dùng chung dữ liệu và component, điều chỉnh cách bố trí.
- Voice là một feature dùng xuyên màn hình; khi cần chia sẻ phiên voice, đặt provider tại `app`.
- Asset được import vào code đặt trong `shared/assets`; file cần URL cố định đặt trong `public`.
- Giữ ảnh tham khảo tại `docs/design/references`. Mascot/logo dùng trong ứng dụng đặt tại `shared/assets`.
- Danh mục asset người dùng cung cấp và quy tắc tạo ảnh bổ sung nằm tại [design/assets.md](design/assets.md).
- Dữ liệu demo đặt trong `mocks`, gắn kiểu dữ liệu của feature tương ứng. Có thể import trực tiếp khi phát triển UI; thay điểm cấp dữ liệu khi nối API.
- Mock cần có các kịch bản loading, empty, error, sold out và success khi dựng các màn hình liên quan.
- Khi tích hợp backend, đặt API của từng tính năng ngay trong feature; chỉ đưa cơ chế HTTP dùng chung vào `shared` nếu thực sự cần.

## PWA và thanh toán sau này

`src/pwa` sở hữu đăng ký service worker, không chứa phiên bản UI thứ hai. Manifest và worker được `vite-plugin-pwa` tạo khi build, icon tĩnh ở `public/icons`. Dev không bật worker. Production cache app shell và ảnh đã xem; cập nhật chờ cửa sổ cũ đóng. Xem [vòng đời PWA](pwa.md).

Định hướng checkout: điện thoại chuyển sang MoMo khi được hỗ trợ; desktop hiển thị QR. Backend xác minh kết quả thanh toán. Giai đoạn UI chỉ dùng trạng thái mô phỏng được ghi rõ, chưa thực hiện giao dịch thật.

## Kiểm tra trước khi chia sẻ

Chạy `npm run check`. Khi đã dựng UI, kiểm tra thêm trên kích thước điện thoại và desktop, bàn phím, focus, tương phản, safe area và trạng thái mic. Build thành công chưa chứng minh UI đã khớp ảnh mẫu hay hoạt động trên thiết bị thật.
