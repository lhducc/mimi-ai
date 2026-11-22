GATE: OPEN 41 — đã dùng đủ 3 vòng taste checker. Không có waiver.

# Kiểm tra UI MiMi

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
