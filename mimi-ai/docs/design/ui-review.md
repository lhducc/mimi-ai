GATE: OPEN 41 — đã dùng đủ 3 vòng taste checker. Không có waiver.

# Kiểm tra UI MiMi

## 30/11/2026 — Dọn dự án trước khi push

Bỏ selector CSS trợ lý cũ không còn dùng và xử lý bàn phím của thanh trợ lý đã gỡ; giữ khung layout và UI đã duyệt. Dọn import Python thừa, bỏ placeholder backend/.gitkeep, chuẩn hóa định dạng frontend bằng Prettier. README gốc/service và hướng dẫn deploy ghi đúng backend local, FE còn dùng dữ liệu demo và giới hạn tích hợp; tài liệu AI đưa cập nhật mới nhất lên đầu, giữ số đo lịch sử. Test quỹ đạo Home cập nhật theo card desktop/Escape và Calling mobile, không tìm nút đóng giao diện cũ.

Kiểm tra cuối: npm run check đạt; toàn bộ FE 87 đạt, 1 test Photon mạng thật opt-in được skip; backend 60 đạt; PWA production/offline 2 đạt; Prettier và git diff --check đạt. Một lượt test trước bị va chạm thư mục trace do chạy hai lệnh Playwright chung output; đã chạy lại toàn bộ FE tuần tự và đạt. Quét 102 file thêm/sửa trong index không thấy giá trị key local, mẫu credential hoặc model/audio/database/cache. Các file runtime local được giữ ngoài Git; dọn cache/kết quả test có thể tái tạo. Không đổi model/key, không deploy hoặc thay đổi UI nghiệp vụ trong bước dọn này.

## Mở rộng asset nhận diện

Đã thêm 8 PNG do built-in imagegen tạo với ảnh MiMi gốc làm tham chiếu: lắng nghe, suy nghĩ, hướng dẫn; minh họa điện ảnh, hội thoại trống, coffee break; bạc xỉu và combo hai burger. Đã xác minh cả 8 file có kênh alpha và lưu vào workspace. Các file gốc giữ nguyên.

Đã thay artwork trực tiếp theo ngữ cảnh tại companion, voice, profile, banner phim, banner đồ ăn, lịch sử trống, tiện ích trống và menu. Giữ logo/avatar nhỏ nhất quán. Các vùng ảnh giữ giới hạn chiều rộng/cao để không làm thay đổi app shell.

TypeScript, ESLint, production build và 8 bài test hiện tại đạt sau khi thay asset. Đã xem screenshot desktop trang chủ, menu, lịch sử và phiên voice/mobile từ bộ kiểm tra. Prompt chính xác và danh mục file trong [assets.md](assets.md) và [brand-expansion-prompts.json](brand-expansion-prompts.json). Các PNG là nguồn chất lượng cao, chưa có bộ dẫn xuất ảnh nhẹ cho phát hành production.

## Cập nhật bố cục vừa khung nhìn

Theo yêu cầu tiếp theo của người dùng, shell giới hạn trong `100dvh`, header/sidebar/bottom nav không đi theo nội dung. Desktop home tổ chức thành dashboard vừa khung ở 1440×900, 1366×768 và 1024×768. Mobile giữ bố cục dọc, nội dung cuộn trong main; không cuộn tài liệu. Voice tách vùng call và transcript có giới hạn chiều cao, giữ ô nhập và nút kết thúc gọi trong khung. Thanh tổng tiền/chọn thanh toán của màn ghế bám đáy vùng nội dung.

Kiểm tra hồi quy mới nằm trong `frontend/tests/viewport.spec.ts`: cả hai chiều của document không tràn, điều hướng và header trong viewport, ô nhập/nút kết thúc gọi truy cập được; nội dung dưới vẫn cuộn tới được. Đây là kiểm tra viewport CSS ở zoom mặc định 100%, chưa thay cho kiểm tra thiết bị thật. Kết quả taste bên dưới thuộc vòng review ban đầu; không được tính là chạy lại cho lần cập nhật này.

## Phạm vi và chuẩn thiết kế

Loại sản phẩm: ứng dụng trợ lý AI, không phải landing page bán phần mềm. Người dùng chốt custom brand identity và yêu cầu bám hai ảnh mockup PWA. Vì vậy giữ màu lavender/hồng, chất liệu kính, mascot 3D, thẻ phim, sidebar desktop và bottom navigation mobile. Không áp preset màu, hero toàn màn hình hoặc các section marketing từ skill.

Nhận diện: artwork logo và mascot do người dùng cung cấp; hình bắp/burger/cà phê/ví tạo bổ sung bằng built-in imagegen với mascot làm tham chiếu. Font Be Vietnam Pro được bundle trong dự án. Không có shader/WebGL hay scene marketing.

Giọng MiMi: tiếng Việt thân thiện, ngắn, tập trung vào hành động; trạng thái mô phỏng được ghi rõ để không bị hiểu thành giao dịch thật.

Chuyển động: vào trang ngắn, hover/press, waveform và nhịp orb khi bật mic mô phỏng hoặc đang xử lý. Có reduced-motion, mic có thể tắt. Không có scroll-jacking hoặc tự chuyển tab.

## Kết quả kiểm tra ứng dụng

- TypeScript, ESLint và build đạt.
- 6 bài kiểm tra Playwright đạt: đăng nhập/onboarding và bàn giao lựa chọn; đặt ghế/thanh toán/lưu vé; sửa email đơn không đổi hồ sơ; hội thoại/menu/giỏ món; keyboard skip link và tải asset; thuật toán ghế gồm trường hợp không đủ chỗ.
- Responsive kiểm tra các màn công khai tại 1440, 1024, 768, 390 và 320 px: không tràn ngang tài liệu. Luồng chọn ghế/thanh toán thử thêm tại mobile 390 px.
- Đã xem screenshot trang chủ mobile/desktop, chọn ghế mobile/desktop và phiên voice desktop. Đây là kiểm tra trên Chrome headless, chưa phải kiểm tra Safari/iOS/Android thật.
- Đã sửa mascot tràn ngang/đè chữ, text phụ nhạt, fallback poster đè chữ, đường dẫn CSS của asset sau khi tách styles, giỏ món mất khi đi đăng nhập và skip link xung đột hash router.
- Chưa chạy script perf riêng; PNG gốc còn lớn (khoảng 1.3–1.7 MB mỗi ảnh), cần tối ưu dẫn xuất trước phát hành production. Không có xác nhận pixel-perfect so với ảnh mẫu.

## Các finding taste còn mở

Taste checker dành phần lớn quy tắc cho landing page: hero chiếm một màn hình, section cao một/hai màn hình, một .wrap toàn trang, nav marketing, CTA và typography theo heading level. Những quy tắc này xung đột với app layout đã được người dùng chọn. Không sửa thành landing page và không đánh dấu các finding này là PASS. Các finding về hình vượt panel/sao trang trí cũng cần đọc cùng screenshot thực tế; vùng PNG có khoảng trong suốt, còn test document overflow đã đạt.

Raw checker giữ tại `.taste-skill/gate.json`. Danh sách đầy đủ tại lần kiểm tra cuối:

| Check | Target | Finding |
| --- | --- | --- |
| hero-fill | main#main-content > div.home-page > button.ask-bar.glass "Hỏi MiMi bất cứ điều gì..." | the next section shows on the first screen: it starts at 399px on a 900px screen (the hero ends at 389px) |
| flush | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | its last line sits -9px above the rule on top of button.ask-bar.glass |
| flush | main#main-content > div.home-page > button.ask-bar.glass > span.ask-mic | its button sits 9px above the rule on top of section.service-section |
| flush | div.home-page > section.service-section > div.service-grid > button.service-card.glass:nth-of-type(1) "Đặt món ăn" | its button sits 0px above the rule on top of section.cinema-banner |
| flush | div.home-page > section.home-movies > div.movie-grid > button.movie-card.glass:nth-of-type(1) "T16 Dune: Phần Hai ★ 8.8 166 phút Khoa h" | its button sits 0px above the rule on top of section.little-prompt.glass |
| nav | div#root > div.app-shell > div.workspace > header.topbar | the nav has no bar, and its pieces sit past the content's edges (1317-1404px against 260-1082px) |
| spill | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | runs 46px past the left edge of the panel it sits on (div.home-page > section.home-hero > div.hero-mascot > div.hero-aura) |
| button-styles | (one screen) | 3 button styles on one screen: pill, fill gradient, outline #ffffff ("Hỏi MiMi bất cứ điều gì..."); round, outline #ffffff ("“Tối nay có phim gì hay?”"); round, fill gradient, outline #ffffff ("Trang chủ"); the odd one out: "Trang chủ" |
| button-styles | (the page) | 3 button styles on the page: round, fill gradient, outline #ffffff x1 ("Trang chủ"); pill, fill gradient, outline #ffffff x3 ("Hỏi MiMi bất cứ điều gì..."); round, outline #ffffff x2 ("“Tối nay có phim gì hay?”") |
| cta | main#main-content > div.home-page > section.home-hero | the hero has no button (the nav's does not count) |
| cta | main#main-content > div.home-page > section.little-prompt.glass "MiMi muốn hiểu bạn hơn một chút Thêm sở " | the last section before the footer ends with no button |
| copy-headline | h1#home-title "Chào bạn! 👋" | "Chào bạn! 👋" does not name what is sold (mimi voice assistant, mimi, voice, assistant, from flags); only the line under it does |
| copy-fact | h1#home-title "Chào bạn! 👋" | the first screen holds no number, price, date, place, platform or genre |
| copy-headings | div.home-page > section.cinema-banner > div > h2 "Một buổi tối hay, bắt đầu bằng một lời n" | "Một buổi tối hay, bắt đầu bằng một lời nói." names no product, part, place or section (2 headings like it; at most one brand line per page) (and 1 more like it: "Hôm nay xem gì?") |
| heading-scale | div.workspace > div.workspace-columns > aside.companion > h2 "Bạn cứ nói, MiMi lo!" | h2 headings in 2 sizes, 19px ("Một buổi tối hay, bắt đầ") to 30px (x1.58) |
| tilt | div.home-page > section.home-hero > div.hero-mascot > span.hero-float.float-ticket | rotated -12.0° |
| tilt | main#main-content > div.home-page > section.cinema-banner > span.product-art.art-popcorn | rotated 7.0° |
| contrast | div.home-page > section.home-hero > div.hero-mascot > span.hero-star.star-two "✧" | body text over a effect reads at 2.9:1 at its worst tenth (needs 4.5:1) |
| section-gaps | main#main-content > div.home-page > section.home-hero / main#main-content > div.home-page > button.ask-bar.glass | 0px between these sections, -100% against the median 35px |
| section-tile | main#main-content > div.home-page > section.home-hero "Chào bạn! 👋" | the header and the first section fill 389px (0.43 screens at 1440x900; the section is 295px), shorter than the screen: the first screen shows 295px of it and 62px of the next section ("Hỏi MiMi bất cứ điều gì..."), its picture on screen |
| section-tile | main#main-content > div.home-page > section.little-prompt.glass "MiMi muốn hiểu bạn hơn một chút Thêm sở " | the section is 76px tall (0.08 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 684px) shows 76px of it and 533px of the section above, its heading "Hôm nay xem gì?" on screen |
| focus-visible | main#main-content > div.home-page > section.little-prompt.glass:nth-of-type(5) > button.icon-button "Cập nhật sở thích" | Tab stop 21, button "Cập nhật sở thích": the focus lands on something you cannot see |
| moment-none | (the page) | a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md) |
| hero-screen | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the hero ends at 1500px on a 900px screen, 600px below the fold: it ends at the fold, 1px either way (SR-1) |
| hero-screen | div.home-page > section.home-hero > div.hero-mascot > img.mascot "MiMi, trợ lý nhỏ với tai nghe tai mèo mà" | "MiMi, trợ lý nhỏ với tai nghe ta" lies outside the hero's box (89-399px, the hero 94-1500px) (SR-1) |
| section-height | div#root > div.app-shell > div.workspace > footer.desktop-footer "MiMi · Bạn cứ nói, MiMi lo!Được tạo cho " | the section is 67px tall (0.1 screens), 834px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2) |
| section-height | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the section starts at 94px, 94px below the screen grid (0 x 900px): sections start on whole screens (SR-2) |
| one-section | div#root > div.app-shell > div.workspace > footer.desktop-footer "MiMi · Bạn cứ nói, MiMi lo!Được tạo cho " | the screen at scroll 684px (the top of section 2) shows 66px of section 2 beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4) |
| one-section | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | a <div> sits directly in <main>: every part of <main> is a <section> (SR-4) |
| one-heading | div.home-page > section.cinema-banner > div > h2 "Một buổi tối hay,bắt đầu bằng một lời nó" | the hero holds an h2 (2): its heading is the h1, and an h2 opens the next section (SR-5) |
| container-edges | div#root > div.app-shell > div.workspace > header.topbar "TP. Hồ Chí Minh Bản trải nghiệm" | the nav's content runs 287px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 260px; 287 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6) |
| container-edges | main#main-content > div.home-page "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the content of section 1 runs 260px from the left and 36px from the right (read from its outermost blocks: no .wrap): 260 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (and 1 more like it: "MiMi · Bạn cứ nói, MiMi ") (SR-6) |
| container-edges | div#root "Đến nội dung chínhTrợ lý nhỏ, giúp thật " | a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6) |
| container-edges | div.home-page > section.home-hero > div.hero-mascot > span.hero-star.star-two "✧" | 1 text block starts on a left line at x 693, 433px from the container's left: text starts on the container's left, or on one split line (x 747, 844, 941) (SR-6) |
| container-edges | div.home-page > section.little-prompt.glass > div > p "Thêm sở thích để mỗi gợi ý đều hợp ý bạn" | 1 text block starts on a left line at x 314, 54px from the container's left: text starts on the container's left, or on one split line (x 747, 844, 941) (and 2 more like it: x 289, "Một buổi tối hay,bắt đầu") (SR-6) |
| container-edges | main#main-content > div.home-page > button.ask-bar.glass "Hỏi MiMi bất cứ điều gì..." | a box over half the container wide runs 260-1082px, not on the container's lines at 260-1404px (SR-6) |
| container-edges | main#main-content > div.home-page > section.cinema-banner "HẸN NHAU Ở RẠPMột buổi tối hay,bắt đầu b" | a box over half the container wide runs 260-1082px, not on the container's lines at 260-1404px (and 1 more like it: "MiMi muốn hiểu bạn hơn m") (SR-6) |
| split-pair | main#main-content > div.home-page > section.home-hero "TRỢ LÝ AI CỦA BẠNChào bạn! 👋Hôm nay MiM" | the two columns of the split start 32px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8) |
| no-visual | main#main-content > div.home-page > section.home-movies "Hôm nay xem gì?" | no picture, effect or mock in this section; a feature section needs a visual |
| right-edge | div.home-page > section.home-hero > div.hero-mascot > img.mascot "img: MiMi, trợ lý nhỏ với tai nghe tai m" | its right edge runs 15px past the content's right edge (368px, where 3 boxes end) |
| container | page | no .wrap |

Checker còn 29 WARN. Không có waiver. Các cảnh báo giữ lại vì layout app và brief của người dùng; không coi là chứng nhận accessibility hay performance đầy đủ.

## Giới hạn và dữ liệu

### Bổ sung PWA

Đã thêm manifest standalone, Apple web app metadata, dùng nguyên icon MiMi gốc tại URL public và mở app từ màn hình chính qua `/?source=pwa#home`. Không đổi bố cục đã duyệt. Production có worker cache shell/font/icon và ảnh đã xem; cập nhật chờ cửa sổ cũ đóng. Dev không bật cache. Cập nhật FAQ và tài liệu hiện hành, các ghi chú “chưa PWA” trong báo cáo lịch sử trước đây không còn mô tả bản mới. Xem [hướng dẫn PWA](../pwa.md).

Kiểm tra: TypeScript, lint, production build đạt; 11 bài UI và 2 bài PWA production đạt. Đã mô phỏng iPhone standalone 390×844 và xem ảnh offline `artifacts/ui/pwa-offline-iphone-size.png`. Chưa cài trên iPhone vật lý của người dùng. Không chạy taste gate cho cập nhật hạ tầng PWA này.

### Landing page

Đã thêm trang giới thiệu MiMi riêng khỏi app shell tại `/` hoặc `/#landing`, có ví dụ tìm ghế tương tác, lối vào các màn demo và FAQ. Nội dung và kiểm tra chi tiết trong [landing-review.md](landing-review.md), kế hoạch ở [landing-plan.md](landing-plan.md). Kết quả taste gate của app ở trên không được dùng để chứng nhận landing. Build/lint/typecheck và 11 bài kiểm thử đạt; taste gate riêng của landing chưa hoàn tất do checker không duyệt được các chiều rộng.

### Cập nhật luồng đặt vé theo tác vụ

Viewport-fit áp dụng theo không gian và tác vụ: voice giữ transcript cuộn riêng, màn chờ thanh toán được thu gọn để thấy hành động ở desktop; biểu mẫu, danh sách và màn nhỏ vẫn cuộn theo nội dung. Khung ứng dụng giữ điều hướng cố định, không ép tất cả nội dung phải nằm trong một màn. Bỏ sticky trên các nút bên trong form và tổng kết ghế để tránh che nội dung.

Chọn ghế và thanh toán bỏ cột giới thiệu MiMi, sử dụng bề rộng cho tác vụ. Sơ đồ ghế giới hạn 550px, tăng tương phản, giữ số trên ghế được chọn, chia bố cục thông tin/phần ghế ở desktop. Mobile giữ ghế đủ lớn với vùng cuộn ngang và hướng dẫn. Màn xem lại chia thông tin vé và form trên desktop, xếp dọc trên mobile; CTA nằm sau form. Ticket trong thư viện có đường xé, khuyết bán nguyệt và cuống giá/mã đơn; mobile đổi sang cuống phía dưới. Chưa có QR thật.

Kiểm tra: 8 bài hiện có đạt, bổ sung 1 bài kiểm thử bố cục đặt vé tại 1440×900, 1366×768, 390×844 và 320×640, cũng đạt. Kiểm tra kích thước ghế, CTA không sticky, trường điện thoại truy cập đầy đủ, các nút màn chờ trong viewport khi đủ chiều cao, không tràn ngang tài liệu, ticket sau thành công. Đã xem ảnh `artifacts/ui/booking-*.png` của sơ đồ desktop/mobile, review desktop, waiting 1366 và ticket desktop/mobile. Taste gate đầy đủ chưa chạy lại cho cập nhật này.

### Cập nhật header Cá nhân, Hội thoại và Vé & đơn

Thay các khối khẩu hiệu/tiêu đề/mô tả bằng `PageHeader` dùng chung, có dấu hiệu nhận diện và hành động theo từng màn. Cá nhân hiển thị chữ cái tên người dùng, chia thông tin liên hệ và sở thích; hướng dẫn điền sẵn nằm cạnh nhóm liên hệ. Onboarding giữ lời chào. Vé & đơn dùng bộ lọc gạch chân và nút đặt vé, sắp xếp đơn mới nhất trước. Hội thoại có tìm kiếm nội dung phiên hiện tại, trạng thái không tìm thấy và nút quay lại gọi MiMi. Bản demo chỉ có một phiên trong bộ nhớ, chưa giả lập kho hội thoại nhiều ngày hay phân loại vé sắp dùng.

Kiểm tra: typecheck, lint, build và 8 bài Playwright đều đạt. Kiểm tra riêng tìm kiếm khớp/không khớp/xóa tìm kiếm và header đầy đủ trong viewport tại 1440, 390, 320px. Đã xem ảnh desktop Cá nhân, Hội thoại có dữ liệu và mobile Vé & đơn, tắt chuyển động khi chụp. Ảnh: `artifacts/ui/header-*.png`; script kiểm tra: `artifacts/ui/inspect-headers.cjs`. Không chạy lại toàn bộ taste gate cho cập nhật này; kết quả gate cũ ở trên không phải chứng nhận cho thay đổi mới.

Chưa có backend, đăng nhập thật, AI voice, API MoMo/Cinestar/nhà hàng, QR thanh toán hoặc vé thật. Giá, suất, ghế, điểm phim và menu là fixture demo. Không có địa chỉ giao hàng được giả lập thành giao dịch thật. Account demo không hỏi mật khẩu; thông tin chỉ lưu localStorage. Chưa đăng ký PWA service worker/manifest.

Poster phim là artwork tham chiếu từ TMDB image CDN, không phải sản phẩm do đội tạo. Danh mục nguồn và prompt đầy đủ trong [assets.md](assets.md). Ảnh UI tham chiếu do người dùng cung cấp đã lưu tại `references/`. Không có tên thương hiệu mới được tạo hoặc số liệu khách hàng/testimonial giả.

Ảnh kết quả: `artifacts/ui/home-desktop-viewport.png`, `home-mobile-viewport.png`, `voice-desktop.png`, `seats-desktop.png`, `seats-mobile.png`.

### 2026-11-23 — Voice/Calling: workspace tác vụ theo ngữ cảnh (chờ duyệt local)

Giữ hướng UI MiMi và các luồng truyền thống. Thay trang Voice dạng mascot cạnh chat bằng workspace điện ảnh: chọn phim → rạp/suất → ghế → xem lại. Transcript thu gọn, mở khi cần. Mascot nghe/suy nghĩ/hướng dẫn phản ánh trạng thái; desktop chia cột theo tác vụ, mobile dùng dải trạng thái gọn. Nội dung tác vụ cuộn riêng, ô nhập và nút gọi nằm ngoài vùng cuộn, CTA sau thông tin cần kiểm tra. Đã sửa grid track làm ô nhập bị cắt ở desktop thấp.

Booking là nguồn dữ liệu dùng chung với luồng truyền thống. Bước tác vụ và số người giữ trong app session. Reload giữ booking local và có nút tiếp tục lựa chọn ghế; không hứa lưu toàn bộ hội thoại qua reload. Đổi phim/rạp/suất bỏ ghế cũ. Ngắt xử lý hủy phản hồi đang chờ. Yêu cầu ngoài tập câu demo trả hướng dẫn, không giả vờ hoàn thành. Chi tiết phạm vi và hành vi: [voice-interaction.md](voice-interaction.md).

Kiểm tra: npm run check đạt (typecheck, lint, production build); 14 bài Playwright frontend đạt, gồm 3 bài mới cho đồng bộ touch/câu lệnh demo, đổi suất/xóa ghế cũ, chuyển luồng và xác nhận, ngắt xử lý, yêu cầu ngoài phạm vi, responsive. Kiểm tra bổ sung reload/tiếp tục lựa chọn trong bài Voice. Máy chủ QA dùng cổng 5198; config override tạm trong artifacts/local vì cổng dev 5173 không phản hồi ở môi trường chạy này. Không thay cấu hình kiểm thử chính.

Ảnh sau khi tải font/asset và reduced motion: artifacts/ui/voice-new-welcome-{1440,1366,390,320}.png, voice-new-seats-{1440,1366,390,320}.png, voice-new-review-{1440,1366,390,320}.png. Kích thước tương ứng 1440×900, 1366×768, 390×844, 320×640. Đã xem ảnh welcome desktop/mobile, ghế desktop/320 và review mobile; kiểm tra ô nhập/nút kết thúc cuộc gọi và CTA truy cập được, vùng ghế cuộn ngang riêng. Bài hồi quy hiện có còn kiểm tra các route ở 1024/768. Không chạy lại toàn bộ taste gate hoặc chứng nhận accessibility/performance đầy đủ; quy tắc landing page không áp vào workspace ứng dụng.

Assets: tái sử dụng mascot listening/thinking/companion và poster demo có sẵn; chưa có thiếu hụt artwork cụ thể nên chưa tạo ảnh mới. Không thay artwork gốc. Không áp dụng ponytail. Chưa deploy; bố cục này đang chờ người dùng kiểm duyệt. Voice/Calling, AI, dữ liệu ghế và thanh toán vẫn là demo; chưa sử dụng micro, phát giọng nói hoặc giữ chỗ thật.

### 2026-11-23 — Căn giữa tác vụ trong Voice, giảm cuộn desktop

Người dùng duyệt hướng Voice workspace và yêu cầu phần tác vụ ở ô bên phải hiện tại trung tâm, giảm nhu cầu cuộn. Nội dung tác vụ dùng auto margin trong flex column: căn giữa khi đủ chỗ, trở về bố cục cuộn bình thường khi dài. Thu gọn khoảng cách và lời dẫn; tiến trình và transcript nằm ngoài khối tác vụ. Khi đủ rộng (workspace từ 650px), phim chia ba cột, bước ghế dùng thông tin/phần chọn số người/tổng tiền/CTA cạnh sơ đồ. Không thu nhỏ ghế hay toàn bộ UI. Trên mobile giữ bố cục dọc và cuộn đầy đủ. Khi đổi bước, scrollTop được đặt lại; chọn/bỏ ghế không tự kéo trang. Không sticky CTA.

Kiểm tra: 3 bài Playwright Voice đạt ở 1440×900, 1366×768, 390×844, 320×640; bổ sung xác nhận hàng ghế A1/F10 và CTA đều trong viewport trước khi cuộn ở hai kích thước desktop, vùng nội dung không có overflow dọc khi chọn ghế. Đã xem ảnh ghế desktop 1440/1366, welcome mobile390 và review mobile320. Các ảnh artifacts/ui/voice-new-*.png được chụp lại với reduced motion sau khi tải font/asset. npm run check gồm typecheck/lint/build đạt. Không chạy lại toàn bộ taste gate; chưa xác nhận mọi nội dung dài hoặc mức zoom đều vừa một khung. Transcript mở và nội dung dài vẫn được cuộn. Chỉ làm local, chưa deploy.

### 2026-11-23 — Bộ mascot riêng cho Voice/Calling

Theo feedback người dùng, pose chỉ tay/cười lớn không phù hợp để hiện diện suốt phiên gọi. Tạo bộ 5 PNG nền trong suốt bằng built-in imagegen: idle, listening, thinking, suggesting, waiting. Giữ nhận diện MiMi từ hai ảnh tham chiếu sẵn có; dùng neutral mới làm tham chiếu thống nhất cho bốn trạng thái còn lại. File tại frontend/src/shared/assets/mascot/voice/, prompt và nguồn trong voice-asset-prompts.json; ảnh gốc không thay thế.

Đã lắp bộ mới vào riêng VoicePage qua Mascot; không đổi mascot các màn khác. Ưu tiên pending thinking, mic bật listening, welcome idle, movies suggesting, các bước chọn suất/ghế/xem lại waiting. Thay nhãn chờ cho phù hợp. Pose suggesting mở tay về bên phải, không chỉ ngược phía workspace. Ảnh tĩnh theo trạng thái demo, chưa có animation/lip-sync hay voice thật.

Kiểm tra: xác nhận cả 5 file RGBA 1254×1254 có alpha 0–255; xem preview trên nền lavender và render local desktop/mobile sau khi tải ảnh/font với reduced motion. Ảnh artifacts/ui/voice-call-assets-preview.png, voice-call-idle-desktop.png, voice-call-listening-desktop.png, voice-call-suggesting-desktop.png, voice-call-suggesting-mobile.png. Đã xem cả bộ và ảnh desktop/mobile; mép alpha hiển thị sạch trên nền app. npm run check đạt và 3 bài kiểm tra Voice hiện có đạt (luồng, ngắt xử lý, responsive 1440×900/1366×768/390×844/320×640). Chưa chạy lại toàn bộ taste gate hoặc đo performance riêng; mỗi PNG khoảng 1.2–1.3 MB. Bộ artwork mới chờ duyệt; chưa deploy.

### 2026-11-23 — Phản hồi thu nhận lời nói thay khẩu hiệu trong phiên gọi

Bỏ khẩu hiệu và lời dẫn cố định ở cột mascot. Thay bằng VoiceCapture: sóng âm theo trạng thái, nội dung nhập được phản ánh ngay, câu nói mẫu xuất hiện dần từng từ khi người dùng chủ động thử. Có nút Dùng câu này để đưa câu đã mô phỏng sang tác vụ; không tự gửi khi chữ chưa hoàn tất. Tắt mic hủy tiến trình mẫu và xóa chữ mô phỏng; timer được dọn khi rời component. Ghi rõ mô phỏng và chưa dùng micro/nhận giọng nói thật. Reduced motion giữ trạng thái tĩnh, không tắt nội dung thu nhận.

Sửa nguyên nhân ảnh mascot che vùng ghi nhận: khung ảnh vuông có kích thước rõ, ảnh absolute nằm trong khung, không tràn theo chiều cao nội tại; vùng thu nhận ở flow riêng sau ảnh. Mobile đặt ảnh cạnh vùng thu nhận, điều khiển gọi bên dưới. Desktop thấp/nội dung dài được cuộn an toàn trong cột mascot. Không thêm artwork hoặc backend.

Kiểm tra: npm run check đạt. Bổ sung kiểm tra chữ mẫu, tắt mic, phản ánh nội dung nhập và hình mascot không giao nhau với vùng thu nhận ở 1440×900/1366×768/390×844/320×640. Đã xem ảnh artifacts/ui/voice-capture-1366.png và voice-capture-390.png/320.png sau khi font/asset tải, reduced motion. Phát hiện thêm dao động hover của CTA khi chuột ở mép nút trên màn nhỏ; tắt hover translate trong reduced motion của phiên Voice. Taste gate đầy đủ chưa chạy lại; Voice realtime vẫn chưa tích hợp. Chưa deploy.

Kết quả cuối cho cập nhật thu nhận: 4 bài Playwright Voice đạt, gồm bài mới cho chữ xuất hiện từng phần, hủy khi tắt mic, nội dung nhập và không chồng vùng ảnh/thu nhận. Các ảnh voice-capture-*.png được chụp lại với sóng âm mobile. Chỉ kiểm tra tập câu mẫu, không kiểm thử STT hoặc audio thật.

### 2026-11-23 — Bật mic không làm tăng chiều cao cột phiên gọi

Theo feedback mới nhất, bỏ cụm Thử lời nói mẫu/Dùng câu này và dòng giải thích đi kèm. Xóa luôn timer/câu nhận dạng giả và callback không còn dùng. VoiceCapture giữ sóng âm, nhãn mô phỏng và nội dung nhập; chưa nhận lời nói thật. Bật/tắt mic chỉ thay trạng thái, không thêm hàng UI. Dành sẵn hàng sóng âm/nhãn/chữ (desktop 36/18/64px, mobile 24/14/40px); nội dung dài cuộn riêng trong vùng chữ có thể focus bằng bàn phím. Rút gọn thông báo demo còn một chỗ. Điều chỉnh padding/kích thước artwork trong khung riêng và khoảng cách điều khiển để không tràn ở kích thước kiểm tra, không dùng scale/zoom toàn giao diện.

Kiểm tra: npm run check đạt; 4 bài Playwright Voice đạt. Bài kiểm tra cập nhật so chiều cao cột trước/sau bật mic, kiểm tra scrollHeight không vượt clientHeight với chuỗi nhập dài, ô nhập/nút kết thúc luôn hiện tại 1440×900, 1366×768, 1024×768, 390×844, 320×640. Đã xem ảnh artifacts/ui/voice-mic-fit-1366.png, voice-mic-fit-320.png và voice-mic-fit-long-1024.png sau khi tải ảnh/font, reduced motion. Không chạy toàn bộ taste gate; chưa deploy. Ghi chú mô phỏng chữ từng phần ở mục trước là lịch sử và không còn mô tả UI mới.

### 2026-11-23 — Tạo lại bộ mascot Calling v2 theo năng lượng MiMi gốc

Người dùng thấy bộ v1 quá hiền và thiếu năng lượng so với sheet biểu cảm gốc. Tạo đủ năm PNG v2 bằng built-in imagegen, dùng trực tiếp sheet người dùng gửi làm tham chiếu. Giữ bộ cũ, lưu file mới tên -v2.png trong shared/assets/mascot/voice; cập nhật import và alt trong Brand.tsx. Khung và logic trạng thái của Voice không đổi. Giao diện vẫn dùng ảnh trong khung riêng, không phóng tràn ra sóng âm hoặc điều khiển.

Bộ mới dùng toàn thân bay nhẹ/chéo tự nhiên, mắt sáng, miệng cười rõ, dáng nghe tò mò và gợi ý hào hứng. Waiting vẫn có năng lượng nhưng không giục xác nhận. Source và prompts: voice-asset-v2-prompts.json; reference lưu trong references/voice-energy-reference.png.

Kiểm tra: xác nhận cả 5 ảnh RGBA 1254×1254, alpha 0–255; xem preview cả bộ trên nền lavender, render idle/listening/suggesting desktop và suggesting mobile, sau khi tải ảnh/font với reduced motion. Ảnh artifacts/ui/voice-call-v2-assets-preview.png và voice-call-v2-*-desktop/mobile.png. npm run check đạt; 4 bài Playwright Voice đạt, gồm kiểm tra mic không tràn ở 1440×900, 1366×768, 1024×768, 390×844 và 320×640. Không chạy lại toàn bộ taste gate; chưa deploy. Artwork v2 đang chờ người dùng duyệt.

### 2026-11-23 — Icon mobile/favicons v2 và lối cài PWA trên landing

Xuất lại từ artwork app icon gốc, giữ nhân vật và ảnh nguồn: crop bỏ khoảng trống ngoài tile, bỏ padding tím bổ sung của preset cũ. PNG any/maskable/Apple dùng artwork đầy khung; favicon có crop gần mặt/tai nghe với ICO đa cỡ 16/32/48/64 và PNG 16/32. Script tái xuất frontend/scripts/export_icons.py (Pillow), thay preset pwa-assets.config.mjs. Chỉ xuất tài nguyên kỹ thuật, không tạo lại artwork bằng AI. Head dùng favicon URL mới và version query cho icon cài; Workbox precache icons và chuẩn hóa query v để mở offline.

Landing thêm thẻ MiMi ngay trên màn hình chính dưới CTA hero. Cài MiMi chỉ xuất hiện khi có beforeinstallprompt; thao tác người dùng mở prompt thật. Khi chưa có prompt, hiện Cách cài MiMi với dialog hướng dẫn iPhone/iPad, Android, desktop. Native dialog xử lý focus/Escape, cuộn màn nhỏ. Đã cài/standalone đổi thành Mở MiMi; từ chối hoặc prompt lỗi không báo cài thành công. Không thể tự bật hộp cài native trên iOS; dùng Share/Add to Home Screen. Nguồn kỹ thuật trong docs/pwa.md.

Kiểm tra: npm run check đạt. Ba bài mới cho prompt accepted/dismissed (sự kiện giả trong kiểm thử), appinstalled, lỗi prompt, standalone và hướng dẫn từng nền tảng/focus/320px đạt; 2 bài landing hiện có đạt. Hai bài production PWA đạt trên preview local4198, gồm manifest/kích thước icon/installability Chrome và worker/offline mở app. Đã xem ảnh icon ở 16/32px và mặt nạ tròn/bo góc (artifacts/ui/pwa-icons-v2-preview.png), landing desktop1366/mobile390 và guide320. Ảnh guide/card tại artifacts/ui/pwa-install-*.png; reduced motion và chờ font/ảnh visible tải xong. Không cài thử trên iPhone/Android vật lý, không tuyên bố native install hoàn tất từ synthetic event. Toàn bộ taste gate chưa chạy lại. Chưa deploy; icon đang cài từ bản online cũ chưa nhận thay đổi local này.

Kết quả hồi quy cuối: toàn bộ 18 bài frontend đạt (bao gồm 3 bài install mới); 2 bài PWA production cũng đạt. Link duyệt UI local: http://127.0.0.1:5198/#landing ; production preview kiểm tra PWA tại http://127.0.0.1:4198/ . Chưa phát hành online.

### 2026-11-23 — Calling v3 nửa người, khôi phục card mobile được chọn

Tạo đủ 5 PNG v3 bằng built-in imagegen theo ảnh nửa người và card tím người dùng gửi; thay import Calling sang -v3.png, giữ nguyên file v1/v2. Pose ba phần tư, mặt lớn, đầu nghiêng và cử chỉ tay gọn, giữ nét vui vẻ. Prompt và source: voice-asset-v3-prompts.json; reference: references/voice-mobile-card-approved.png.

Desktop giữ bố cục workspace và trạng thái thu nhận đã duyệt, chỉ thay artwork. Mobile tách thành card gọi tím gradient bo góc/viền trắng: dòng Phiên trải nghiệm và icon tai nghe, badge sóng âm phía trên, mascot 112px (94px ở 320px) trong vòng sáng bên trái, lời mời hoặc nội dung thu nhận bên phải, hai nút mic/kết thúc bên dưới chữ, ghi chú demo ở chân card. Workspace tác vụ động vẫn bên dưới, có lối Tự đặt vé. Nút mic có thể hủy xử lý pending trước khi đổi trạng thái; nút ngắt riêng vẫn có trên desktop. Câu dài cuộn trong vùng chữ, không đẩy nút gọi. Không phục hồi các lời mẫu hoặc backend.

Kiểm tra: 5 ảnh RGBA 1254×1254 có alpha 0–255; xem preview cả bộ trên nền lavender và app desktop/mobile. Đã chụp lại desktop sau decode/paint ảnh hoàn tất để tránh khung trắng do decoding async, không dùng ảnh giữa trạng thái tải làm kết luận QA. Ảnh artifacts/ui/voice-call-v3-assets-preview.png, voice-call-v3-idle-desktop.png, voice-call-v3-suggesting-mobile.png, voice-mic-fit-{1366,390,320}.png. Font/asset tải xong, reduced motion. npm run check đạt. 6 bài Voice/viewport đạt: luồng, ngắt xử lý, trạng thái mic/chuỗi nhập dài, card không tràn, mascot mobile >=90px nằm bên trái nút gọi, CTA/ô nhập và điều hướng truy cập được tại 1440×900,1366×768,1024×768,390×844,320×640; bộ viewport còn có 768×1024. Không chạy lại toàn bộ taste gate. Chưa deploy; bộ nửa người mới chờ duyệt.

### 2026-11-23 — Sửa vị trí và căn lề thẻ/hướng dẫn cài PWA

Theo feedback người dùng, chuyển thẻ cài ra khỏi heroCopy thành hàng riêng bên dưới mascot (desktop cột phải, mobile dưới toàn bộ hình và bong bóng thoại). Dùng grid icon 48px + nội dung + CTA; mobile CTA nằm hàng sau theo mép nội dung, bỏ margin-left dùng để bù vị trí trước đây. Căn trái rõ ràng, không kế thừa text-align:center của hero mobile.

Hộp hướng dẫn đặt icon, tên MiMi và tiêu đề thành cùng hàng với nút đóng. Tiêu đề/mô tả/các bước/ghi chú căn trái; ở màn nhỏ nút dùng web rộng theo hộp. Giữ nguyên logic cài, native dialog/focus/Escape và các hướng dẫn nền tảng.

Kiểm tra: npm run check đạt; 5 bài landing và install đạt, gồm hướng dẫn/CTA/focus ở 1440×900,1366×768,390×844,320×640; test landing còn kiểm tra1024/768. Đã xem ảnh artifacts/ui/pwa-install-landing-390.png, pwa-install-landing-1366.png và pwa-install-guide-320.png sau font/ảnh tải, reduced motion. Nội dung dài vẫn cuộn đầy đủ. Không chạy lại toàn bộ taste gate. Chưa deploy.

### 2026-11-23 — Tách module thương hiệu Jollibee / Highlands

Theo phạm vi người dùng chốt, thay Đặt món ăn → Jollibee và Cà phê & trà → Highlands trên home, giữ Vé xem phim. Hai icon PNG 3D mềm tạo bằng built-in imagegen theo logo trong ảnh MoMo người dùng cung cấp, giữ đỏ/trắng và nét thương hiệu, thêm viền lavender. Source/prompt: partner-module-prompts.json, ảnh tham chiếu references/partner-ecosystem-reference.png, file shared/assets/partners/{jollibee,highlands}-module.png.

Jollibee là route riêng với trạng thái Đang phát triển, chưa có menu/đặt món; có lối đi tiếp Highlands hoặc vé phim. Highlands là menu đồ uống demo; bỏ filter Tất cả/Jollibee và món burger/combo khỏi catalog đặt demo. #food cũ vẫn mở Highlands. Cập nhật companion, landing và lối vào từ thư viện. Giỏ cũ có burger/combo không tính vào tổng/đơn Highlands; lịch sử demo cũ không bị xóa. Voice gặp yêu cầu Jollibee trả đúng trạng thái đang phát triển. Không thêm backend hoặc API thật.

Mục đích Jollibee thể hiện định hướng mở rộng sản phẩm; phạm vi dự kiến xin API vẫn vé phim và Highlands, được ghi tại docs/partner-modules.md. Không đưa nội dung xin API/thể lệ vào flow người dùng, không giả vờ đã có kết nối hay hợp tác thật. Không gửi email trong tác vụ này.

Kiểm tra: npm run check đạt; toàn bộ 20 bài frontend hồi quy đạt. Sau chỉnh banner Highlands không đè logo/chữ, chạy lại 2 bài module cũng đạt. Test kiểm tra route home→Jollibee developing→Highlands, không có hành động thêm burger, tổng giỏ cũ chỉ tính Highlands, #food alias, không tràn ngang và CTA truy cập được tại1440×900,1366×768,390×844,320×640. Đã xem ảnh artifacts/ui/partner-home-390.png, partner-jollibee-{1440,320}.png, partner-highlands-{1440,320}.png; font/asset tải xong, reduced motion. Hai file logo RGBA1254×1254. Chưa chạy lại toàn bộ taste gate; chưa deploy. Highlands và vé phim vẫn là UI demo, không có giao dịch thật.

### 2026-11-23 — Cân lại nút cài và header dialog

Theo feedback mới nhất, thẻ PWA dùng grid hai cột cho icon/nội dung và CTA rộng toàn hàng phía dưới, cùng lề trong; bỏ nút dạng pill thụt theo cột chữ. Dialog có hàng nhận diện riêng: icon, tên MiMi và nút đóng; tiêu đề chuyển xuống dòng riêng căn trái, không ép icon đứng giữa khối tên/tiêu đề nhiều dòng. Giữ vị trí thẻ dưới mascot và toàn bộ logic cài.

Kiểm tra npm run check đạt; 5 bài landing/install đạt. Đã xem render card390 và guide320 trong artifacts/ui/pwa-install-{landing,guide}-*.png, chờ font/ảnh và reduced motion; dialog cuộn được, Escape/focus/CTA truy cập được. Không thêm test sao chép markup. Không chạy lại full taste gate; chưa deploy.

### 2026-11-23 — Dọn dự án sau khi người dùng chốt toàn bộ UI

Giữ giao diện và nghiệp vụ demo đã duyệt. Xóa 23 file không còn dùng (khoảng 12,7 MB): 10 PNG Calling v1/v2, burger-duo và 12 .gitkeep frontend; bỏ các thư mục rỗng tương ứng. Giữ backend/.gitkeep. Bỏ nhánh ProductArt burger/burgerDuo, hai icon không có nơi dùng và 127 selector CSS của luồng voice/chat cũ; gỡ 39 khai báo đã bị cùng selector/context phía sau ghi đè. Dependency hiện tại đều có nơi dùng nên không gỡ. Cập nhật README và danh mục asset cho đúng cấu trúc hiện tại. Không xóa artwork nguồn, sheet gốc hoặc prompt lịch sử cần cho tái xuất/tham chiếu.

Kiểm tra: npm run check đạt; 20 bài frontend và 2 bài PWA production đạt. Đối chiếu trước/sau 12 màn ở 1440×900 và 390×844 (home, voice, cinema, seats, checkout, Highlands, Jollibee, profile, tickets, history, landing, login), chờ font/ảnh và reduced motion. Snapshot geometry/computed style đã chọn không ghi nhận thay đổi ở cả 24 trường hợp; đã xem render mobile và các vùng pixel khác nhau trên desktop, không thấy thay đổi bố cục/nội dung. Có khác biệt raster/paint cục bộ nên không tuyên bố ảnh pixel-identical. Screenshot: artifacts/ui/cleanup-{before,after}-*.png; kết quả đối chiếu: artifacts/local/cleanup-visual-comparison.json. Không chạy/chứng nhận toàn bộ taste gate; chưa deploy.

### 2026-11-23 — Tài khoản, onboarding bắt buộc và quản lý địa chỉ (local chờ duyệt)

Thiết kế luồng đăng ký / đăng nhập bằng số điện thoại, OTP demo công khai 123456. Đăng ký điền tên/email một lần; onboarding riêng ngoài app shell gồm kiểm tra thông tin và địa chỉ đầu tiên + đồng ý chính sách. Phiên mới chưa hoàn tất bị chặn vào main UI kể cả đổi hash/reload; có lối tiếp tục với tư cách khách. Giữ tác vụ đặt vé và route quay lại qua reload. Hồ sơ mở chế độ xem, có Chỉnh sửa/Lưu/Hủy; bỏ sở thích. Địa chỉ có nhãn, chi tiết, khu vực, thêm/sửa/xóa/mặc định. Đăng xuất có khối hồng tương phản, hover/focus và xác nhận; tài khoản/đơn giữ riêng theo số điện thoại, xóa tài khoản/rút đồng ý là hành động riêng. Không có xác thực hoặc backend thật.

GPS thật qua trình duyệt chỉ sau thao tác và cấp quyền, lấy một lần, không theo dõi nền/reverse-geocode. Có thông báo lỗi/từ chối/timeout/không hỗ trợ, nhập tay hoặc gỡ tọa độ. Dialog chính sách mô tả phạm vi dữ liệu demo, mục đích, nơi/thời gian giữ và quyền sửa/xóa/rút đồng ý; checkbox không chọn sẵn, đọc chính sách không tự tick. Giữ version/thời điểm đồng ý. Nguồn và giới hạn pháp lý tại docs/account-flow.md; chưa coi chính sách frontend là chứng nhận tuân thủ pháp luật của dịch vụ thật.

Dùng logo/mascot chào hiện có đúng ngữ cảnh làm quen; không cần tạo artwork bổ sung trong lần này. CSS mới scoped trong Account.module.css. Gỡ 41 selector auth/profile cũ không còn nơi dùng và file styles/account.css; giữ style form dùng chung cho checkout. Sửa vùng auth cuộn riêng vì document app có overflow:hidden; test thao tác wheel để tránh trường/CTA chỉ truy cập được bằng auto-scroll của công cụ. Dialog native giữ focus bên trong và trả về nút mở sau Escape/đóng.

Kiểm tra cuối: npm run check đạt; toàn bộ 25 bài frontend đạt và 2 bài production PWA local đạt. Kiểm tra tài khoản gồm chuẩn hóa +84, OTP sai, tài khoản không tồn tại/trùng, dữ liệu đăng ký điền sẵn, gate onboarding/reload, consent không tự tick, xem/sửa/hủy hồ sơ, CRUD địa chỉ/mặc định, ngăn xóa địa chỉ cuối, đăng xuất/đăng nhập lại, tách/xóa tài khoản, GPS thành công/từ chối/timeout/không hỗ trợ, focus dialog và cuộn form. Luồng booking test giữ suất/ghế qua đăng nhập/onboarding kể cả reload. Render xem ở 1440×900, 1366×768, 390×844, 320×640; chữ/input/CTA không tràn và nội dung dưới truy cập được. Chờ font và ảnh visible decode, reduced motion. Ảnh artifacts/ui/account-{login,register,otp,onboarding-basic,onboarding-address,profile,profile-top,address-editor,policy}-*.png. Không kiểm tra GPS trên điện thoại vật lý; không chạy/chứng nhận toàn bộ taste gate. Chưa push/deploy; luồng mới chờ người dùng duyệt local.

### 2026-11-23 — Tinh chỉnh account theo feedback và bỏ card thừa (local chờ duyệt)

Landing header có Đăng nhập cho khách, Thiết lập cho tài khoản chưa hoàn tất, Mở MiMi khi đã xong. Login/onboarding có Về trang giới thiệu; gate chỉ chặn nội dung app, không chặn landing/login. Đổi Phiên của bạn thành Quản lý tài khoản. Rút gọn label Email/Số điện thoại, bỏ chú thích định danh trong form. Đăng nhập và đăng ký cùng bắt đầu bằng số điện thoại; tên/email chỉ hỏi một lần ở onboarding, số điện thoại điền sẵn. Bỏ hoàn toàn card giới thiệu thêm trong login theo feedback mới nhất; không dùng nội dung để lấp chiều cao.

Form hai tab cùng cấu trúc, vị trí/card/CTA ổn định. Auth vẫn cuộn được bằng wheel/focus khi màn thấp nhưng không hiện thanh cuộn hệ thống ở giữa khung. Onboarding có header riêng, lời chào theo tên, khối mascot tím, preview thông tin theo nội dung nhập và tiến trình hai bước; mobile chuyển thành lời chào gọn phía trên, grid track theo nội dung để không chồng lên form. Chưa coi hướng mới là đã được người dùng duyệt.

GPS bổ sung Photon/komoot reverse-geocoding từ OpenStreetMap, chỉ một request theo thao tác và thông báo gửi tọa độ ngay trước nút. Tự điền địa chỉ/khu vực, cho sửa lại; giữ trường vừa nhập trong lúc chờ. Lỗi/timeout/không có kết quả giữ vị trí và cho nhập tay, không bịa địa chỉ hoặc fallback sang IP. Có attribution, hủy request khi đóng/gỡ vị trí, cập nhật chính sách về chia sẻ tọa độ/IP với dịch vụ tra địa chỉ. Không gửi tên/email/số điện thoại. Chính sách/giới hạn sử dụng nguồn ghi trong docs/account-flow.md.

Kiểm tra: npm run check đạt; toàn bộ 28 bài frontend đạt; 2 bài PWA đạt. Sau chỉnh gọn tiêu đề mobile/nút landing, chạy lại 2 bài liên quan đều đạt. Test thêm landing↔login↔onboarding chưa hoàn tất, giữ vị trí card/CTA qua đổi tab, không cần cuộn auth ở desktop 1440×900/1366×768, mobile 390×844/320×640 vẫn cuộn và không tràn ngang. GPS mock xác nhận điền đủ hai trường, lỗi mạng không mất nội dung, phản hồi chậm không ghi đè người đang gõ. Đã xác minh HTTP200/CORS của Photon trong Chrome bằng tọa độ mẫu công khai (không vị trí thật của người dùng); kết quả có tên đường/khu vực. Đã xem render login desktop/mobile, onboarding desktop/mobile, dialog địa chỉ; font/ảnh decode xong, reduced motion. Ảnh artifacts/ui/account-refined-{login,register}-*.png và account-onboarding-*.png. GPS trên điện thoại vật lý và full taste gate chưa kiểm tra. Chưa push/deploy.

### 2026-11-23 — Onboarding vừa viewport và rút gọn nội dung theo duyệt mới

Giữ hướng onboarding mascot tím đã được người dùng duyệt. Desktop chia khoảng còn lại sau header cho mascot/form, dùng hai cột cho các ô phù hợp, gộp CTA/quay lại thành một hàng; không dùng scale/zoom hoặc sticky đè trường nhập. Mobile gọn lời chào, giữ ô nhập và nút đủ kích thước, vẫn cuộn khi chiều cao/nội dung không đủ. Bỏ đoạn dẫn của cả hai bước, bỏ stepper trùng với thanh tiến trình và bỏ nút Để sau/khách. Về trang giới thiệu vẫn hoạt động, không bỏ qua điều kiện hoàn tất tài khoản.

Tên/SĐT/email đều cần có với dấu *, email có required và kiểm tra định dạng ở form/điều kiện hoàn tất; tên truy cập của các ô giữ ổn định. Card bên mascot hiển thị tên và email/SĐT hoặc địa chỉ đang nhập; bỏ Góc riêng đang thành hình/Thêm một nơi thân quen. Bước 2 ghi Địa chỉ. Địa chỉ xếp nhãn/chi tiết/khu vực trước nút GPS; bỏ mô tả xử lý dài ở form, giữ giải thích trong chính sách. Giữ status tìm địa chỉ, sai số, Gỡ vị trí, attribution và trạng thái lỗi. Thu gọn ô đồng ý kèm link mở chính sách; không tick sẵn.

Kiểm tra viewport bổ sung xác nhận CTA và toàn bộ form địa chỉ không cần cuộn ở desktop 1440×900/1366×768 sau kết quả GPS (sai số mẫu 58m). 390×844 và 320×640 không tràn ngang, CTA/nội dung dài vẫn truy cập được; ô Email trống bị chặn và các trường có required. Đã xem ảnh account-fit-gps-1366.png và account-onboarding-basic-390.png sau font/ảnh tải xong, reduced motion. Các ảnh account-fit-gps-*.png ghi trạng thái GPS theo fixture, không phải vị trí thật. Toàn bộ taste gate và GPS điện thoại vật lý chưa kiểm tra; chưa push/deploy.

Kết quả hồi quy cuối đợt này: npm run check đạt; toàn bộ 29 bài frontend và 2 bài PWA production local đạt. Không phát sinh backend hoặc deploy.


### 2026-11-23 — iPhone/PWA tự phóng to khi focus ô nhập

Ảnh người dùng cho thấy zoom khi chạm ô text Voice. CSS composer mobile đang đặt 12px (desktop 13px); thêm chuẩn nền tảng form 16px ở max-width800 hoặc pointer:coarse, áp dụng input/textarea/select trừ checkbox/radio/range/hidden. Rule !important có chủ đích để thắng các breakpoint và CSS Module thu nhỏ form. Giữ nguyên meta viewport, không thêm user-scalable=no hoặc maximum-scale=1; không scale ngược chữ hoặc ép zoom bằng JavaScript.

Tham chiếu kỹ thuật: https://docs.flutter.dev/ui/accessibility/web-accessibility — tài liệu chính thức mô tả mức font tối thiểu16px để tránh iOS Safari tự zoom khi focus. Đây là cơ sở chẩn đoán từ CSS và ảnh, chưa xác nhận bằng iPhone vật lý.

Kiểm tra npm run check đạt. 13 bài account/Voice hồi quy đạt; bài mobile-inputs mới đạt sau khi sửa fixture chọn đúng màn có ô nhập (Voice, Highlands có giỏ, checkout, hồ sơ chỉnh sửa, login). Xác nhận computed font>=16px ở320/390 và touch1024, không tràn ngang sau focus, meta viewport vẫn cho zoom người dùng. Hai bài PWA production local đạt. Đã xem ảnh artifacts/ui/mobile-input-focus-390.png sau font/ảnh visible decode và hai frame paint, reduced motion; hồi quy Voice có desktop1440/mobile. Chrome không tái hiện được đầy đủ bàn phím/zoom native iOS, cần kiểm tra thiết bị thật sau khi phát hành. Bản sửa mới ở local, chưa push/deploy.

### 2026-11-23 — Chuyển thẻ cài MiMi vào vị trí CTA hero

Theo yêu cầu khi đã có luồng đăng nhập, bỏ CTA Khám phá bản demo ở hero và chuyển InstallCard từ dưới mascot sang đúng vị trí đó trong cột nội dung. Giữ một thẻ, nút xem cách MiMi giúp bạn bên dưới và lối đăng nhập trên header; không đổi logic native install, hướng dẫn hoặc standalone. CTA ở phần cuối trang chưa thay trong phạm vi yêu cầu vị trí hero này.

npm run check đạt; 5 bài landing/install đạt, gồm cài accepted/dismissed/error/standalone, dialog/focus và responsive. Đã xem render desktop1366/mobile390, ảnh artifacts/ui/landing-entry-{1366,390}.png sau font/ảnh tải và reduced motion; bộ test còn kiểm tra1440/1024/768/320. Không chạy lại full taste gate; chưa push/deploy.


### 2026-11-23 — Landing Product Showcase, ảnh sản phẩm thật và motion

Theo brief mới: giữ nhận diện/UI đã duyệt, đổi câu chuyện từ đặt vé sang sản phẩm MiMi. Thêm showcase đa thiết bị Web/PWA, MiMi AI, Dynamic UI và ba module vé phim/Jollibee/Highlands, thông điệp tiếp tục mở rộng. Sáu ảnh WebP chụp route thật bằng Chrome; bố trí desktop/phone và card dịch vụ, không tạo UI giả bằng imagegen. Tái xuất bằng frontend/scripts/capture-landing.mjs; PNG nguồn trong artifacts/showcase/. Hero giữ mascot và thẻ cài ở cột nội dung; CTA cuối đổi Bắt đầu cùng MiMi.

Bỏ nhãn demo/mô phỏng/minh họa trên các màn hiện có và metadata landing theo yêu cầu mới. Giữ thông tin thực tế: Voice/Jollibee/thanh toán đang phát triển, tài khoản trên thiết bị, chưa phát hành vé/gửi đơn tới cửa hàng. Nút giả lập thành công đổi thành lưu lựa chọn; mã mới dùng MIMI-. Không đổi API/backend hay biến việc lưu lựa chọn thành giao dịch đã thanh toán. Giữ storage keys cũ để không mất dữ liệu; tên kỹ thuật/comment lịch sử không bị đổi hàng loạt.

Motion: hero entrance, section reveal một lần qua IntersectionObserver, keyframes thiết bị nổi/quỹ đạo thở/sao xoay, hover card và ảnh. Reduced motion tắt animation/reveal; listener đổi media bảo đảm section không bị giữ ẩn. Không scroll-jacking. Bổ sung test điều hướng/focus với motion bật và chuyển reduced motion.

Kiểm tra: npm run check đạt (TypeScript, lint, production build). Full UI chạy 31 bài: 30 đạt, một bài booking-layout chạm timeout30s khi chụp nhiều ảnh; chạy riêng lại với timeout60s đạt trong6.3s. Tất cả31 bài có kết quả đạt sau lần chạy lại; không coi lần full suite là sạch timeout. Kiểm tra landing/install, auth/onboarding, Highlands/Jollibee, hội thoại, input mobile, layout và seat algorithm. Playwright dùng config tạm trỏ server local5180 vì các cổng cũ không truy cập được; config tạm đã xóa.

Đã xem ảnh thực tế desktop1440 và mobile390/320, sau tải font/asset với reduced motion; test responsive thêm1366/1024/768. Ảnh landing-entry-*, landing-landing-{platform,story,dynamic,everyday,questions}-*, landing-product-platform.png trong artifacts/ui/. Nội dung mobile được cuộn đầy đủ, không ép các section dài vừa viewport. Không chạy lại full taste gate, performance/accessibility audit hoặc PWA native install; không xác nhận trên điện thoại vật lý. Chưa push/deploy.

### 2026-11-24 — Dynamic UI First / Voice First cho web và mobile

Theo trao đổi được duyệt: giữ nhận diện và card tím MiMi, thay bố cục chat/cột mascot bằng card phản hồi nằm ngang gọn và vùng tác vụ trực tiếp trên nền. Trên mobile card có mascot, lời hiện tại và các điều khiển riêng; nội dung dài cuộn trong vùng chính. Thanh mở nhập/lịch sử có hàng riêng, không phủ sơ đồ hoặc form. Dialog native giữ draft khi đóng, Escape trả focus về nút mở; bổ sung focus textarea rõ ràng sau lỗi autofocus phát hiện trong kiểm thử.

Luồng cinema mới chọn rạp trước, nhớ phim đã được nhắc và bỏ bước chọn phim lặp lại sau khi chọn rạp. Phim chưa biết dẫn tới danh mục sau rạp. Thêm catalog CinemaTaskSurface có kiểu theaters/movies/times/seats/review, nối với controller ở page. So sánh số ghế trống/ghế liền nhau chỉ mở khi hỏi/chạm gợi ý. Fixture dùng chung giữa thống kê và sơ đồ; có suất hết chỗ và phim chưa có lịch. Đổi rạp/phim/suất bỏ ghế cũ, sửa bước và mở dialog giữ lựa chọn. Thông tin trong Booking mặc định không còn được coi là người dùng đã chọn.

Theo feedback tiếp theo cùng phiên: bỏ cụm khẩu hiệu, tiêu đề chào và đoạn hướng dẫn cách sử dụng trên màn bắt đầu, bỏ mô tả demo lặp ở dưới, bỏ eyebrow trang trí đầu tác vụ; chỉ giữ heading cho screen reader trên màn chào. Người dùng vào thẳng lựa chọn. Desktop bước ghế gộp tiêu đề/điều hướng một hàng, thông tin vé cạnh sơ đồ để thấy đủ ghế và CTA ở1366×768.

Phạm vi vẫn là frontend: controller intent hữu hạn, chưa nối LLM hoặc giao thức/schema ngoài; không có speech recognition, API rạp, giữ chỗ hoặc giao dịch thật. Voice khi bật ghi chưa thu âm; lịch/ghế ghi giới hạn mô phỏng ở nơi liên quan. Danh mục hiện có ba phim mẫu, Trại Giam Hạnh Phúc được ghi nhớ nhưng không bịa lịch/poster khi chưa có dữ liệu. Không thêm dependency, không push/deploy.

Kiểm tra: npm run check đạt (TypeScript, ESLint, production build). Bộ31 bài frontend đạt; sau feedback bỏ copy và chỉnh layout cuối, chạy lại11 bài liên quan (flows, mobile-inputs, viewport, voice-interaction) đều đạt. Ca mới gồm giữ phim/số người, so sánh chỉ khi yêu cầu, ghế khớp thống kê, đổi rạp bỏ ghế, gián đoạn pending, phim/lịch trống, giờ không hợp lệ, phục hồi lựa chọn, dialog/draft/focus/Escape. Có lỗi focus textarea ở lần chạy đầu đã sửa, không bỏ assertion.

Đã xem screenshot sau font/ảnh tải và reduced motion: desktop1440×900/1366×768, mobile390×844/320×640. Ảnh artifacts/ui/dynamic-{welcome,times,comparison,seats,review,input}-{width}.png. Kiểm thử xác nhận sơ đồ cuộn ngang tới F10, CTA xem lại/tiếp tục truy cập được và không tràn ngang tài liệu. Đã xem riêng ảnh welcome390 sau bỏ copy, seats1366 đủ sáu hàng ghế và review320 sau cuộn tới CTA. Không chạy full taste gate, audit accessibility/performance, PWA lifecycle hoặc kiểm tra bàn phím/iOS trên thiết bị thật.

Kết nối server/Chrome trong sandbox bị timeout trước khi vào trang; kiểm thử thành công với Chrome và server local5194 ngoài sandbox, dùng config tạm đã xóa. Không coi các lỗi kết nối ban đầu là lỗi ứng dụng.

### 2026-11-24 — Lời hiện tại trong card tím, bỏ tiêu đề lặp và thử thay stepper

Theo feedback mới: chuyển câu hỏi hiện tại vào chính card tím dưới waveform, bỏ heading lớn lặp bên dưới. Card dùng một phụ đề có người nói: Bạn khi vừa gửi yêu cầu đang xử lý, MiMi khi có câu trả lời. Không nối nhiều câu cũ vào card; xem lại qua lịch sử. Focus khi chuyển tác vụ tới câu trong card, subtitle dài có giới hạn vùng đọc và cuộn, không đẩy điều khiển ra ngoài.

Xóa “Chọn nơi bắt đầu buổi hẹn. Phim bạn đã nhắc vẫn được ghi nhớ”, mô tả danh mục lặp rạp và các câu giải thích giữ lựa chọn trong dialog. Lời dẫn controller rút còn câu hỏi cần trả lời, giữ thông báo lỗi và giới hạn nghiệp vụ. Không phát sinh ASR/TTS hoặc backend.

Thử bỏ stepper cố định khỏi màn chính vì người dùng đang cân nhắc trade-off. Thay bằng chip lựa chọn thực tế (phim/rạp/giờ/ghế), bấm để sửa, không liệt kê bước tương lai bị khóa. Thông tin số người vẫn hiện. Ghi trong chuẩn là phương án để xem thử, không coi người dùng đã duyệt riêng việc bỏ stepper.

Kiểm tra npm run check đạt.11 bài liên quan (voice-interaction, flows, viewport, mobile-inputs) đạt, gồm sửa rạp qua chip vẫn bỏ ghế cũ/giữ số người, phân biệt lượt Bạn/MiMi trong pending, dialog và luồng đặt vé. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Xem ảnh dynamic-theaters-{1440,390}.png và dynamic-seats-1366.png sau font/ảnh tải, reduced motion: card/câu hỏi rõ, không còn mô tả/stepper, mobile thấy đủ ba lựa chọn rạp, desktop vẫn thấy đủ sáu hàng ghế và CTA. Test responsive thêm1366×768/320×640, xem lại/nhập dài truy cập được. Không chạy lại full taste gate, PWA lifecycle hoặc kiểm tra thiết bị thật; chưa push/deploy.

### 2026-11-24 — Đổi chỗ hành động và nhập yêu cầu xổ tại chỗ

Theo ảnh/yêu cầu mới: Nhập yêu cầu chuyển sang trái, Xem nội dung trao đổi sang phải trên cả web/mobile. Thay dialog nhập bằng disclosure ngay trong thanh dưới, animate grid mở/thu gọn200ms và tắt animation với reduced motion. Không có backdrop hoặc focus trap cho nhập, tác vụ vẫn tương tác được. Lịch sử tiếp tục dùng dialog.

Disclosure có aria-expanded/aria-controls; phần thu gọn có inert và aria-hidden để không nhận focus. Mở tự focus textarea, Escape hoặc bấm lại thu gọn giữ draft, gửi thu gọn và trả focus phù hợp. Textarea16px, giới hạn500 ký tự, ô dài cuộn trong trường; nút gửi có tên truy cập và vô hiệu khi chỉ có khoảng trắng. Thanh dưới chiếm chỗ thật, giới hạn chiều cao và có cuộn khi cần, không phủ CTA/form/sơ đồ.

npm run check đạt.5 bài voice/mobile-inputs đạt; bổ sung xác nhận vẫn chọn rạp được khi vùng nhập mở và giữ draft, CTA xem lại đơn cùng nút gửi đều truy cập được khi mở nhập; chạy lại4 bài voice đạt. Kiểm tra1440×900/1366×768/390×844/320×640, reduced motion, đợi font/ảnh tải. Đã xem ảnh dynamic-input-{1440,390,320}.png; bản320 sau cuộn thấy đầy đủ CTA, ô nhập và nút gửi. Test xác nhận thứ tự nút trái/phải và không có dialog khi mở nhập. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Không kiểm tra bàn phím native iOS, full taste gate hoặc PWA lifecycle; không push/deploy.

### 2026-11-24 — Enter để gửi yêu cầu

Bổ sung handler trên textarea: Enter gửi qua cùng form submit với nút; Shift+Enter xuống dòng. Bỏ qua Enter khi native isComposing hoặc keyCode229 của IME; key repeat không gửi lặp. Nội dung chỉ có khoảng trắng tiếp tục không gửi. Không đổi bố cục/disclosure hoặc backend.

npm run check đạt.5 bài Voice đạt, gồm ca mới kiểm tra Enter chỉ tạo một lượt trao đổi, Shift+Enter giữ newline, composition/keyCode229 và nội dung trắng không gửi, trên1440 và390. Bộ render hồi quy chạy1440/1366/390/320 sau font/ảnh tải, reduced motion; giữ truy cập CTA/nút gửi. Chrome/server local5196 ngoài sandbox; config tạm đã xóa. Không xác minh bộ gõ/bàn phím native trên điện thoại thật; chưa push/deploy.

### 2026-11-24 — Vừa khung phim/suất và căn trục sơ đồ ghế

Theo ba ảnh phản hồi: poster chọn phim đang giãn theo bề rộng làm phần tên/hành động xuống dưới; chuyển desktop rộng sang thẻ poster cạnh thông tin. Cửa sổ761–1100px dùng poster120px phía trên thông tin để tránh cột chữ quá hẹp. Mobile giữ thẻ ngang. Card phản hồi desktop đang có tác vụ dùng mascot64px, giảm khoảng cách giữa card/ngữ cảnh/tác vụ; lịch chiếu giảm padding/gap và giữ nút rõ. Không scale/zoom toàn trang, không ép chiều cao nội dung mất dữ liệu.

Sơ đồ ghế: giữ cấu trúc thông tin/CTA bên trái và ghế bên phải trên desktop; giảm khoảng cách hàng và khoảng trống quanh màn hình ở cửa sổ thấp, ghế desktop34px ởmax-height800, mobile vẫn40px. Desktop hẹp 761–1100 bỏ phần phim/rạp/suất bị lặp trong cột tổng kết vì chip ngữ cảnh đã có, dành chỗ cho số người/tổng tiền/CTA. Màn nhỏ vẫn cuộn đầy đủ, không dùng sticky phủ nội dung.

Ghi chú dưới sơ đồ có bề rộng và trục giữa theo cụm ghế. Chỉ thêm “Cuộn ngang để xem đủ ghế” khi ResizeObserver đo scrollWidth > clientWidth+1, theo cả khung cuộn và sơ đồ, cập nhật khi resize. Chú thích Trống/Đang chọn/Đã đặt thay ký hiệu Unicode bằng swatch có màu/viền/hình dáng khớp nút ghế; màu dùng cùng CSS variables để tránh lệch giữa chú thích và dữ liệu.

Kiểm tra npm run check đạt.6 bài voice-interaction đạt sau sửa; sau chỉnh riêng thẻ1024 chạy lại ca viewport đạt. Ca mới dùng tên phim dài và ngữ cảnh đã chọn đủ, kiểm tra3 thẻ phim và nút so sánh suất nằm trong viewport ở1440×900/1366×768/1280×720/1024×768. Desktop rộng kiểm tra đủ F10, CTA, ghi chú không cần cuộn; so màu swatch Đã đặt với ghế B4 và trục ghi chú/sơ đồ lệch<2px. Resize390→1440 xác nhận nhắc cuộn hiện rồi ẩn theo tràn thật. Ban đầu ca viewport phát hiện ghế/ghi chú bị cắt ở1280×720 và CTA1024; đã sửa bố cục thay vì bỏ kiểm tra tương ứng. Sửa fixture reset phiên giữa các kích thước vì navigation cùng hash không tạo phiên mới.

Đã xem ảnh sau font/ảnh tải với reduced motion: dynamic-fit-movies-{1440,1280,1024}, dynamic-fit-times-{1440,1280}, dynamic-fit-seats-{1440,1280,1024} và dynamic-seats-390. Có ảnh bổ sung1366; bộ hồi quy còn render320×640 và kiểm tra nhập/CTA vẫn truy cập. Các ảnh dynamic-fit-* tại artifacts/ui/. Chrome/server local5196 ngoài sandbox, config tạm đã xóa. Không chạy full taste gate, accessibility/performance audit hoặc thiết bị thật; chưa push/deploy.

### 2026-11-24 — Xóa mép chữ nhật quanh mascot onboarding

Ảnh người dùng cho thấy đường ngang/mảng chữ nhật phía sau mascot. PNG callIdle-v3 có alpha trong suốt đúng; nguyên nhân là radial-gradient(circle) của setupMascot bị cắt bởi vùng flex rộng/thấp trên desktop. Đổi riêng halo sang radial-gradient(ellipse closest-side, ... transparent): gradient kết thúc trong suốt tại biên vùng chứa, giữ nguyên artwork và tỷ lệ mascot, không sửa asset hoặc bố cục.

npm run check đạt. Bài account forms/dialogs responsive hiện có đạt, render1440×900/1366×768/390×844/320×640 với reduced motion và đợi font/ảnh. Đã xem account-onboarding-basic-1366.png và account-onboarding-basic-390.png: nền quanh mascot tan đều, không còn mép chữ nhật. Không thêm test chép CSS, không chạy full taste gate hoặc thiết bị thật. Chrome local5196 ngoài sandbox; config tạm đã xóa. Chưa push/deploy.

### 2026-11-24 — Rà soát copy toàn giao diện

Theo yêu cầu xóa mô tả vô nghĩa trên toàn hệ thống, rà các page/component đang render: trang chủ, shell/cột companion, cinema/chọn ghế, Calling, Highlands/Jollibee, checkout, vé/đơn/hội thoại, đăng nhập/onboarding/hồ sơ, landing và cài PWA. Không blanket-delete mọi paragraph: giữ dữ liệu món/phim, lỗi/phục hồi, hướng dẫn cần thiết, consent/quyền riêng tư và trạng thái chưa tích hợp/chưa giao dịch.

Các thay đổi chính: cinema đổi “Một chiếc hẹn với điện ảnh” thành Chọn phim, bỏ lời dẫn và bong bóng chào giả lập; Highlands bỏ banner cà phê và mô tả chọn món lặp, Jollibee dùng trạng thái Chưa hỗ trợ đặt món; shell bỏ khẩu hiệu/đoạn chào và đổi gợi ý thành đường dẫn dịch vụ. Home bỏ eyebrow/đoạn mời, tiêu đề banner gọi đúng dịch vụ, bỏ thẻ sở thích không có trường sở thích tương ứng và ghi chú rỗng. Điều chỉnh grid còn4 hàng, giới hạn hàng phim/banner để không giãn thành khoảng trống lớn. Library empty state nói rõ Chưa có vé/đơn/hội thoại và CTA cụ thể. Login dùng Đăng nhập/Đăng ký tài khoản, chỉ hiện mô tả số điện thoại ở bước xác nhận; onboarding bỏ đoạn “Chỉ một lần...” và lời chú thích sửa sau, giữ tên/preview thật. Checkout bỏ mô tả lặp về thông tin đơn, giữ đúng phạm vi thay đổi và trạng thái thanh toán. Calling rút gợi ý thành tên tác vụ, bỏ caption lặp và câu đệm ở phản hồi có dữ liệu.

Landing giữ giải thích sản phẩm/thương hiệu và hướng dẫn cài hữu ích; rút câu đệm, bỏ lời chào giả lập, mô tả cá tính chung chung và khối roadmap không có hành động. Thay copy nói như đang nghe thành trạng thái Voice đang phát triển. Sáu ảnh showcase được chụp lại từ app để không lưu mô tả cũ trong ảnh; sửa script capture theo luồng Calling chọn rạp trước hiện tại. Artwork gốc, nhận diện và logic dữ liệu giữ nguyên.

Kiểm tra npm run check đạt. Full33 bài frontend đạt; sau điều chỉnh hàng home/copy link cuối chạy lại2 bài viewport đạt. Bao gồm có/không có dữ liệu, login/onboarding/GPS/consent, filters/ghế/checkout, Calling/Enter/IME, mobile input, landing/install. Cập nhật locator theo tên chức năng; không viết test chỉ để cấm chuỗi copy. Đã xem showcase home-desktop/cinema/highlands và ảnh onboarding390 sau font/ảnh tải, reduced motion; full tests render1440/1366/1024/768/390/320 tùy luồng. Bộ screenshot mới ở artifacts/showcase và public/showcase, không dùng imagegen.

Không chạy full taste gate, PWA production lifecycle hoặc kiểm tra thiết bị thật; không push/deploy. Chrome và server local5197 ngoài sandbox, config test tạm đã xóa. Không coi cập nhật copy là đã nối API/AI/thanh toán thật.

### 2026-11-24 — Điều hướng sau đăng xuất

Đổi đích của signOut từ home sang landing theo yêu cầu. Giữ dialog xác nhận và cơ chế dọn phiên. Kiểm thử Chrome đạt: hủy đăng xuất giữ profile, xác nhận về landing có link Đăng nhập, reload vẫn landing/chưa đăng nhập, đăng nhập lại giữ đúng địa chỉ và dữ liệu tách biệt giữa tài khoản. npm run check đạt. Thay đổi điều hướng, không đổi layout; không chạy lại audit hình ảnh desktop/mobile hoặc full suite. Config kiểm thử tạm đã xóa.

### 2026-11-24 — Khôi phục chất MiMi, chỉnh landing theo viewport

Feedback mới làm rõ việc dọn copy chỉ nhắm vào lời dẫn lặp/header màn tác vụ. Khôi phục homepage: eyebrow trợ lý, câu hỏi chào thân thiện có tên thật, banner Hẹn nhau ở rạp với lời mời Chọn phim cùng MiMi, thẻ làm quen/tài khoản và cột companion có slogan/lời dẫn/gợi ý gần gũi. Sidebar có caption và lời chào khách như hướng cũ. Thẻ cuối trang nói đúng thông tin/địa chỉ đang hỗ trợ, không tái tạo chức năng sở thích chưa có. Grid dashboard thêm lại hàng thẻ và cân chiều cao để không trống. Empty state vé/hội thoại và heading sau lưu lựa chọn có lại lời văn MiMi; CTA và trạng thái chưa giao dịch vẫn rõ. Giữ các thay đổi tài khoản/đăng xuất, Calling, chọn ghế và header dịch vụ đã duyệt; không rollback nguyên file hay đưa lại cụm tiêu đề–mô tả–bong bóng lặp ở cinema.

Landing giữ logo/mascot/font/palette: tổ chức sáu chương theo chiều cao dưới header sticky; hero đủ nội dung ngay khi vào desktop. Tính kích thước khối thiết bị theo chiều cao khả dụng; khối ghế gọn hơn nhờ giới hạn chiều rộng và bỏ hướng dẫn lặp. Menu cuộn đúng vùng landing, tính chiều cao header và chuyển focus, tránh scrollIntoView kéo cả document ra ngoài khung. Root landing fixed trong app frame. Mobile/tablet dọc vẫn cuộn tự nhiên khi nội dung dài; FAQ và thẻ cài được mở rộng, không đặt chiều cao khóa hoặc cắt nội dung. Không scroll-jacking.

Copy giới thiệu dùng tiếng Việt quen thuộc thay PWA/Web & PWA/Voice First/Dynamic UI. Giải thích qua đổi giờ, chọn phim, ghế cạnh nhau, thêm màn hình chính; giữ giọng nói đang phát triển. Không đổi auth/backend/thanh toán. Sáu showcase được xuất lại từ app thật bằng script capture, reduced motion và đợi font/ảnh.

Kiểm tra: full34 bài frontend đạt (tài khoản/GPS/dialog, booking, nhập/chạm/Enter/IME, install, empty state, responsive). Bổ sung bài đo tất cả chương desktop và điểm đến menu ở1920×1080/1440×900/1366×768/1024×768; bài landing responsive chụp thêm768×1024/390×844/320×640, kiểm tra motion/FAQ/menu/preview. Sau tinh chỉnh hình thiết bị cuối chạy lại bộ landing. npm run check đạt. Xem render thực tế hero/platform/dynamic/home1366, home1440 và home mobile390, asset/font tải xong; screenshot ở artifacts/ui và artifacts/showcase. Không chạy full taste gate, PWA production lifecycle hoặc thiết bị vật lý; chưa push/deploy.

Bộ landing chạy lại sau tinh chỉnh cuối:4/4 đạt. Config và script chẩn đoán tạm đã xóa; server preview local5197 vẫn giữ để xem.

### 2026-11-24 — Landing: giữ viewport, khôi phục sức trình diễn

Theo hướng người dùng duyệt, tăng tiêu đề hero từ tỷ lệ theo chiều cao nhỏ lên clamp kết hợp chiều rộng/chiều cao, tối đa112px; giữ mobile theo cỡ riêng. Bù không gian bằng khoảng cách và CTA phụ trên laptop thấp. Tăng heading các chương/phần kết, trả lại mascot và lời nhắn cạnh CTA kết. Khối thiết bị dùng desktop86% và phone25% chồng góc, tăng diện tích ảnh, giới hạn theo chiều cao khả dụng; cột heading rộng hơn để không xuống dòng thứ ba ở1920. Không thay copy chính, homepage hay nghiệp vụ.

Motion thuần CSS: dòng tiêu đề/lead/CTA vào lệch nhịp; mascot nổi chậm, vòng quỹ đạo thở. Thiết bị reveal một lần khi đến chương, sau đó nổi nhẹ; FAQ khi mở và nút hover có phản hồi. Chỉ transform/opacity, không đổi geometry hoặc điều khiển cuộn; reduced motion tắt animation/transition. Không thêm dependency/artwork.

Kiểm tra:4/4 bài landing sau thay đổi cuối đạt;3 bài install liên quan đạt. Bao gồm đo chiều cao sáu chương và menu/focus ở1920×1080/1440×900/1366×768/1024×768, responsive768×1024/390×844/320×640, preview ghế, FAQ, chuyển reduced motion lúc đang chạy. Mở Chrome với motion thật, đo transform mascot thay đổi giữa hai thời điểm, document vẫn scrollY0, bật reduce dừng animation. Xem ảnh hero/platform/kết1366 và1920, mobile390; ảnh1920 được đợi decode PNG và hai animation frames trước khi chụp. Ảnh cuối artifacts/ui/landing-presentation-*-1920.png; ảnh motion1440 ở landing-presentation-motion-*.png. npm run check đạt. Không chạy lại full34 bài app, full taste gate, performance benchmark hay thiết bị vật lý; chưa push/deploy.

### 2026-11-24 — Hoàn thiện login/onboarding và chiều cao form địa chỉ

Login dùng lại artwork MiMi: lời chào Chào bạn, MiMi đây!, mô tả ngắn về điện ảnh/cà phê, vòng sáng và hai chi tiết dịch vụ. Không tạo asset mới vì bộ gốc đủ dùng. Bỏ nhãn Tài khoản lưu trên thiết bị và câu lặp dưới SĐT khỏi màn chính; thêm nút Chính sách dữ liệu mở dialog, đóng giữ dữ liệu nhập và trả focus. Thông tin lưu trữ/xác minh trong chính sách và thông báo bước mã xác nhận vẫn đúng thực tế; không thêm backend hoặc gửi SMS. Copy lỗi tài khoản rút gọn nhưng giữ hướng phục hồi. Đăng nhập/đăng ký dùng cùng chiều cao và vị trí hành động.

Onboarding khôi phục lời chào gần gũi theo feedback mới, giữ preview tên/email/địa chỉ thật; thêm quỹ đạo nhẹ quanh mascot. Bước thông tin có email riêng một hàng, cân lại chiều cao hai card. Nút tiến tới có mũi tên trong vòng tròn và padding rõ. Bước địa chỉ: nút Quay lại có viền/vùng bấm>=48px, bên trái desktop; nút bắt đầu bên phải. Mobile xếp CTA chính trước, Quay lại full-width phía dưới. Không sticky đè form.

Feedback tiếp của người dùng chỉ đúng ảnh address1440 còn quá cao: bỏ hàng grid kéo hết viewport ở riêng bước địa chỉ, cho hai card tăng theo nội dung và thẳng mép. Form trống giảm từ khoảng796px ở ảnh người dùng xuống512px, khoảng dưới CTA chỉ còn padding card. Khi có GPS/status/form lỗi vẫn tăng theo nội dung và có vùng cuộn nếu cần. Không áp dụng co chiều cao lên bước thông tin hoặc profile.

Kiểm tra11 bài liên quan tài khoản/mobile đạt (10 bài ban đầu gồm9account+1mobile, sau đó thêm bài policy từ login). Sau chỉnh chiều cao địa chỉ, chạy lại2 bài responsive/GPS đạt; sau bổ sung assertion khoảng dưới CTA<=32px chạy lại bài responsive đạt. Kiểm tra email dưới SĐT, vị trí/target hai nút, lưu thông tin khi quay lại, validation/GPS/lỗi/consent và dialog/focus. Render1440×900/1366×768/390×844/320×640 với reduced motion, chờ font/ảnh; đã xem register1440/320, onboarding basic1366/390 và address1440/390, GPS1366. Ảnh artifacts/ui/account-*.png. npm run check đạt. Không chạy full suite app/taste gate/thiết bị vật lý; không push/deploy. Config test tạm được xóa sau kiểm tra.

### 2026-11-24 — Đính chính căn mép onboarding theo ảnh người dùng

Người dùng làm rõ cao hơn là mép form địa chỉ cao hơn card MiMi, không phải yêu cầu thu nhỏ hai card. Bỏ nhánh grid auto-height mới thêm; trả card MiMi desktop về chiều cao lớn trước đó (680px ở1440×900, thích ứng theo phần màn khả dụng). Form và card MiMi dùng cùng giới hạn chiều cao/căn giữa hàng nên ngang cả mép trên/dưới. Giữ nội dung và vùng cuộn an toàn khi có GPS/lỗi. Thay quy ước ôm nội dung của ghi chú trước bằng căn mép với card MiMi.

Nút Tiếp tục đến địa chỉ có chiều rộng theo nội dung, căn phải, bỏ vòng tròn quanh mũi tên ở riêng bước1. Nút Bắt đầu cùng MiMi giữ bên phải nút Quay lại nhưng nội dung chữ/arrow gom về phải. Mobile tiếp tục dùng hai nút xếp dọc và đủ vùng bấm.

Hai bài responsive account và GPS đạt sau thay đổi; bổ sung kiểm tra nút ngắn/cạnh phải theo ô email, hai card cùng y/height và card giữ kích thước lớn. Bỏ assertion khoảng dưới CTA<=32px vì xuất phát từ cách hiểu sai yêu cầu. Đã xem ảnh1366 bước1,1440 địa chỉ,390 địa chỉ với font/ảnh tải và reduced motion; npm run check đạt. Không chạy full suite/taste gate; chưa deploy. Ảnh account-onboarding-basic-1366.png và account-onboarding-address-1440.png cập nhật trong artifacts/ui.

### 2026-11-24 — Đồng bộ hai bước onboarding và căn tâm hàng hành động

Lấy bước địa chỉ làm chuẩn: bỏ căn giữa dọc riêng bước thông tin và giới hạn620px riêng của bước1. Hai bước dùng cùng card680px tối đa, padding26px, progress/header/form ở cùng vị trí. Giữ email một hàng riêng, nút tiếp tục ngắn bên phải, CTA bắt đầu căn chữ bên phải. Mascot cả hai bước dùng chung max-height300px thay vì bước2 chỉ245px; mobile giữ bố cục riêng.

Form ngoài cùng là flex-column để khoảng trống co giãn nằm giữa nội dung và hàng hành động, không giãn khoảng cách các ô địa chỉ. Hàng hành động và thẻ thông tin bên trái có cùng vùng cao76px, cùng padding đáy để nút54px được căn tâm ngang với thẻ76px. Không sticky/absolute overlay; nội dung dài/GPS/lỗi vẫn cuộn và CTA nằm sau consent.

Ba bài responsive account, GPS feedback và đồng bộ anchors đạt. Bài mới kiểm tra tiêu đề/ô đầu không đổi y khi chuyển bước, đường tâm nút và thẻ thông tin lệch<=1px ở1440×900/1366×768, quay lại giữ tên. Khi đo chuyển con trỏ ra ngoài để không tính hover nâng nút. Bài responsive chụp thêm390×844/320×640 và kiểm tra nút/consent/dialog truy cập được. Đã xem ảnh basic1366, address1440 và GPS1366 sau font/ảnh tải, reduced motion; npm run check đạt. Không chạy full suite/taste gate/thiết bị vật lý, không deploy. Config kiểm thử tạm được xóa.

### 2026-11-24 — Thay thông báo mặc định bằng phản hồi MiMi

Rà toàn bộ frontend:6 form native (login/OTP, onboarding, profile edit, address editor, checkout contact, Calling composer), required/type/pattern và các API alert/confirm/prompt/reportValidity/title. Không có JS alert/confirm/prompt ứng dụng đang chạy; các xác nhận sẵn có dùng AccountDialog đã style MiMi. Chỉ còn prompt.prompt của cài ứng dụng, là API trình duyệt cần giữ. Gỡ title hướng dẫn SĐT checkout, đưa định dạng vào lỗi inline.

Thêm Form/FieldError chung và context/helper validation/CSS trong shared/ui. Giữ required/type/pattern cho ngữ nghĩa; noValidate chặn tooltip trình duyệt, đọc validity và kiểm tra khoảng trắng/email, trả lỗi tiếng Việt dưới trường, viền hồng, aria-invalid/aria-describedby/role alert. Submit sai không gọi nghiệp vụ, focus ô sai đầu; sửa đúng gỡ lỗi. Không dùng validationMessage của trình duyệt. Giữ kiểm tra nghiệp vụ/consent và Enter/Shift+Enter/IME Calling. Lỗi nghiệp vụ form-error có cùng kiểu phản hồi. Không thay GPS/install permission của OS và không thêm backend.

Quy tắc tương lai thêm vào AGENTS.md, chuẩn UI/UX và kiến trúc; ESLint chặn raw form ngoài shared component, alert/confirm/prompt trực tiếp/window/globalThis, reportValidity và tooltip DOM title. Đã lint thử đoạn vi phạm trong bộ nhớ:4 vi phạm bị chặn đúng (alert, window.confirm, form, input title), không tạo fixture rác.

Kiểm tra full39 bài frontend đạt. Thêm3 bài cho login/OTP (không phát native invalid), focus/error association/clear khi sửa, tên khoảng trắng/email sai, consent/mobile320, address dialog và checkout chặn rồi cho tiếp tục khi sửa đúng. Bao gồm các bài cũ GPS/lỗi/consent, form/dialog desktop/mobile, CTA/footer, Enter/IME, install và các luồng dịch vụ. Xem feedback-login-desktop.png (font/PNG decode/reduced motion) và feedback-consent-320.png: thông báo tại trường, CTA vẫn truy cập được; bộ account render1440/1366/390/320. npm run check đạt. Không chạy full taste gate, native OS permission trên điện thoại thật hoặc PWA production lifecycle; không push/deploy. Config test tạm xóa sau kiểm tra.

### 2026-11-24 — Dọn ảnh QA và ngừng lưu mặc định

Xóa294 PNG kiểm thử có thể tạo lại trong artifacts/ui, giải phóng125,14MiB. Thư mục được xác minh nằm trong workspace, không phải reparse point; chỉ xóa file PNG trực tiếp, không xóa script, asset runtime, public/showcase hoặc docs/design/references. artifacts/ui đã được gitignore từ trước.

Chuyển11 file test có chụp ảnh sang helper captureUi; test thường không ghi ảnh, chỉ bật khi MIMI_CAPTURE_UI=1. Giữ script xuất showcase chạy chủ động vì đây là ảnh được landing sử dụng. README và AGENTS.md ghi rõ bật chụp khi rà render và dọn QA sau khi xem, giữ riêng tài liệu tham chiếu/ảnh bàn giao.

Một bài viewport desktop/mobile đã chạy đạt với chụp ảnh tắt; kiểm tra sau test vẫn0 PNG trong artifacts/ui. npm run check đạt. Không thay UI hoặc logic ứng dụng, không chạy lại full suite hoặc tạo ảnh xác minh mới để tránh lưu lại ảnh vừa dọn.

### 2026-11-24 — Danh mục dịch vụ Home theo Plan 2

Theo brief mới, mở rộng Home thành14 dịch vụ theo ảnh người dùng (lưới4 cột, không xếp lại theo ưu tiên). Thứ tự ưu tiên sandbox được ghi trong partner-modules: vé phim → vé xe → Highlands → Jollibee. Bốn dịch vụ ưu tiên đủ màu; mười dịch vụ khác giảm opacity/saturation riêng artwork, tên và nhãn Đang phát triển vẫn rõ, không tạo nút giả. Vé xe/Jollibee Sắp có; vé xe dùng toast MiMi báo chưa hỗ trợ đặt vé, Jollibee giữ route đang phát triển. Vé phim/Highlands giữ luồng FE có sẵn. Chưa dựng sandbox, backend, menu Jollibee hoặc Dynamic UI mới.

Tạo11 icon bằng built-in imagegen theo chất liệu Highlands và dấu hiệu dịch vụ trong ảnh; giữ icon Jollibee/Highlands/vé phim cũ. PNG nguồn và WebP runtime256px giữ tại shared/assets/services;11 WebP tổng153KB, alpha được giữ. Ảnh tham chiếu và prompt được lưu ở docs/design; README khai báo nguồn/phạm vi/tình trạng quyền. ServiceDirectory là component page-local/CSS Module; bỏ CSS danh mục cũ không còn dùng. Desktop Home cho hàng danh mục tăng theo nội dung và cuộn trong main-content, không scale/ép vừa viewport; giữ app shell và phần phim/banner phía dưới truy cập được.

Kiểm tra:6/6 bài service-directory, partner-modules và viewport đạt trên bản cuối. Bao gồm14 mục/10 trạng thái/bốn lối vào ưu tiên, toast vé xe không tạo đơn hoặc chuyển route, cinema/Jollibee/Highlands, dữ liệu giỏ legacy, font/ảnh tải xong, cuộn tới phim/nút và app chrome ở1440×900/1366×768/1024×768/768×1024/390×844/320×640. Bài viewport cũ yêu cầu Home không cuộn đã cập nhật theo danh mục mới; kiểm tra thẻ phim có thể cuộn vào đầy đủ. Đã xem services-asset-review.png, services-1440.png, services-390.png, services-390-top.png và services-320-bottom.png với reduced motion. Đã chụp lại2 showcase Home; không thay4 showcase màn khác. Preview5173 bị chiếm/không phản hồi, kiểm thử dùng config tạm với Vite localhost5180 và Chrome ngoài sandbox, sau đó xóa config tạm. Không chạy full suite/taste gate, benchmark hoặc điện thoại vật lý; không push/deploy.

Kết thúc đợt: npm run check (typecheck, ESLint, production build) đạt sau khi thay import icon sang WebP và cập nhật showcase. git diff --check không có lỗi whitespace. Preview cuối giữ tại localhost5180 để xem lại FE.

### 24/11/2026 — Bỏ heading danh mục và mời khám phá bằng artwork

Theo feedback mới, Home bỏ tiêu đề hiển thị Du lịch & Giải trí; section vẫn có nhãn truy cập Dịch vụ MiMi. Không để lại hàng/khoảng cách của heading. Màn Jollibee đang phát triển thay hai CTA dài bằng hai lựa chọn có artwork Highlands/vé phim cùng tên ngắn; dùng asset hiện có, giữ nút thật với focus/điều hướng. Lời mời: Chờ MiMi thêm chút nha, mình uống cà phê hay xem phim trước nhé? Giữ trạng thái chưa hỗ trợ đặt món. Hai thẻ nằm cạnh nhau cả mobile, trang vẫn cuộn tự nhiên.

Kiểm tra4/4 bài service-directory và partner-modules đạt; kiểm tra hai đường dẫn Highlands/cinema, legacy cart, overflow và cuộn tới đủ hai thẻ ở1440×900/1366×768/390×844/320×640; danh mục còn kiểm tra1024/768. Sau khi thấy ảnh Highlands chưa paint trong screenshot đầu, bổ sung chờ decode ảnh, chạy lại2/2 bài partner đạt. Đã xem ảnh cuối partner-jollibee-actions-1440.png, partner-jollibee-actions-320.png và partner-home-390.png với reduced motion; ảnh/lời mời/nhãn rõ, cả hai lựa chọn không bị bottom nav che khi cuộn tới. Cập nhật showcase Home desktop/mobile và Jollibee. npm run check đạt; không chạy full suite/taste gate/thiết bị vật lý, không thêm backend hoặc tạo ảnh mới bằng imagegen.

### 24/11/2026 — Khung focus vùng cuộn sau khi đóng popup trên PWA

Ảnh iPhone người dùng cho thấy viền tím bao đúng main-content. CSS focus-visible chung áp outline3px lên mọi phần tử, còn main-content có tabindex=-1 và có thể nhận focus từ trình duyệt/khôi phục dialog. Giới hạn outline của riêng vùng cuộn: focus thông thường/được khôi phục không vẽ khung; chỉ hiện khi người dùng chọn skip link Đến nội dung chính (data-skip-focus, xóa khi blur). Không thay focus ring của nút/input/link, không blur sau dialog và không bỏ cơ chế trả focus/trap focus.

Kiểm thử tái hiện activeElement là vùng cuộn trước khi kích hoạt popup (tình huống Safari touch có thể giữ focus ở main thay vì nút); đóng popup bằng nút, xác minh focus trả về main nhưng outline none. Kiểm tra skip link bằng Enter vẫn có khung, Tab tiếp tới control vẫn có outline và xóa cờ skip.2/2 bài dialog-focus và login policy return-focus đạt ở1440×900/390×844, Chrome headless/reduced motion. Đã xem dialog-focus-restored-390.png sau font/ảnh decode: không còn khung tím, nội dung và bottom nav rõ. Đây là tái hiện bằng browser test; chưa xác minh trên iPhone/PWA Safari thật. Không chạy full taste gate hoặc full suite.

Kết thúc đợt sửa focus: npm run check (TypeScript, ESLint, production build) đạt. Config preview tạm đã xóa; không push/deploy.

### 24/11/2026 — Năm tinh chỉnh PWA theo ảnh iPhone

Onboarding địa chỉ: hai nút cùng hàng trên mobile như desktop, grid co theo chiều rộng, nút>=54px, icon mũi tên nhỏ lại trong nút chính. Profile: hai hành động chính sách/xóa cùng hàng, mỗi mục>=44px, không wrap thành hai hàng điều khiển. Calling reset padding/appearance của nút icon, SVG cố định21×21 và không co; giữ artwork/brand. Bộ đếm hội thoại tách thành phần không wrap với số tabular; mobile dùng nhãn ngắn Xem trao đổi, aria-label giữ đầy đủ. Không giảm cỡ chữ toàn giao diện.

Composer: focus bằng layout effect sau commit; mở vùng nhập tức thì, chỉ fade opacity thay vì animate chiều cao trong lúc OS mở bàn phím. Theo dõi visualViewport resize/scroll và focus textarea; chỉ trên mobile khi viewport mất>120px thì khung Calling theo height/offsetTop khả dụng, topbar52px, ẩn nav đáy để không chiếm chỗ phía trên bàn phím. Ô nhập/nút gửi giữ trong flow, task scroll được; listener/attribute/style dọn khi rời trang, viewport/phím trở lại thì nav khôi phục. Không thay permission, không thêm backend/voice thật.

Kiểm tra19/19 bài account + voice-interaction + pwa-polish ban đầu đạt; sau chỉnh nhãn ngắn và tăng độ sâu kịch bản bàn phím,2/2 bài pwa-polish cuối đạt. Chạy lại1 bài form/dialog sau bổ sung kiểm tra hai CTA đều cuộn vào viewport đạt. Phạm vi account/render1440/1366/390/320; Calling đầy đủ các bước chọn rạp/phim/suất/ghế, Enter/IME/draft/focus, dialog, viewport desktop/mobile. Test bổ sung stress bộ đếm999, đo icon>=20px, hai hàng nút, mô phỏng visualViewport420px tại bước chọn ghế ở390/320: textarea và nút gửi nằm trên420px, nav ẩn/khôi phục, Escape giữ focus. Bộ test được sửa để reset phiên giữa hai kích thước, không coi lỗi setup test là lỗi runtime.

Đã xem pwa-privacy-row-390/320.png, pwa-voice-count-390/320.png, pwa-keyboard-viewport-390/320.png, account-onboarding-address-390.png và account-onboarding-actions-320.png sau font/ảnh tải/reduced motion. Chụp lại showcase Voice từ UI thật. npm run check đạt trên code cuối; config preview tạm xóa. Chưa kiểm tra bàn phím native/animation trên iPhone PWA thật, chưa chạy production PWA lifecycle hoặc full taste gate, không push/deploy.

Chốt thêm nút Quay lại mobile: nowrap, icon16px/padding gọn để chữ không tách dòng ở320px. Chạy lại bài account forms/dialog và npm run check sau thay đổi cuối.

### 24/11/2026 — Đổi phía artwork onboarding mobile/PWA

Theo ảnh và yêu cầu mới, card onboarding ở cả hai bước dùng mascot bên trái, lời chào/mô tả bên phải khi viewport<=800px. CSS grid hai cột co giãn thay mascot absolute bên phải; chữ dài tăng chiều cao tự nhiên, không chồng hình. Desktop giữ bố cục hiện tại, không tạo/chỉnh artwork.

Một bài account forms/dialog responsive đạt ở1440/1366/390/320; đã xem account-onboarding-basic-390.png và account-onboarding-address-320.png sau font/ảnh tải, reduced motion. Hai bước cùng hướng ảnh trái/chữ phải, form và CTA vẫn cuộn tới được. npm run check đạt; không kiểm tra trên iPhone vật lý hoặc chạy full taste gate. Config preview tạm đã xóa.

### 24/11/2026 — Rà code thừa sau khi người dùng chốt để chuẩn bị deploy

Rà đồ thị import TS/TSX từ main.tsx và đối chiếu selector CSS Modules với các consumer. Xóa VoiceCapture.tsx và VoiceCapture.module.css vì không còn được import; trạng thái/thu nhận hiện do VoicePage đảm nhiệm. Xóa59 rule CSS không thể khớp markup hiện tại: speech/signature, preview note, dịch vụ/profile giả lập và expansion cũ của landing; nhãn onboarding cũ; intro cinema; hero Highlands cũ. Bỏ selector home data-note đã không còn markup và export thừa của VoiceCompanion (component vẫn dùng nội bộ AppShell). Giữ selector global/tạo động và type contract; không tự gộp cascade responsive đang hoạt động.

Đối chiếu lại không còn module TS/TSX rời đồ thị import trong src (trừ declaration). Giữ PNG nguồn tạo ảnh, sheet/mascot/logo và ảnh tham chiếu đã duyệt: đây là nguồn tái xuất và nhận diện, không xem là asset thừa chỉ vì runtime dùng WebP. Không đổi nghiệp vụ/demo hoặc bố cục đã duyệt. Script rà tạm và config preview tạm đã xóa.

Theo yêu cầu chốt final, xác minh artifacts/ui là thư mục thường nằm trong E:/mimi-agent, rồi xóa106 PNG QA có thể tạo lại (45.558.161 byte, khoảng43,45MiB); giữ public/showcase, docs/design/references và runtime assets. Test cuối không bật capture, sau chạy còn0 PNG trong artifacts/ui.

Kiểm tra cuối: npm run check đạt; toàn bộ44 bài frontend đạt (account/forms, landing/install, partner/service directory, focus, mobile/PWA layout, cinema/seat selection, Calling/Enter/IME/viewport);2 bài PWA production đạt (manifest/iPhone metadata/icon, standalone launch và controlled reload offline). Không có screenshot QA mới. git diff --check không có lỗi whitespace. Không chạy full taste gate hoặc bàn phím Safari trên iPhone vật lý; không push/merge/deploy trong tác vụ dọn code này.

### 24/11/2026 — Thử đổi mascot Home/companion và tổ chức lại hero

Theo yêu cầu mới, Home dùng pose companion chỉ tay về phía cụm lời chào/ô hỏi; cột VoiceCompanion dùng pose welcome bay với tay mở. Đây là đổi artwork hiện có, không vẽ lại nhân vật hay tạo asset mới. Giữ nguyên câu Chào [tên]! Hôm nay MiMi có thể giúp gì cho bạn? theo ý người dùng, chỉ bỏ emoji bàn tay hệ thống. Phân cấp chữ: Chào nhẹ hơn, tên đậm, câu hỏi trọng lượng vừa và MiMi có màu nhấn. Không lấy đề xuất copy trong đoạn phân tích đính kèm để thay câu người dùng đã nói là hay.

Tách HomeHero page-local/CSS Module; bỏ selector hero cũ không còn dùng ở home/polish/responsive/viewport để tránh chồng override. Cụm hình có quỹ đạo nhẹ, hai asset dịch vụ bắp/vé và cà phê đặt ở hai đầu cung, một micro ở lớp xa trên desktop, hai điểm sáng nhỏ độ nổi thấp. Mobile bỏ micro phụ và giảm kích thước props, không che chữ/ô hỏi; trang vẫn cuộn theo danh mục14 dịch vụ. Hàng hero desktop auto-height để tên dài không đè ask-bar; không scale toàn app.

Kiểm tra4/4 bài partner-modules/viewport đạt, gồm desktop/mobile và điều hướng dịch vụ; npm run check đạt. Script review tạm dùng dữ liệu local đăng ký tên Lê Hồng Đức và tên37 ký tự, đo không giao nhau giữa cột chữ/artwork/ô hỏi, kiểm tra overflow và bấm ask-bar tới Calling ở1920/1440/1366/390/320. Đã xem partner-home-1440/390/320.png, home-hero-name-1920/390.png và home-hero-long-name-320.png sau font/ảnh decode, reduced motion. Cập nhật5 showcase liên quan từ UI thật (Voice không đổi). Config kiểm thử tạm đã xóa. Chưa chạy full suite/taste gate hoặc thiết bị vật lý. Đây là bản local để xem hướng mới, chưa push/deploy đợt chỉnh hero này.

### 24/11/2026 — Bộ5 asset và chuyển động quỹ đạo Home

Theo yêu cầu mới, dùng built-in imagegen tạo mic, vé, bắp, cà phê, gà/khoai đồng bộ với MiMi. Source PNG và WebP runtime thuộc shared/assets/decorations/orbit; prompt/reference/tool ghi rõ trong hero-orbit-prompts.json. Năm WebP tổng56KB; không thêm dependency hoặc backend, không đổi nội dung lời chào/route dịch vụ.

HomeHero dùng5 ảnh trên cùng ellipse nghiêng18độ. useHeroOrbit page-local tính các keyframe transform theo kích thước scene bằng ResizeObserver, chu kỳ32giây;5 món lệch pha đều, thay scale0.62–1.05, opacity0.5–1, blur0–0.8px và z-index trước/sau mascot. Đường quỹ đạo dùng cùng kích thước thật với chuyển động. Mascot Home nổi nhẹ/đung đưa6giây và mascot ở companion7giây bằng CSS; đây là chuyển động trang trí của ảnh tĩnh, không phải lip-sync hoặc trạng thái voice thật.

Có nút pause/play44px với nhãn truy cập, tạm dừng cả mascot/props/companion trên Home; hệ thống reduced motion tự dừng props/không chạy CSS float và ẩn nút điều khiển không cần thiết. IntersectionObserver dừng props khi hero ra ngoài viewport. Resize giữ thời gian/pha thay vì nhảy về đầu; rời Home hủy animation, media/resize/intersection listener. Các vật thể aria-hidden/pointer-events none, không che hoặc chặn CTA. Mobile giữ mascot đủ lớn, co quỹ đạo và props30px để không tụ vào mặt hoặc chạm cột chữ.

Kiểm tra4/4 bài home-orbit và viewport đạt trên code cuối. Bài motion chạy no-preference xác minh vị trí thực sự đổi, các lớp opacity/z-index khác nhau, pause/resume và đổi reduced motion; bài layout seek16 pha quanh vòng ở1920/1440/1366/390/320, ảnh/font decode, screenshot reduced motion và bấm ask-bar mở Calling (unmount props). Bao gồm2 bài viewport app shell/nội dung cuộn trước đây. Script review tên người dùng chụp thêm1440/390, kiểm tra ask-bar/cột chữ không giao nhau. Đã xem hero-orbit-1440/390/320.png và home-hero-name-1440.png cuối. npm run check đạt; không chạy full suite/full taste gate/benchmark GPU hoặc iPhone vật lý. Config kiểm thử tạm đã xóa. Bản này tiếp tục ở local để người dùng xem, chưa push/deploy.

### 24/11/2026 — Lời chào dùng tên gọi ngắn

Theo yêu cầu người dùng, Home lấy phần cuối tên đã trim/tách khoảng trắng để chào gần gũi: Lê Hồng Đức → Chào Đức!; tên trống → Chào bạn!. Đây là cách hiển thị lời chào, không thay tên hồ sơ hoặc thông tin đơn. Đã xác minh render chính xác Chào Đức! với hồ sơ local ở1440/390 bằng script preview hiện có; không thêm test chỉ để chép markup.

### 24/11/2026 — Ưu tiên sửa kích thước mascot và khởi động motion sau tải trang

Theo yêu cầu mới, bỏ hẳn nút pause/play và state/CSS/icon chỉ phục vụ nút đó. Tăng scene desktop220→244px, hero tối thiểu250px; mobile dành thêm chiều ngang cho artwork và trả mascot về100% thay vì86%. Quỹ đạo giữ tâm theo scene, không đổi kích thước chữ để ép vừa. Màn320px bỏ ngắt dòng cứng ở câu hỏi, cân các dòng để không còn chữ thể đứng một mình.

Hook dựng các pha quỹ đạo ở trạng thái pause để có bố cục tĩnh ngay, đợi window load + document.fonts.ready + decode ảnh hero/companion,2 animation frames và500ms ổn định rồi mới play. CSS nổi của cả2 mascot cũng chỉ bắt đầu khi data-orbit-ready=true, bắt đầu từ transform trung tính để tránh giật khung đầu. ResizeObserver bỏ qua kích thước trùng, tránh hủy/tạo animation hai lần lúc mới observe. Reduced motion và tự dừng khi hero ra ngoài viewport vẫn giữ; unmount dọn listener/timer/rAF/animation.

Kiểm tra4/4 bài home-orbit/viewport đạt. Kịch bản mạng chậm giữ ảnh mic chưa tải:5 animation đang pause, mascot chưa có CSS animation và không có nút pause; thả ảnh thì motion chạy, đổi reduced motion thì dừng. Seek16 pha trên1920/1440/1366/390/320 không vượt vùng hình; bấm ask-bar và điều hướng vẫn hoạt động. Đã xem hero-orbit-1440/390/320.png cuối (font/ảnh decode, reduced motion). npm run check đạt. Cập nhật2 ảnh showcase Home. Không có đo FPS/GPU hoặc xác minh reload trên iPhone thật; không tuyên bố đã loại bỏ mọi nguyên nhân lag. Bản sửa vẫn local, chưa deploy.

Người dùng yêu cầu xử lý đợt chỉnh animation này trước phần nghiệp vụ đa dịch vụ. Phạm vi tiếp theo đã được trả lời rõ: giữ demo FE, dựng thêm luồng vé xe mô phỏng; Ví tiện ích/Calling đa dịch vụ và trợ lý cá nhân inline + Stinger vẫn là phần công việc đang chờ tiếp tục, chưa coi là đã hoàn thành trong đợt sửa hero này.

### 24/11/2026 — Thu nhẹ khoảng cách hero mobile với thanh hỏi

Theo góp ý mới, giảm min-height hero ở breakpoint mobile từ218 xuống204px, giữ scene/mascot nguyên kích thước. Thanh hỏi tiến lên14px, cụm lời chào và mascot vẫn có khoảng thở; desktop không đổi. Đã xem render390/320 và1440 sau font/ảnh decode với reduced motion. Cả4 bài home-orbit/viewport đạt, gồm các pha quỹ đạo và thao tác mở Calling. npm run check đạt. Chưa kiểm tra trên iPhone vật lý hoặc chạy full taste gate; bản chỉnh vẫn local.

### 24/11/2026 — Tăng nhẹ cỡ lời chào desktop

Tăng heading desktop từ clamp(25px,2.15vw,36px) lên clamp(28px,2.45vw,40px), câu hỏi từ clamp(19px,1.7vw,26px) lên clamp(20px,1.85vw,28px) để cân với mascot theo ảnh góp ý. Giữ các cỡ mobile đã tinh chỉnh. Đã xem ảnh hồ sơ Chào Đức ở1440/390 sau font/ảnh decode, reduced motion; kiểm tra không giao nhau giữa chữ/artwork/thanh hỏi. Cả4 bài home-orbit/viewport và npm run check đạt. Chưa chạy full taste gate hoặc deploy.

### 24/11/2026 — Gắn kết cụm chào và thanh hỏi mobile

Sau góp ý khoảng trống vẫn rộng, giảm chiều cao tối thiểu hero và scene mobile204→184px, đưa thanh hỏi lên20px ở các màn kiểm tra390/320. Khung ảnh mascot rộng/cao110%, canh ngang giữa và top6px để hình nổi hơn, mắt hạ gần tầm lời chào; dùng kích thước/vị trí thay vì ghi đè transform của animation. Không để artwork đè thanh hỏi. Desktop giữ nguyên. Đã xem ảnh390/320 sau font/ảnh decode với reduced motion: tai không cắt, chữ và CTA vẫn rõ. Cả4 bài home-orbit/viewport đạt (bao gồm seek16 pha quỹ đạo ở1920/1440/1366/390/320 và bấm mở Calling); npm run check đạt. Chưa chạy full taste gate hoặc kiểm tra thiết bị vật lý; chưa deploy.

### 24/11/2026 — Đồng bộ quỹ đạo với mascot mobile

Nới cả hai bán kính ellipse mobile thêm10% bằng biến --orbit-scale dùng trong hook, đồng thời hạ tâm vòng và các vật thể16px theo tâm mascot đã tăng kích thước. Đường vòng và keyframe chuyển động dùng cùng bán kính, không chỉ phóng nét trang trí. Desktop giữ nguyên. Đã xem render390/320 sau font/ảnh decode, reduced motion; cả4 bài home-orbit/viewport đạt, gồm16 pha không vượt scene ở5 kích thước và mở Calling. npm run check đạt. Chưa chạy full taste gate hoặc kiểm tra iPhone thật; bản sửa local chưa deploy.

### 24/11/2026 — Tiếp tục FE đa dịch vụ và trợ lý cá nhân

Hoàn thành phạm vi đã tạm dừng: bus demo tìm hành trình/ngày/số người, chuyến/chỗ, review liên hệ và lưu vào ví; Highlands thêm review nhận tại quầy/giao hàng/phí mẫu; Ví tiện ích có3 loại vé/đơn, bộ lọc, chi tiết và timeline do người dùng chủ động thử bước. Không giữ chỗ, gửi đơn hay thanh toán thật. Đọc được đơn cũ thiếu trường status/chi tiết mới. Tách DemoOrder khỏi cinema sang shared/types/services, ghép cùng surface bus/Highlands ở trang trực tiếp và Calling.

Calling thay2 card phim bằng vé phim/vé xe/Highlands và Jollibee sắp mở. Mobile dùng hàng artwork trái/chữ phải để truy cập đủ dịch vụ; Đổi dịch vụ nằm trên header, không chiếm chỗ sơ đồ ghế đã duyệt. Vé xe ở Home mở được luồng, bỏ nhãn Sắp có; thứ tự14 dịch vụ giữ nguyên. Các màn ví/history/companion dùng lời mời đa dịch vụ, không mặc định đặt phim. Form dùng Form/FieldError, validate inline, focus lỗi đầu tiên; chuyển review Highlands focus tới đầu thông tin cần kiểm tra, CTA nằm sau nội dung và cuộn tới được.

Mic topbar và companion mở PersonalAssistant ngay tại màn hiện tại. Bộ luật giới hạn ưu tiên hỏi dữ liệu đã lưu, trả lịch trình/vé/đơn/hồ sơ/công việc tại chỗ; yêu cầu đặt dịch vụ mới đi qua Stinger700ms, giữ transcript và tiêu thụ yêu cầu một lần. Reduced motion đi thẳng tới Calling. Điểm đến/số người/ngày trong yêu cầu bus mẫu điền sẵn để người dùng kiểm tra, không tự xác nhận. Reminder có thêm/xong/xóa, thời gian tương lai và lưu theo tài khoản; chưa có thông báo nền. Chính sách dữ liệu đã nói rõ việc cần nhớ lưu local. Backend và nhận giọng nói vẫn chưa triển khai.

Rà hồi quy đã sửa phân loại tên phim Dune không có từ phim, dialog bị đóng trong StrictMode, kích thước radio nhận món trên mobile, và nút đổi dịch vụ lấn chiều cao chọn ghế. Chạy full52/52 bài FE đạt; sau chỉnh focus Highlands/chính sách dữ liệu,8/8 ca liên quan đạt. npm run check (typecheck/lint/build) đạt.2/2 bài PWA production đạt manifest/installability và chế độ standalone/offline. Test bao gồm loading/empty/error/sold out của vé xe, chỗ không khả dụng/đủ số người, lỗi liên hệ, lưu và reload, giữ review qua đăng nhập, giá/phí Highlands, tiến trình demo, trả lời tại chỗ, Stinger/transcript không trùng và reminders tách theo tài khoản. Lượt kiểm tra dev có một lần Vite giữ module rỗng trong khi định dạng file; đã khởi động lại server và full suite đạt sau đó, không tính lượt lỗi hạ tầng là kết quả đạt.

Đã xem ảnh cuối bus-search-1440, bus-review-390, wallet-bus-1440, assistant-schedule-320, calling-services-1440/320 và highlands-review-390, font/ảnh decode và reduced motion. Các ca mới rà1440/390/320; suite có kiểm tra1024/768 cùng luồng cinema ở nhiều kích thước. Không tuyên bố đã chạy full taste gate, Safari/iPhone vật lý, voice thật hoặc backend. Đã ghi kịch bản tại docs/multi-service-demo.md, cập nhật kiến trúc/chuẩn UI; cấu hình kiểm tra tạm đã xóa. Bản vẫn local, chưa push/deploy.

### 24/11/2026 — Bỏ phần giới thiệu lặp trong Calling

Theo góp ý mới, khi ghép vào Calling, surface vé xe/Highlands không còn hiển thị badge/heading/đoạn giới thiệu lớn dưới card tím. Heading vẫn dành cho công nghệ hỗ trợ và focus chuyển bước; UI bắt đầu ngay bằng form hoặc danh sách món. Bỏ đoạn giải thích catalog vé xe khỏi form embedded, đưa nhãn Demo ngắn cùng trạng thái MiMi. Lời MiMi ngắn hơn: Bạn muốn đi đâu? / Bạn muốn uống gì?. Trang dịch vụ trực tiếp giữ heading riêng để nhận diện màn.

Highlands desktop>=1101px đặt món và giỏ cạnh nhau khi có món, không thu nhỏ toàn UI; review dài và mobile vẫn cuộn, CTA không sticky. Voice reset vị trí cuộn khi đổi dịch vụ, không chỉ khi đổi bước cinema, để không bị mất hàng đầu sau chọn card trên mobile.

Kiểm tra9/9 ca multi-service/partner đạt, bao gồm bài bố cục mới ở1440×900,1366×768,390×844,320×640;6 bài voice-interaction cũng đạt trong lượt rà liên quan. Sau sửa reset cuộn, bài bố cục được chạy lại đạt, xác minh nút Đổi dịch vụ còn trong viewport mobile, trường đầu tác vụ gần card tím và CTA tìm chuyến/kiểm tra đơn desktop nằm trọn trong khung. npm run check đạt. Đã xem calling-bus-compact-1366/320 và calling-highlands-compact-1366/390 cuối sau ảnh/font decode, reduced motion. Không chạy lại full suite/full taste gate hay thiết bị vật lý trong đợt này. Cấu hình kiểm tra tạm đã xóa; chưa push/deploy.


### 25/11/2026 — Tách MiMi vào thư mục service

Gom frontend, backend trống, docs, npm workspace/lockfile, cấu hình định dạng và các artifact hiện có vào mimi-ai/. Giữ Git ở gốc repo; thêm README/hướng dẫn theo phạm vi service. Các thay đổi chưa commit và file mới của người dùng được chuyển cùng thư mục. Lockfile giữ nguyên; kiểm tra đủ 184 đường dẫn frontend/backend/docs đã được Git theo dõi sau khi chuyển. Cập nhật cấu hình Vercel ở gốc để cài/build trong mimi-ai; giữ cấu hình riêng cho Root Directory mimi-ai. Chưa push, sửa project từ xa hoặc deploy.

Ghi nhận pipeline voice dự kiến và mục tiêu benchmark đổi LLM trong docs/voice-architecture.md. Backend/microphone/STT/LLM/TTS vẫn chưa tích hợp; không bổ sung giao diện hoặc thay đổi hành vi ứng dụng trong lần này. npm run check đạt (typecheck/lint/build). Không thực hiện visual QA mới hay full taste gate vì thay đổi chỉ liên quan tổ chức thư mục/tài liệu/cấu hình; các test hồi quy được ghi kết quả bên dưới sau khi hoàn tất.

Kết quả hồi quy: npm test đạt 53/53; npm run test:pwa đạt 2/2, cả hai lệnh kết thúc exit 0. Môi trường sandbox kẹt ở bước teardown Vite sau khi tất cả ca báo đạt; đã xác định và dừng đúng hai server do lượt test tạo, sau đó nhận được summary thành công. Không lưu screenshot mới trong test thường. Hai cấu hình Vercel đều trỏ tới bản build mimi-ai/frontend/dist/index.html đã tồn tại.


### 29/11/2026 — Đăng ký/đăng nhập bằng mật khẩu, bỏ OTP

Theo brief FE demo đi thi: đăng ký gồm số điện thoại, mật khẩu tối thiểu6 ký tự và xác nhận mật khẩu; đăng nhập gồm số điện thoại và mật khẩu. Bỏ bước xác nhận OTP. Giữ artwork, nhận diện và bố cục MiMi. Chuẩn hóa số+84 về0, báo lỗi inline/focus cho số sai, tài khoản trùng/chưa có, mật khẩu ngắn hoặc xác nhận không khớp; sai mật khẩu trả lỗi gắn với trường mật khẩu. Form chung nhận validator nghiệp vụ và kiểm tra lại các trường đang có lỗi khi sửa trường liên quan.

Tài khoản vẫn local/demo FE, không backend/SMS. Lưu digest SHA-256 để không lưu nguyên mật khẩu; không coi đây là xác thực an toàn bằng máy chủ. Bảo toàn hash khi cập nhật hồ sơ/đơn/reminders. Tài khoản OTP cũ không có hash giữ dữ liệu và dùng mật khẩu demo123456; đăng nhập sẽ ghi digest. Chính sách dữ liệu và account-flow đã được cập nhật.

npm run check đạt (typecheck/lint/build). Lượt full53 bài đầu có49 đạt;3 ca còn giả định luồng/form cũ và1 ca lỗi artifact do hai lượt test cùng dùng thư mục kết quả. Đã sửa các giả định OTP/nút submit/số trường, chạy lại riêng toàn bộ nhóm account/form-feedback/password-auth:17/17 đạt, gồm cả ca artifact trước đó. Sau chỉnh bước chọn tab rõ ràng trong bài chụp responsive,3/3 bài password-auth chạy lại đạt. Không tuyên bố đã chạy full56 ca trong một lượt cuối. Các luồng cinema/bus/Highlands/voice và viewport đạt ở lượt full ban đầu.

Đã xem ảnh sau font/ảnh decode, reduced motion: đăng ký1440/320 và đăng nhập390; form nhỏ cuộn tới CTA, focus lỗi đầu tiên nhìn thấy, không tràn ngang. Có kiểm tra tương tác đăng nhập/đăng ký ở1440/390/320. Vite sandbox kẹt teardown đã được dừng đúng tiến trình do test tạo; lượt chạy nhóm cuối ngoài sandbox kết thúc exit0. Không chạy full taste gate/PWA production/thiết bị vật lý đợt này; chưa push/deploy. Không chỉnh nội dung voice-architecture đang có thay đổi của người dùng.


### 29/11/2026 — Tối ưu chọn địa chỉ Photon

Giữ Photon/OpenStreetMap và một request sau mỗi thao tác lấy vị trí. Đổi limit1 thành5, radius0.2km theo tài liệu API Photon. Lọc GeoJSON Point/tọa độ và khoảng cách trước khi xếp hạng; ưu tiên đường gần, sau đó địa chỉ có số nhà trong phạm vi hẹp. Không chọn đường cách hơn100m hoặc xa hơn đường gần nhất quá30m; chỉ gợi ý số nhà khi sai số GPS và khoảng cách đối tượng đều<=50m. Không ghép các phần từ nhiều đối tượng. Đây là heuristic gợi ý, không cam kết địa chỉ đúng nhà.

Không lấy tên khu phố/quán làm địa chỉ chi tiết; hỗ trợ tên đối tượng đường khi không có street. Nếu chỉ có khu vực, giữ ô chi tiết để người dùng bổ sung và phản hồi Mới tìm được khu vực gần bạn. Vẫn giữ nội dung người dùng sửa trong khi chờ, xử lý lỗi mạng/từ chối quyền và cho nhập tay. Không thêm dịch vụ trả phí, key, map picker hoặc vị trí nền. Cập nhật tài liệu account-flow và fixtures GeoJSON cũ.

Kiểm tra17/17 bài account và Photon đạt; sau bổ sung bỏ qua tọa độ sai cấu trúc, chạy lại6/6 bài Photon đạt (exit0). Bao gồm chọn kết quả thứ hai thay khu phố, loại địa chỉ xa, GPS kém không điền số nhà, chỉ có khu vực, tên đường dạng street, dữ liệu rỗng/sai, một request mỗi lần bấm và không ghi đè nội dung đang nhập. npm run check đạt typecheck/lint/build. Đã xem ảnh photon-street-1440 và photon-area-390 sau font/ảnh decode, reduced motion; CTA cuộn tới được và không tràn ngang. Không chạy full suite/full taste gate/PWA production đợt này. Test dùng fixtures, chưa kiểm chứng lại tại địa điểm thật trong ảnh người dùng hoặc trên iPhone vật lý; độ đầy đủ vẫn phụ thuộc dữ liệu Photon. Chưa push/deploy, giữ các thay đổi login và voice-architecture đang có.


### 29/11/2026 — Phiên MiMi trong trang, thay popup trợ lý

Theo góp ý mới: có thể tương tác với MiMi tại mọi màn, câu hỏi thường giữ nguyên màn; chỉ yêu cầu dịch vụ mới chuyển Stinger tới Calling. PersonalAssistant dùng section có tên truy cập, không showModal/backdrop/focus trap. App giữ phiên xuyên route, truyền dữ liệu/callback; AssistantLayout tách vùng trang và thanh phiên trong flex layout có chiều cao thực, không overlay ghế/form. Mic topbar, Hỏi MiMi ngay, thanh hỏi Home và điều hướng Gọi MiMi bật phiên tại chỗ. Màn tài khoản có mic trong header, landing có mục hỏi MiMi trong navigation; không thêm footer chiếm chiều cao khi phiên chưa mở. Việc cần nhớ nằm trong disclosure; vẫn thêm/xong/xóa và tách theo tài khoản. Toast nằm trong vùng trang để không phủ ô nhập phiên.

Câu chào/cảm ơn/giờ thiết bị và một số câu thường có phản hồi local; dữ liệu cá nhân/đơn/lịch trình giữ route. Ý định đặt dịch vụ nhận trước tra hồ sơ khi câu có nhắc địa chỉ; nhắc việc không bị nhầm thành đặt vé; từ nghe không còn bị ghép nhầm với ghế. Bộ luật vẫn giới hạn, chưa nối LLM, microphone, STT/TTS hay backend. Stinger giữ thời điểm330/700ms, chuyển đúng yêu cầu ban đầu một lần; reduced motion đi thẳng tới Calling. visualViewport điều chỉnh khung khi nhập với bàn phím mobile, ẩn điều hướng tạm và dọn listeners/styles khi đóng. Đổi tài khoản/đăng xuất đóng phiên và xóa trao đổi như trước.

Lượt kiểm tra đầu phát hiện khung app chưa co theo vùng dành cho phiên; đã sửa specificity chiều cao, kiểm tra chỗ nhập/form/ghế. Rà full phát hiện footer gọi MiMi chiếm chiều cao onboarding/landing; đã chuyển lối gọi vào header/navigation. Test cũ coi Gọi MiMi là điều hướng trực tiếp đã đổi sang xác minh bật phiên tại chỗ rồi dùng lịch sử trình duyệt để quay lại Calling. Có2 ca bus bị reset trong lúc Vite reload khi chỉnh layout; lượt cuối chạy khi code đã cố định. Kết quả cuối và visual QA ghi tiếp bên dưới.


Kết quả cuối: npm run check đạt typecheck/lint/build (exit0). Toàn bộ70/70 bài FE đạt trong lượt code cố định (Playwright3 workers,1.5phút);6/6 ca global-assistant chạy lại để chụp ảnh cuối đạt (exit0). Đã xác minh câu thường giữ route, nội dung sửa hồ sơ/email checkout và ghế không mất, phiên giữ qua điều hướng, không có dialog, public login giữ draft, lịch trình/đơn/reminders tách tài khoản, dịch vụ chuyển Stinger một lần và giữ yêu cầu vào transcript, reduced motion bỏ chuyển cảnh. Bàn phím mobile được mô phỏng qua visualViewport: ô nhập trong vùng nhìn thấy, đóng phiên khôi phục bottom nav. Lượt full còn bao gồm đăng nhập mật khẩu/Photon, landing/onboarding fit, các dịch vụ và Calling/viewport cũ.

Đã xem ảnh global-mimi-seats-1440/390/320 cuối sau font/ảnh decode và reduced motion: thanh phiên nằm ngoài vùng trang, không backdrop, form/ghế cuộn trong vùng riêng; toast không phủ composer. Ảnh QA lưu trong mimi-ai/artifacts/ui. Cập nhật architecture, chuẩn UI/UX và kịch bản demo theo luồng mới. Chưa chạy full taste gate, PWA production hoặc thiết bị vật lý/keyboard iOS thật trong đợt này; không tuyên bố voice thật/AI backend đã hoạt động. Chưa push/deploy. Giữ các thay đổi login/Photon trước đó và voice-architecture của người dùng.


### 29/11/2026 — Sửa hồi quy Photon không lấy được địa chỉ

Người dùng báo sau tối ưu không còn lấy được địa chỉ. Kiểm tra code tìm thấy việc giới hạn truy vấn radius0.2km và loại toàn bộ đối tượng cách hơn200m có thể làm mất cả khu vực hợp lệ (tọa độ của đối tượng có thể là tâm khu vực). Bỏ radius truy vấn và bỏ bộ lọc200m toàn cục; vẫn lấy5 kết quả/một request và giữ quy tắc khoảng cách cho đường/số nhà. Nếu không có chi tiết đủ gần, chọn khu vực hợp lệ gần nhất, không dùng đường/số nhà xa. Nhận name theo loại city/county/state/country để không mất tên khu vực khi trường cùng tên không có. Không đổi layout/copy, không thêm dịch vụ hay key.

npm run check đạt typecheck/lint/build.19/19 ca account/Photon đạt (exit0), bao gồm test mới tâm khu vực700m/1500m, city3000m vẫn trả area và không gợi ý đường xa. Có kiểm tra Photon thật bằng tọa độ mẫu10.77,106.69: cả API có/không radius trả200 tại thời điểm kiểm tra; vì vậy không khẳng định radius bị API từ chối. Thêm live browser test opt-in MIMI_LIVE_PHOTON=1 và chạy thành công: gọi từ origin MiMi thực, không mock Photon, trả200 và điền được khu vực, kiểm tra cả CORS/kết nối. Các lần chạy thông thường bỏ qua test mạng này. Không kiểm chứng đúng tọa độ/thiết bị ở lần người dùng gặp lỗi; chưa deploy. Không chạy lại full suite hay chụp UI mới vì thay đổi là lọc dữ liệu/fallback, giao diện không đổi. Tài liệu account-flow đã sửa quy tắc hiện hành; các mốc tối ưu cũ phía trên là lịch sử.


### 29/11/2026 — Tập trung địa chỉ chi tiết, giữ kết quả khu vực

Người dùng làm rõ phường/xã/tỉnh/thành phố đang ổn; điểm yếu là số nhà/tên đường. Giữ logic area; nếu lượt Photon chung không có detail, thêm một lượt layer=street để tên đường không bị loại khỏi top5 bởi khu phố/POI. Chỉ dùng detail từ lượt bổ sung; lỗi/rỗng/xa/timeout không làm mất khu vực đã có. Khi lượt đầu đủ detail không gọi thêm. Không lấy tên trạm xe buýt chỉ vì osm_key=highway làm tên đường. Không tự tạo số nhà nếu nguồn thiếu; vẫn yêu cầu người dùng kiểm tra gợi ý. Không đổi giao diện hoặc luồng GPS/form.

npm run check đạt;21/21 test account/Photon đạt, bao gồm live browser gọi Photon thật, giới hạn request1/2 theo dữ liệu, fallback tìm đường giữ area gốc và lỗi fallback không làm hỏng kết quả, trạm bus không trở thành tên đường. API Photon thật layer=street với tọa độ mẫu10.77,106.69 trả200 và5 tên đường. Truy vấn địa chỉ trong ảnh bằng forward search chưa trả đúng số35 Linh Trung; không kết luận đã kiểm chứng đúng GPS tại địa điểm người dùng. Không hứa Photon có đủ số nhà. Không chụp UI mới vì không đổi render/copy, không chạy lại full suite đợt này; chưa deploy. account-flow cập nhật giới hạn hiện hành tối đa2 request; các ghi nhận1 request trước đó là lịch sử.


## 29/11/2026 — Nối AI local ở thanh MiMi

Thêm kết nối WebSocket bật riêng ở PersonalAssistant, giữ nhận diện và bố cục inline hiện có. Mặc định vẫn là demo; AI chỉ bật qua query dev `?ai=local` hoặc biến môi trường frontend. Nhãn thể hiện kết nối/LLM chưa bật; chưa xin microphone hoặc giả transcript. Có thông báo lỗi tại panel và nút Dừng phản hồi, hủy audio và bỏ sự kiện lượt cũ. Truy vấn cá nhân được resolver nhận diện tiếp tục ở local; không tự kèm profile/orders/reminders vào request model. Đề xuất dịch vụ được kiểm tra catalog trước khi chuyển; Calling vẫn dùng controller demo.

Sửa việc tiêu thụ request đầu vào Calling sau StrictMode effect replay để timer phản hồi không bị cleanup hủy mất. Gom fixture cinema/bus/Highlands dùng chung frontend/backend; dữ liệu và lựa chọn demo giữ nguyên.

Kiểm tra: npm run check đạt; 29 test browser liên quan đạt (ai-session, multi-service, voice-interaction, global-assistant, global-assistant-input, form-feedback). Có kiểm tra desktop/mobile và 320 px ở các luồng hồi quy. Đã xem screenshot AI 1440/390; không có overflow ở bài kiểm tra mới, trạng thái dừng phản hồi rõ. 20 test backend và smoke HTTP/WebSocket thật đạt; không gọi API trả phí. Chỉ visual QA phạm vi thay đổi, không chạy hoặc tuyên bố full taste gate toàn app. D3 còn bị HTTP 403/token gated scope; VietASR checkpoint và GPT model ID/ngân sách chưa chốt. Xem docs/ai-build-status.md để phân biệt phần đã chạy thật với phần chuẩn bị.


## 29/11/2026 — Micro cho trợ lý AI local

Giữ bố cục MiMi đã duyệt, thêm nút Nói với MiMi / Gửi lời nói khi backend có STT và LLM. Chỉ xin micro sau thao tác bấm; hiện trạng thái thu âm và transcript, dừng hoặc đóng giải phóng track. Từ chối quyền vẫn nhập chữ được; quyền cấp muộn sau hủy cũng được giải phóng. Mỗi lượt tối đa 29 giây; chưa tự nghe liên tục hoặc kết thúc theo im lặng. Calling vẫn demo.

11 test AI frontend đạt (5 test micro và 6 test session cũ), bao gồm 320/390/1440 px; đã xem cả ba screenshot, không tràn ngang hoặc che nút. npm run check đạt. Đây là QA phạm vi micro, không chạy hoặc tuyên bố full taste gate toàn app. Micro dùng thiết bị giả Chrome; chuỗi model thật kiểm bằng WAV tổng hợp, chưa thử giọng người dùng qua micro thật. Backend 41 test đạt, server loopback đạt.


## 29/11/2026 — Sửa theo card tím và Calling rảnh tay đã chốt

Gỡ UI thanh trợ lý phía dưới do triển khai sai yêu cầu. Giữ card tím, mascot, tiêu đề “Bạn cứ nói, MiMi lo!”, nút chính và hai gợi ý. Ô chat chuyển xuống vị trí footer cũ và bỏ dòng xác nhận thanh toán. Khi trò chuyện, trạng thái nghe/nghĩ/nói thay đúng hai dòng mô tả; giữ chiều cao và tăng độ rõ của chữ, không đẩy phần còn lại. Sóng/ánh sáng thể hiện cuộc nói chuyện và có reduced motion.

Một lần bật là nghe; Silero tự nhận hết câu, sau khi trả lời nghe tiếp, không bắt bấm Gửi. Phiên AI ở App giữ qua Stinger vào Calling cũ; không hủy suy luận/ngữ cảnh khi chuyển màn. Nút Gọi MiMi trên điều hướng được trả lại màn Calling. AI bật riêng; các workspace dịch vụ vẫn dùng sandbox/demo. Chưa tự bắt lời nói xen lúc TTS phát; có điều khiển Ngắt lời trong Calling và lệnh kết thúc bằng giọng ở lượt nghe.

Kiểm tra 31 bài frontend khác nhau qua các lượt chạy: card 1440/1920, micro giả Chrome, tự chốt và nghe tiếp, giữ WebSocket qua Stinger, từ chối/quyền cấp muộn, Escape, dữ liệu cá nhân local, hồi quy cinema/bus/Highlands và Calling mobile 320/390. Hai kiểm tra layout cuối được chạy lại sau khi sửa selector tiêu đề; không coi lỗi selector cũ là lỗi bố cục. Đã xem ảnh idle/listening sau khi asset/font tải xong, xác nhận nội dung chính không co/dịch và mô tả không đổi chiều cao. 47 test backend đạt, gồm VietASR thật qua WebSocket không có audio.end; npm run check đạt. Không gọi generation API trong kiểm tra UI/VAD này; không chạy hoặc tuyên bố full taste gate toàn app hay kiểm thử người khiếm thị.
## Card tím: dùng vùng slogan cho hội thoại — 29/11/2026

Theo yêu cầu mới nhất, khi Calling thật dùng vùng slogan và mô tả để hiển thị trạng thái nghe/nghĩ/nói, transcript và phản hồi. Trạng thái thường giữ slogan gốc; mascot, nút gọi, gợi ý và ô nhắn cuối card giữ vị trí. Transcript và phản hồi lấy riêng từ sự kiện AI, không suy ra từ chuỗi thông báo. Phản hồi còn hiển thị khi bắt đầu nghe lượt tiếp theo, thay khi có transcript mới. Nội dung dài cuộn trong vùng riêng, có focus và cuộn bàn phím.

Đã xem ảnh sau khi font/asset tải ở 1440×1000, 1920×1000 và phản hồi dài ở 1440×760; kiểm tra không dịch chuyển CTA/ô nhập khi đổi trạng thái. `npm run check` đạt. Nhóm AI/session/global assistant đạt 18 ca; sau đó nhóm voice chạy lại đạt 6 ca, gồm ca mới kiểm tra phản hồi dài và cuộn bằng bàn phím (19 ca riêng biệt). Có kiểm tra mobile 320/390 giữ lối Calling sẵn có. Các ca này dùng WebSocket giả lập và micro giả của Chrome, không phải benchmark nhận diện/đọc giọng người thật hoặc kiểm thử khả dụng với người khiếm thị. Ảnh QA trong `artifacts/ui/card-final-listening-*.png`, `card-conversation-response-*.png`, `card-conversation-long-1440.png`.
