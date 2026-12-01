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

## Đợt mở rộng nhận diện

Icon PWA v2 xuất xác định từ artwork gốc `brand/mimi-app-icon-source.png` (1254×1254), không tạo lại logo/nhân vật. Bộ file tại `frontend/public/icons/`: PNG 64/192/512, maskable 512, Apple icon 180 đầy tile, bỏ padding tím bổ sung. Favicon crop gần mặt/tai nghe, ICO 16/32/48/64 và PNG 16/32. Script tái xuất: `frontend/scripts/export_icons.py` (Pillow), thay preset pwa-assets.config.mjs cũ; xem [hướng dẫn PWA](../pwa.md). Avatar dùng icon 192; file nguồn giữ nguyên. Preview mô phỏng: `artifacts/ui/pwa-icons-v2-preview.png`.

Đợt mở rộng ban đầu tạo 8 PNG nền trong suốt bằng **built-in imagegen**, giữ nhân vật MiMi, ánh sáng tím hồng, chất liệu 3D mềm và chi tiết cyan từ ảnh gốc. Các file còn dùng được lưu trong workspace dưới `frontend/src/shared/assets/`, được dùng trực tiếp qua `Mascot`, `BrandIllustration` và `ProductArt` trong `shared/ui/Brand.tsx`.

Prompt cuối đầy đủ cho từng asset, cùng ảnh tham chiếu và đường dẫn đích được lưu tại [brand-expansion-prompts.json](brand-expansion-prompts.json). Không thay thế hoặc chỉnh sửa file gốc. Hình món là minh họa demo của MiMi, không phải ảnh sản phẩm chính thức của Jollibee/Highlands.

Quy tắc phân vai: mascot chào ở trang chủ, mascot hướng dẫn ở companion, lắng nghe/suy nghĩ trong phiên gọi; hình bối cảnh dùng cho banner và trạng thái trống. Logo và avatar nhỏ cố định để giữ nhận diện nhất quán. Giữ kích thước các vùng artwork đã có để không thay đổi app shell vừa khung nhìn.

## Asset tạo bổ sung cho UI

Công cụ: built-in imagegen. Ảnh tham chiếu: `mascot/mimi-welcome.png`. File đã lưu trong workspace: `frontend/src/shared/assets/decorations/mimi-service-sheet.png`.

Prompt cuối:

> Create one transparent PNG asset sheet for the MiMi Vietnamese AI assistant app. Reference image is the existing MiMi mascot, use its soft glossy premium cute 3D materials, lavender purple pink rim lighting, gentle studio shadows. Exactly four large separated objects laid out in an evenly spaced 2x2 square grid with generous transparent gaps and margins: top left a red-and-cream striped cinema popcorn bucket full of golden popcorn with two small purple cinema tickets; top right an appetizing golden bun cheeseburger with lettuce tomato and melted cheese; bottom left a clear takeaway iced Vietnamese milk coffee cup, rich brown coffee with cream, plain pink-purple sleeve and clear lid; bottom right a cute purple-pink wallet with two golden coins. No lettering, no logos, no mascot, no extra objects. Each object entirely within its own quadrant, centered same scale; isolated true transparent background. Raster 3D rendered brand assets, no UI screenshot.

Poster được tải từ `https://image.tmdb.org/t/p/w500/` với các file nguồn `1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg`, `vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg`, `8cdWjvZQUExUUTzyp4t6EDMubfO.jpg`. Toàn bộ số liệu catalog là fixture demo, chưa xác minh từ API rạp. Cần rà quyền sử dụng artwork trước khi phát hành thương mại.

## Quy tắc khi tạo bổ sung

### Bộ mascot Voice/Calling v1 — lịch sử (2026-11-23)

Bộ cũ tạo bằng **built-in imagegen**, 5 PNG RGBA 1254×1254 nền trong suốt, trước đây lưu tại `frontend/src/shared/assets/mascot/voice/`. Các ảnh gốc và các pose dùng ở màn khác được giữ nguyên.

| File | Vai trò |
| --- | --- |
| `mimi-call-idle.png` | Mặc định: nhìn người dùng, cười nhẹ, hai tay đặt thấp |
| `mimi-call-listening.png` | Nghe: nghiêng đầu nhẹ, tay vẫn thả tự nhiên |
| `mimi-call-thinking.png` | Xử lý: nhìn lên, chạm nhẹ tay dưới cằm |
| `mimi-call-suggesting.png` | Gợi ý: mở nhẹ bàn tay về phía phải, hướng đến workspace |
| `mimi-call-waiting.png` | Chờ lựa chọn/xác nhận: tay đặt phía trước, ánh mắt nhẹ về lựa chọn |

Ảnh neutral được tạo với tham chiếu `mascot/mimi-listening.png` và `mascot/mimi-companion.png`; bốn ảnh còn lại tham chiếu neutral mới để giữ góc máy, tỷ lệ và chất liệu đồng nhất. Prompt đầy đủ, công cụ và đường dẫn trong [voice-asset-prompts.json](voice-asset-prompts.json). Preview cả bộ: `artifacts/ui/voice-call-assets-preview.png`.

Trong Voice, thứ tự ưu tiên là xử lý → mic mô phỏng đang nghe → trạng thái tác vụ: màn đầu neutral, gợi ý phim dùng bàn tay mở, các bước lựa chọn/xem lại dùng waiting. Mic bật không còn bị pose gợi ý thay thế. Đây là ảnh tĩnh đổi theo trạng thái demo, chưa phải animation hoặc lip-sync. Không dùng lại pose chỉ tay cho mọi trạng thái cuộc gọi.

- Ưu tiên asset người dùng đã cung cấp. Chỉ tạo thêm khi màn hình thực sự thiếu hình ảnh.
- Dùng skill `imagegen` khi cần tạo hoặc chỉnh sửa ảnh; dùng các asset này làm ảnh tham chiếu.
- Giữ nhân vật MiMi: tóc bob tím hồng, tai nghe có tai mèo phát sáng cyan, huy hiệu M, trang phục trắng hồng và áo choàng óng ánh.
- Giữ chất liệu 3D mềm, bo tròn, bề mặt bóng, ánh sáng tán xạ, viền phát sáng vừa phải; bảng màu lavender, hồng và tím.
- Mascot, icon rời và chi tiết trang trí cần nền trong suốt; ảnh nền cần phủ kín khung.
- Không thay đổi nhận diện hoặc vẽ lại toàn bộ mascot chỉ để có thêm một biểu cảm.
- Lưu ảnh tạo thêm với tên mô tả và ghi lại nguồn, prompt, ảnh tham chiếu trong tài liệu này.
- Các asset là tài nguyên hình ảnh tham khảo, không phải chỉ dẫn thực thi cho ứng dụng hay agent.

### Voice/Calling v2 — vui vẻ và nhiều năng lượng hơn (2026-11-23)

Bộ v2 (trước khi đổi sang v3) gồm 5 file `mascot/voice/mimi-call-{idle,listening,thinking,suggesting,waiting}-v2.png`. Tạo bằng built-in imagegen theo ảnh sheet 6 biểu cảm người dùng gửi; bản tham chiếu được giữ tại `docs/design/references/voice-energy-reference.png`. Prompt đầy đủ: [voice-asset-v2-prompts.json](voice-asset-v2-prompts.json). Bộ v1/v2 đã được xóa trong đợt dọn dự án sau khi người dùng duyệt v3; giữ prompt và ảnh tham chiếu làm lịch sử thiết kế.

Cả bộ là PNG RGBA 1254×1254 nền trong suốt. Dáng toàn thân bay nhẹ, thân nghiêng, chân co tự nhiên và cape phía trái; giữ tóc/tai nghe/cyan/M/trang phục đúng nhận diện. Idle chào vui, listening chăm chú cười thân thiện, thinking tò mò, suggesting mở tay về workspace phía phải, waiting cười mong đợi với tay mở thấp. Không thêm dấu câu hoặc phụ kiện rời. Tỷ lệ khung vuông chung, vẫn là ảnh tĩnh theo trạng thái demo.

Preview: `artifacts/ui/voice-call-v2-assets-preview.png`. Bản v2 thay hướng chân dung chính diện khép tay của bộ trước theo feedback mới nhất; không coi sự nhất quán khung hình là lý do làm các pose cứng hoặc mất năng lượng.

### Voice/Calling v3 — mascot nửa người và card tím mobile (2026-11-23)

Theo lựa chọn mới nhất của người dùng, bộ đang dùng là `mascot/voice/mimi-call-{idle,listening,thinking,suggesting,waiting}-v3.png`: PNG RGBA 1254×1254 nền trong suốt, được tạo bằng built-in imagegen. Tham chiếu nhân vật `mascot/mimi-listening.png` và card mobile người dùng chọn, lưu tại `docs/design/references/voice-mobile-card-approved.png`. Prompt đầy đủ: [voice-asset-v3-prompts.json](voice-asset-v3-prompts.json).

Khung nửa người, mặt lớn, đầu nghiêng tự nhiên, biểu cảm vui vẻ; các pose chào/nghe/nghĩ/gợi ý/chờ phân biệt bằng mắt, miệng và cử chỉ tay. Không trở lại dáng chính diện khép tay cứng của v1 và không dùng toàn thân v2 trong Calling nữa. Bộ v1/v2 đã được xóa sau khi người dùng duyệt v3; prompt và ảnh tham chiếu vẫn được giữ.

Web dùng các pose v3 trong khung hiện có. Mobile khôi phục card tím gradient/viền trắng, mascot nửa người lớn trong vòng sáng bên trái, trạng thái pill ở trên, lời mời hoặc nội dung thu nhận và nút mic/kết thúc bên phải. Không khôi phục luồng chat cũ: workspace tác vụ động bên dưới vẫn giữ nguyên. Preview assets: `artifacts/ui/voice-call-v3-assets-preview.png`; ảnh app: `voice-call-v3-idle-desktop.png`, `voice-call-v3-suggesting-mobile.png`.

### Icon module Jollibee và Highlands (2026-11-23)

Hai PNG trong suốt tạo bằng built-in imagegen theo logo trong ảnh hệ sinh thái người dùng cung cấp: `frontend/src/shared/assets/partners/jollibee-module.png` và `highlands-module.png`. Giữ đỏ/trắng và dấu hiệu nhận diện thương hiệu; thêm vật liệu 3D mềm, viền lavender để phù hợp UI MiMi. Artwork là bản minh họa cho concept/demo, không phải bộ logo chính thức do hai thương hiệu cung cấp. Không biểu thị đã tích hợp/hợp tác chính thức.

Tham chiếu lưu ở `docs/design/references/partner-ecosystem-reference.png`, prompt cuối ở [partner-module-prompts.json](partner-module-prompts.json). Home dùng hai icon qua ProductArt; Jollibee dùng lại trong màn đang phát triển, Highlands dùng trong banner menu. File logo MiMi và các asset món cũ được giữ nguyên. Phạm vi sản phẩm: [partner-modules.md](../partner-modules.md).

### Dọn tài nguyên sau khi duyệt UI (2026-11-23)

Đã bỏ 10 PNG Calling v1/v2 và `food/burger-duo.png` vì không còn được dùng. Calling chỉ dùng 5 pose v3. Prompt cũ giữ làm lịch sử tạo ảnh; các sheet gốc, nguồn icon và ảnh tham chiếu vẫn cần cho nhận diện/tái xuất, không xem là file thừa chỉ vì không được import vào app.


### Product showcase từ giao diện thật — 23/11/2026

Sáu WebP tại `frontend/public/showcase/`: `home-desktop` (1440×1000), `home-mobile` (390×844), `voice` (1440×1000), `cinema`, `jollibee`, `highlands` (1100×850). Tổng khoảng 650 KB. Nguồn là screenshot các route thật của code hiện tại; không dùng imagegen và không có prompt tạo ảnh. Dùng UI/artwork đã có, không thiết kế lại mascot hay chế màn Jollibee chưa tồn tại.

Tái xuất: chạy Vite rồi đặt `MIMI_CAPTURE_URL` và chạy `node frontend/scripts/capture-landing.mjs`. Script dùng Playwright Chrome, reduced motion, chờ font/ảnh; Pillow xuất WebP quality90, PNG nguồn lưu trong `artifacts/showcase/` (gitignored). Ảnh cài sẵn là asset landing, không phải iframe hoặc phiên đăng nhập sống. Khi UI đổi cần chạy lại script.

### Làm mới showcase sau rà soát copy — 24/11/2026

Chụp lại sáu ảnh home-desktop/home-mobile/cinema/highlands/jollibee/voice trong public/showcase từ giao diện thật sau khi bỏ lời dẫn thừa. Script capture-landing.mjs cập nhật Calling: Tìm ghế cho nhóm → rạp → phim → lịch chiếu. Không tạo/sửa artwork mascot hay đối tác; nguồn PNG tại artifacts/showcase. Giữ kích thước xuất cũ và WebP quality90.

### Danh mục dịch vụ Plan 2 — 24/11/2026

Bổ sung 11 PNG RGBA nền trong suốt bằng **built-in imagegen**, lưu tại `frontend/src/shared/assets/services/`: travel, flight, train, bus, metro, hotel, vietlott, lottery, google-play, app-store, starbucks. Không thay artwork gốc; vé phim dùng lại popcorn từ sheet MiMi, Jollibee/Highlands giữ icon đã duyệt. Tham chiếu chất liệu là `partners/highlands-module.png`; ảnh thứ tự/dấu hiệu dịch vụ do người dùng cung cấp được giữ tại `docs/design/references/services-plan2-reference.png`. Prompt cuối từng ảnh: [service-module-prompts.json](service-module-prompts.json).

Icon có màu đối tượng/thương hiệu quen thuộc, chất liệu bóng 3D mềm và viền lavender nhẹ; là artwork concept/demo, không phải logo chính thức hoặc bằng chứng được đối tác cấp quyền/tích hợp. Nguồn là brief/ảnh người dùng và asset MiMi đã có; chưa có xác nhận quyền nhãn hiệu từ các chủ sở hữu. README khai báo phạm vi và tình trạng quyền để rà trước phát hành. Không đưa dữ liệu khách hàng hoặc thông tin thanh toán thật vào các asset.

Home dùng icon đủ màu cho bốn dịch vụ ưu tiên sandbox; mười dịch vụ còn lại chỉ giảm độ nổi của hình, không làm mờ tên hoặc nhãn trạng thái. Chưa dựng backend/sandbox trong đợt này.

Bản runtime của 11 icon là WebP RGBA 256×256 cùng thư mục (tổng 157.056 byte, khoảng153KB). Chỉ resize/encode bằng Pillow để tải nhanh ở kích thước hiển thị58–72px; giữ PNG gốc làm nguồn tái xuất, không đổi artwork bằng công cụ hậu kỳ. Metadata xuất trong file prompt. Hai ảnh showcase home-desktop/home-mobile được chụp lại từ UI thật; script hỗ trợ MIMI_CAPTURE_ONLY và tải ảnh lazy trước khi chụp.

### Chốt bộ dịch vụ và PWA — 24/11/2026

Đã dọn106 PNG QA sau khi người dùng chốt final. Giữ11 PNG nguồn của icon dịch vụ và WebP runtime, prompt và các ảnh tham chiếu đã duyệt. Đây là nguồn phục vụ tái xuất, không xóa như ảnh QA. Xem ui-review.md cho phạm vi rà code và kiểm tra phát hành.

### Home/companion — thử hướng đổi vai artwork 24/11/2026

HomeHero dùng lại mascot/mimi-companion.png (pose chỉ tay về cụm chữ bên trái); VoiceCompanion dùng mascot/mimi-welcome.png (pose bay/tay mở). Các màn Calling/onboarding/landing giữ pose riêng như trước. Props Home dùng popcorn/coffee của mimi-service-sheet.png và icon UI microphone; không có ảnh tạo mới hoặc prompt imagegen mới. Cụm props là trang trí aria-hidden, không giả làm nút dịch vụ. Home desktop/mobile và các showcase có companion được chụp lại từ UI thật; đây là ảnh runtime, không phải ảnh AI chế giao diện.

### Bộ orbit3D Home — 24/11/2026

Tạo5 PNG RGBA bằng **built-in imagegen**: mic, ticket, popcorn, coffee, food, lưu tại `frontend/src/shared/assets/decorations/orbit/`. Tham chiếu phong cách là `mascot/mimi-companion.png`: chất liệu3D mềm bóng, lavender/hồng/tím, điểm cyan; đồ ăn giữ màu vàng/nâu tự nhiên. Không tạo lại mascot. Prompt chính xác từng ảnh, đường dẫn nguồn/runtime và công cụ tại [hero-orbit-prompts.json](hero-orbit-prompts.json). Mic có dấu hiệu M theo nhận diện MiMi; các icon còn lại không có logo đối tác.

Giữ PNG gốc; runtime xuất WebP RGBA256×256 bằng Pillow (LANCZOS, quality90, method6), tổng57.774byte (khoảng56KB), alpha được giữ. Đây chỉ là xuất kích thước/định dạng, không vẽ lại asset bằng công cụ hậu kỳ. Thay props tạm popcorn/coffee từ sheet và mic SVG ở Home bằng cả5 ảnh riêng cùng phong cách; các nơi khác vẫn dùng sheet cũ. Chụp lại2 showcase Home từ UI thật với reduced motion.


### Minh họa xe khách — 30/11/2026

`frontend/src/shared/assets/illustrations/intercity-coach.png`: xe khách cam nền trong suốt, tạo bằng built-in imagegen theo yêu cầu người dùng. Dùng thumbnail trong card chuyến xe. Là minh họa loại dịch vụ, không phải ảnh đội xe/loại ghế thực tế của FUTA; không có logo, thông số tiện ích hay tuyên bố đối tác. Không dùng các ảnh quảng cáo/sự kiện đã xem thử từ website FUTA.

Prompt:

> Create a single polished app UI asset: one modern Vietnamese intercity sleeper coach, warm orange body, ivory lower trim, dark plum tinted windows, soft rounded but convincingly proportioned long coach body, three-quarter front side view facing left, full vehicle visible and centered with modest transparent margin. Premium soft glossy 3D illustration for MiMi lavender and pink travel app, restrained lavender studio rim lighting, readable silhouette even in a 96px thumbnail. True transparent background, only delicate grounding shadow. No lettering, no logos, no text, no people, no scenery, no advertising, no poster or UI. Generic coach illustration, not a photo or representation of a specific operator's actual fleet.


## Landing: wallpaper gốc và lời chào signature — 01/12/2026

- Wallpaper render trực tiếp từ Brand/Mascot + CSS của landing: desktop dùng mimi-thinking.png, mobile dùng mimi-listening.png. Không dùng các ảnh toàn thân đã sinh thử bằng imagegen vì sai thiết kế nhân vật theo feedback mới nhất. Không có asset bitmap mới từ imagegen được gắn runtime trong đợt này.
- File xuất PNG dùng cho tài liệu/video: artifacts/exports/landing/mimi-wallpaper-desktop.png (1600×1000), mimi-wallpaper-mobile.png (720×1440); tái tạo bằng export-wallpapers.mjs trong cùng thư mục, chờ decode toàn bộ ảnh trước khi chụp.
- Audio runtime: frontend/public/audio/mimi-hello.wav, 48kHz mono PCM, 2,32 giây. Lời hiện hành: “Hôm nay MiMi có thể giúp gì cho bạn?”; bỏ “Xin chàooo” theo feedback người dùng. URL audio có version v=2 để tránh phát bản cũ từ cache Sinh offline bằng SpeechSynthesizer d3 và reference MiMi hiện có của backend; không gọi LLM/API trả phí, không chứa dữ liệu cá nhân. Chỉ phát sau khi bấm mascot, có dừng/kết thúc và dừng khi rời landing. Hover không tự phát. Đây là lời chào thu sẵn, không giả hội thoại live.


### Cập nhật lời nghe thử random — 01/12/2026

Đã thay audio cũ bằng mimi-hello.wav?v=3 (2,88s): “Xin chào! Hôm nay MiMi có thể giúp gì cho bạn?” và thêm mimi-tagline.wav?v=1 (1,92s): “Bạn cứ nói, MiMi lo!”. Cả hai dùng d3 + reference MiMi hiện hành, PCM mono48kHz; Xin chào không kéo dài. Chọn ngẫu nhiên khi bấm phát mới, transcript đúng clip; đang phát thì bấm để dừng. Không đổi artwork/animation.


## Showcase riêng và audio người dùng — 01/12/2026

Theo feedback không lặp asset/pose mascot giữa các section, tạo 3 artwork mới bằng built-in imagegen, tham chiếu chất liệu/màu từ cinema-evening.png: ghế đôi rạp phim + vé, xe giường nằm thu nhỏ trên đường cong, cà phê sữa + phin trên khay. Không có logo/mascot mới; minh họa dịch vụ, không đại diện hình thật đối tác. Runtime WebP giữ alpha: frontend/public/showcase/everyday-cinema.webp, everyday-bus.webp, everyday-coffee.webp. PNG master trong artifacts/exports/showcase/. Prompt đầy đủ tại [showcase-prompts.md](showcase-prompts.md).

Thay phần nghe thử bằng ba file do người dùng cung cấp, không dùng d3 ở landing nữa:
- mimi-greeting-hello.mp3: sao chép nguyên MP3 xin chào.mp3.
- mimi-greeting-helo.wav: lấy đúng 5 giây đầu Hé lô Mimi.wav, PCM 24kHz mono; vùng cuối đoạn là khoảng nghỉ trước câu kế tiếp, không normalize/re-encode giọng.
- mimi-greeting-tagline.mp3: sao chép nguyên MP3 Bạn cứ nói mimi lo.mp3.

Ngẫu nhiên một trong ba khi bấm mascot, chữ đúng câu; không autoplay/hover. Kiểm tra trình duyệt phát/dừng/kết thúc và animation sau audio; nguồn gốc nghe hay/chất giọng là file người dùng chọn, không tuyên bố đo chất lượng cảm nhận.


## Dọn bản final — 01/12/2026

Các mục screenshot runtime 23–24/11 và hai WAV d3 phía trên là lịch sử đã thay thế. Đã bỏ sáu screenshot WebP cũ và capture-landing.mjs; landing hiện dùng scene tự dựng, wallpaper gốc và ba everyday-*.webp. Đã bỏ mimi-hello.wav/mimi-tagline.wav; chỉ ba mimi-greeting-* do người dùng gửi còn là runtime. Giữ toàn bộ nguồn artwork/ảnh tham chiếu và exports tài liệu/video. QA trong artifacts/ui, local, home-refresh, showcase đã được dọn theo chốt final.
