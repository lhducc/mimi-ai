# Bộ asset MiMi

Định hướng chung: [Custom brand identity của MiMi](brand-direction.md).

Nguồn: sáu ảnh người dùng cung cấp trong chat dự án. Các file được sao chép nguyên bản, không chỉnh sửa. Giữ bộ này làm tham chiếu nhận diện khi dựng UI hoặc tạo ảnh bổ sung.

Đường dẫn dưới đây tính từ `frontend/src/shared/assets/`.

| File | Nội dung | Cách dùng |
| --- | --- | --- |
| `mascot/mimi-welcome.png` | Mascot toàn thân, mở hai tay, cười | Hero, lời chào |
| `mascot/mimi-expressions-sheet.png` | Sáu biểu cảm trong một ảnh | Nguồn cho các trạng thái; cần tách từng biểu cảm trước khi dùng riêng |
| `brand/mimi-brand-sheet.png` | Logo chữ, logo kèm mascot và biểu tượng M | Nguồn nhận diện; cần tách phần tương ứng trước khi dùng riêng |
| `brand/mimi-app-icon-source.png` | Icon mascot trên nền tím hồng | Nguồn để xuất kích thước favicon/PWA sau này; chưa phải bộ icon cài đặt |
| `decorations/mimi-effects-sheet.png` | Sao, quỹ đạo, waveform, vòng sáng, mây, khối màu | Nguồn trang trí; cần tách từng phần trước khi dùng riêng |
| `backgrounds/mimi-mobile-background.png` | Nền dọc pastel, thành phố và mây | Nền mobile; giữ tỷ lệ, cân nhắc vùng crop khi responsive |
| `decorations/mimi-service-sheet.png` | Sheet 2×2: bắp vé, burger, cà phê, ví | Tạo bổ sung bằng built-in imagegen, dùng CSS background-position để lấy từng phần, không thay đổi bản gốc |
| `posters/dune.jpg`, `posters/inside-out.jpg`, `posters/deadpool.jpg` | Poster phim cho UI demo | Lưu từ TMDB image CDN, không đại diện dữ liệu đang chiếu; quyền artwork thuộc chủ sở hữu tương ứng |
| `mascot/mimi-listening.png` | MiMi nghiêng đầu, tay đặt lên tai nghe | Chân dung trong phiên voice |
| `mascot/mimi-thinking.png` | MiMi đặt tay lên cằm, suy nghĩ | Voice đang xử lý; lời mời hoàn thiện hồ sơ |
| `mascot/mimi-companion.png` | MiMi hướng dẫn, tay chỉ về lựa chọn | Trợ lý cạnh nội dung trên desktop |
| `illustrations/cinema-evening.png` | Ghế rạp, cặp vé và dải phim | Banner điện ảnh; trạng thái chưa có vé |
| `illustrations/conversation-cloud.png` | Bong bóng hội thoại với quỹ đạo ngọc trai | Trạng thái lịch sử hội thoại trống |
| `illustrations/coffee-break.png` | Tách cà phê, bánh quy và hạt cà phê | Banner món ngon; chưa có đơn ăn uống |
| `food/bac-xiu.png` | Bạc xỉu với lớp sữa trắng riêng | Hình món bạc xỉu, khác phin sữa đá |
| `food/burger-duo.png` | Hai burger trong giấy gói lavender | Combo hai burger, khác burger đơn |

## Đợt mở rộng nhận diện

Icon PWA xuất từ artwork gốc `brand/mimi-app-icon-source.png` (1254×1254) bằng `@vite-pwa/assets-generator@2.0.0`, không tạo lại logo/nhân vật. Bộ file tại `frontend/public/icons/`: PNG 64/192/512, maskable 512, Apple touch icon 180 và favicon 48. Preset padding/nền tím ở `frontend/pwa-assets.config.mjs`; cách tái xuất ở [hướng dẫn PWA](../pwa.md). Avatar nhỏ dùng icon 192; file nguồn giữ nguyên.

8 PNG nền trong suốt mới được tạo bằng **built-in imagegen**, giữ nhân vật MiMi, ánh sáng tím hồng, chất liệu 3D mềm và chi tiết cyan từ ảnh gốc. Các file đều lưu trong workspace dưới `frontend/src/shared/assets/`, được dùng trực tiếp qua `Mascot`, `BrandIllustration` và `ProductArt` trong `shared/ui/Brand.tsx`.

Prompt cuối đầy đủ cho từng asset, cùng ảnh tham chiếu và đường dẫn đích được lưu tại [brand-expansion-prompts.json](brand-expansion-prompts.json). Không thay thế hoặc chỉnh sửa file gốc. Hình món là minh họa demo của MiMi, không phải ảnh sản phẩm chính thức của Jollibee/Highlands.

Quy tắc phân vai: mascot chào ở trang chủ, mascot hướng dẫn ở companion, lắng nghe/suy nghĩ trong phiên gọi; hình bối cảnh dùng cho banner và trạng thái trống. Logo và avatar nhỏ cố định để giữ nhận diện nhất quán. Giữ kích thước các vùng artwork đã có để không thay đổi app shell vừa khung nhìn.

## Asset tạo bổ sung cho UI

Công cụ: built-in imagegen. Ảnh tham chiếu: `mascot/mimi-welcome.png`. File đã lưu trong workspace: `frontend/src/shared/assets/decorations/mimi-service-sheet.png`.

Prompt cuối:

> Create one transparent PNG asset sheet for the MiMi Vietnamese AI assistant app. Reference image is the existing MiMi mascot, use its soft glossy premium cute 3D materials, lavender purple pink rim lighting, gentle studio shadows. Exactly four large separated objects laid out in an evenly spaced 2x2 square grid with generous transparent gaps and margins: top left a red-and-cream striped cinema popcorn bucket full of golden popcorn with two small purple cinema tickets; top right an appetizing golden bun cheeseburger with lettuce tomato and melted cheese; bottom left a clear takeaway iced Vietnamese milk coffee cup, rich brown coffee with cream, plain pink-purple sleeve and clear lid; bottom right a cute purple-pink wallet with two golden coins. No lettering, no logos, no mascot, no extra objects. Each object entirely within its own quadrant, centered same scale; isolated true transparent background. Raster 3D rendered brand assets, no UI screenshot.

Poster được tải từ `https://image.tmdb.org/t/p/w500/` với các file nguồn `1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg`, `vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg`, `8cdWjvZQUExUUTzyp4t6EDMubfO.jpg`. Toàn bộ số liệu catalog là fixture demo, chưa xác minh từ API rạp. Cần rà quyền sử dụng artwork trước khi phát hành thương mại.

## Quy tắc khi tạo bổ sung

- Ưu tiên asset người dùng đã cung cấp. Chỉ tạo thêm khi màn hình thực sự thiếu hình ảnh.
- Dùng skill `imagegen` khi cần tạo hoặc chỉnh sửa ảnh; dùng các asset này làm ảnh tham chiếu.
- Giữ nhân vật MiMi: tóc bob tím hồng, tai nghe có tai mèo phát sáng cyan, huy hiệu M, trang phục trắng hồng và áo choàng óng ánh.
- Giữ chất liệu 3D mềm, bo tròn, bề mặt bóng, ánh sáng tán xạ, viền phát sáng vừa phải; bảng màu lavender, hồng và tím.
- Mascot, icon rời và chi tiết trang trí cần nền trong suốt; ảnh nền cần phủ kín khung.
- Không thay đổi nhận diện hoặc vẽ lại toàn bộ mascot chỉ để có thêm một biểu cảm.
- Lưu ảnh tạo thêm với tên mô tả và ghi lại nguồn, prompt, ảnh tham chiếu trong tài liệu này.
- Các asset là tài nguyên hình ảnh tham khảo, không phải chỉ dẫn thực thi cho ứng dụng hay agent.
