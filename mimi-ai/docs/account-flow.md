# Luồng tài khoản MiMi (frontend demo)

## Phạm vi

Đăng ký / đăng nhập bằng số điện thoại Việt Nam, chuẩn hóa +84 về 0; dùng OTP mô phỏng 123456 được công bố trên màn hình. Không SMS, mật khẩu, xác minh quyền sở hữu hoặc backend thật. Tài khoản chỉ tồn tại trong trình duyệt đã tạo; không dùng cho dữ liệu thật hoặc kiểm soát truy cập thực tế.

Đăng ký và đăng nhập dùng cùng form số điện thoại; onboarding dùng lại số này, không yêu cầu nhập lại. Tên và email cùng số điện thoại là các trường cần có, chỉ điền một lần trong onboarding:

1. Kiểm tra thông tin cơ bản.
2. Nhập một địa chỉ đầu tiên (nhãn, địa chỉ chi tiết, phường/xã và tỉnh/thành phố), tùy chọn ghim GPS; đọc chính sách và tự tick đồng ý trước khi hoàn tất.

Khi đã bắt đầu phiên nhưng chưa hoàn tất, các route ứng dụng chính đều render onboarding; landing và màn đăng nhập vẫn truy cập được, không có sidebar/bottom nav để bỏ qua. Reload vẫn giữ tài khoản chưa hoàn tất và thông tin cơ bản đã lưu; nội dung địa chỉ chưa xác nhận và checkbox không được tự đồng ý/lưu. Đường quay lại tác vụ lưu riêng để sau onboarding vẫn trở về bước đặt vé đã chọn. Không có nút bỏ qua onboarding; người dùng vẫn có thể quay về trang giới thiệu.

## Hồ sơ và địa chỉ

Hồ sơ mở ở chế độ xem. Chỉnh sửa tên/email có Lưu/Hủy; số điện thoại là định danh đăng nhập nên không đổi trong form. Không còn sở thích/thể loại. Địa chỉ thêm, sửa, xóa, đặt mặc định; giữ ít nhất một địa chỉ, tối đa 20 trong demo. Xóa địa chỉ mặc định chọn địa chỉ còn lại đầu tiên. Khu vực trên header lấy từ địa chỉ mặc định; contact checkout vẫn điền sẵn từ hồ sơ và có thể sửa riêng cho đơn.

Đăng xuất có khối nổi bật, hover/focus và dialog xác nhận. Đăng xuất giữ hồ sơ và đơn của tài khoản để đăng nhập lại, xóa dữ liệu tác vụ đang mở khỏi phiên khách. Tài khoản khác có hồ sơ/địa chỉ/đơn riêng. “Xóa tài khoản demo / rút đồng ý” xóa bản ghi tài khoản hiện tại và kết thúc phiên, không xóa tài khoản khác. Không gọi mạng để đăng nhập hoặc xóa tài khoản.

Dữ liệu: mimi.demo.accounts chứa hồ sơ/đơn theo số điện thoại; mimi.demo.profile và mimi.demo.orders là bản làm việc của phiên. Các key cũ giữ để tương thích luồng đặt vé. Phiên cũ chưa có địa chỉ/consent cần onboarding lại; phiên không có số điện thoại hợp lệ về màn đăng nhập. Đây là dữ liệu localStorage, không phải xác thực bảo mật; xóa dữ liệu trình duyệt làm mất tài khoản demo.

Mở rộng24/11/2026: accounts giữ thêm reminders tùy chọn theo tài khoản; mimi.demo.reminders là bản làm việc của phiên. Đăng xuất xóa danh sách làm việc và draft bus/Highlands, đăng nhập lấy lại đơn/reminders của đúng tài khoản. Bus selection và bước review Highlands được giữ khi khách đi qua đăng nhập để lưu lựa chọn. Việc cần nhớ chỉ lưu trên thiết bị, chưa có thông báo nền. Chính sách trong ứng dụng đã bổ sung mục đích/dữ liệu này; không có dịch vụ mạng mới.

## Vị trí

Dùng navigator.geolocation.getCurrentPosition chỉ sau thao tác bấm. Trình duyệt xin quyền riêng, HTTPS hoặc localhost cần thiết. Lấy một lần, timeout 10 giây, không watchPosition/theo dõi nền. Lưu latitude, longitude, accuracy cùng địa chỉ khi người dùng lưu; có thể gỡ tọa độ. Hủy/đóng editor bỏ kết quả pending. Sau khi người dùng bấm nút với thông báo gửi tọa độ, gọi Photon/komoot một lần để reverse-geocode từ OpenStreetMap. Điền địa chỉ chi tiết và khu vực từ kết quả, không ghi đè trường người dùng vừa sửa trong lúc chờ. Timeout tra cứu 8 giây; đóng editor/gỡ vị trí hủy request. Không gửi tên, email hay số điện thoại kèm tọa độ. Dịch vụ nhận IP của trình duyệt; có attribution OpenStreetMap. Không tự điền khi không có kết quả và không dùng vị trí IP làm GPS. Người dùng kiểm tra/sửa địa chỉ gần đúng, bổ sung số nhà; lỗi mạng/ngoại tuyến có thể nhập tay. Thiếu hỗ trợ, bị từ chối quyền, lỗi định vị hoặc timeout đều có hướng nhập tay. Quyền thật trên thiết bị vẫn phụ thuộc OS/trình duyệt; test mô phỏng không thay thế kiểm tra điện thoại vật lý.

## Chính sách dữ liệu

Dialog công bố loại dữ liệu, mục đích, localStorage/thời gian giữ tới khi xóa, không gửi trường hồ sơ cho đối tác trong demo; GPS gửi tọa độ đến Photon khi người dùng chủ động yêu cầu tra địa chỉ, quyền xem/sửa/xóa/rút đồng ý và GPS tùy chọn. Checkbox không tick sẵn; đọc/đóng dialog không thay trạng thái đồng ý. Khi hoàn tất lưu phiên bản 2026-11-23 và acceptedAt. Không kèm đồng ý quảng cáo. Có thể đọc lại và xóa tài khoản ở hồ sơ.

Tham chiếu pháp lý chính thức đã xem ngày 23/11/2026: [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, hiệu lực 01/01/2026](https://vanban.chinhphu.vn/?docid=214590&pageid=27160), [Bộ Công an giải thích quyền của chủ thể dữ liệu](https://bocongan.gov.vn/chinh-sach-phap-luat/bai-viet/luat-bao-ve-du-lieu-ca-nhan-chinh-thuc-co-hieu-luc-thi-hanh-tu-ngay-01-01-2026-1767186124). UI thực hiện sự đồng ý rõ ràng và khả năng rút đồng ý trong phạm vi demo. Không tuyên bố một checkbox là đủ để tuân thủ toàn bộ pháp luật. Trước khi triển khai dữ liệu thật cần rà soát pháp lý, xác định đơn vị kiểm soát dữ liệu, đầu mối liên hệ và đầy đủ hoạt động xử lý/backend thực tế.

Không deploy trong thay đổi này; cần người dùng duyệt luồng local.

Nguồn reverse-geocode: [Photon API](https://github.com/komoot/photon/blob/master/docs/api-v1.md), [quy định demo server](https://github.com/komoot/photon#demo-server). Chỉ gọi một request mỗi lần bấm, không autocomplete, không theo dõi liên tục. Public demo không cam kết availability; khi vận hành thật cần nhà cung cấp/hạ tầng và chính sách phù hợp lưu lượng. Đã xác minh CORS qua Chrome bằng tọa độ mẫu, không dùng vị trí thật của người dùng trong công cụ kiểm thử.

Tinh chỉnh viewport: bước thông tin dùng dấu * cho tên/SĐT/email, không thêm câu bắt buộc dài. Địa chỉ xếp các ô nhập trước GPS. Desktop đủ không gian giữ hai khối mascot/form trong viewport; nội dung phát sinh/viewport thấp vẫn cuộn để truy cập đủ. Chỉ hiện phản hồi GPS hữu ích và attribution tại form; mô tả xử lý vị trí đầy đủ nằm trong chính sách. Không còn lối Để sau/khách trong onboarding.

Cập nhật 2026-11-24: xác nhận đăng xuất đưa người dùng về #landing; chọn Ở lại giữ nguyên trang hồ sơ. Tải lại landing vẫn ở trạng thái chưa đăng nhập; dữ liệu tài khoản được giữ để đăng nhập lại.

Cập nhật giao diện24/11/2026: login mở chính sách dữ liệu tại chỗ, giữ SĐT đang nhập/focus khi đóng; các nhãn về lưu trên thiết bị được gỡ khỏi màn chính nhưng thông tin kỹ thuật/phạm vi xác minh vẫn có trong chính sách. Onboarding email riêng một hàng; Quay lại ở trái/CTA ở phải trên desktop, xếp dọc CTA trước ở mobile. Đính chính: bước địa chỉ desktop giữ kích thước lớn card MiMi, form cùng chiều cao và cùng hai mép; nút tiếp tục ngắn căn phải, chữ CTA bắt đầu cũng căn phải.
