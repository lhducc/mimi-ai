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
