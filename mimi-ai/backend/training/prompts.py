"""Distinct prompt groups for train/dev/test; no synthetic recordings or labels."""
GROUPS = {
    'train': {
        'mimi': [
            'Xin chào MiMi.', 'MiMi ơi, bạn có nghe mình không?', 'MiMi giúp mình một chút nhé.',
            'Cảm ơn MiMi, mình hiểu rồi.', 'MiMi, hôm nay bạn có thể giúp gì cho mình?',
            'Mình muốn nói chuyện với MiMi.', 'MiMi ơi, cho mình hỏi một chuyện.',
            'MiMi, nhắc lại giúp mình nhé.', 'MiMi đang nghe mình nói phải không?',
            'Chào MiMi, mình muốn đặt vé.', 'MiMi, kết thúc cuộc nói chuyện nhé.',
            'MiMi ơi, dừng phản hồi giúp mình.',
        ],
        'cinema': [
            'Mình muốn xem phim ở rạp Quốc Thanh.', 'Chọn Cinestar Quốc Thanh giúp mình.',
            'Rạp Cinestar Hai Bà Trưng có phim gì?', 'Mình muốn đổi sang Cinestar Sinh Viên.',
            'Có những bộ phim nào đang được chiếu?', 'Cho mình xem phim Dune, phần hai.',
            'Mình muốn xem Những mảnh ghép cảm xúc hai.', 'Deadpool và Wolverine có suất tối không?',
            'Chọn suất hai mươi giờ ba mươi ở Quốc Thanh.', 'Mình chọn hai ghế E một và E hai.',
            'Đổi rạp, nhưng giữ nguyên phim giúp mình.', 'Cinestar Quốc Thanh, không phải rạp Sinh Viên.',
        ],
        'bus': [
            'Đặt vé xe từ Sài Gòn đi Đà Lạt.', 'Mình muốn đi từ Đà Lạt về Thành phố Hồ Chí Minh.',
            'Điểm đi là Thành phố Hồ Chí Minh, điểm đến là Vũng Tàu.', 'Cho mình hai vé đi Cần Thơ.',
            'Đổi ngày đi sang ngày năm tháng mười hai.', 'Mình đi ngày mai, ba người.',
            'Tìm chuyến xe lúc tám giờ sáng.', 'Đổi thành bốn hành khách, giữ nguyên ngày.',
            'Mình chọn chỗ A một và B một.', 'Đà Lạt đi Sài Gòn, không phải chiều ngược lại.',
        ],
        'highlands': [
            'Đặt Highlands cho mình nhé.', 'Mình muốn hai ly phin sữa đá.',
            'Cho mình một ly bạc xỉu ở Highlands Coffee.', 'Trà sen vàng, ít đá giúp mình.',
            'Đổi từ nhận tại quầy sang giao tận nơi.', 'Bớt một ly phin sữa đá.',
            'Mình muốn xem lại giỏ Highlands.', 'Highlands Coffee, không phải Jollibee.',
        ],
        'correction': [
            'Không phải Quốc Thanh, mình chọn Hai Bà Trưng.', 'Mình nói rạp Quốc Thanh.',
            'Đổi điểm đi thành Đà Lạt, điểm đến là Sài Gòn.', 'Không đặt vé xe, mình muốn đặt vé phim.',
            'Giữ ngày đi, chỉ đổi số người thành ba.', 'Mình chưa muốn chọn ghế.',
            'Chưa xác nhận đặt vé, cho mình xem lại trước.', 'Mình đổi ý, quay lại chọn phim nhé.',
            'Hai người, không phải ba người.', 'Mười chín giờ mười lăm, không phải chín giờ.',
        ],
        'contrast': [
            'Mình đang ở nhà.', 'Bạn giúp mình được không?', 'Mình muốn tìm một bộ phim vui.',
            'Ngày mai mình bận rồi.', 'Mình chưa rõ giá vé.', 'Mình cần đổi ngày đi.',
            'Tên rạp là Quốc Thanh.', 'Mình cảm ơn bạn nhé.',
        ],
    },
    'dev': {
        'mimi': ['A lô MiMi, mình cần bạn hỗ trợ.', 'MiMi nhé, mình nói lại từ đầu.'],
        'cinema': ['Tìm phim hoạt hình ở Cinestar Quốc Thanh cho mình.', 'Suất hai mươi giờ ba mươi tại rạp Hai Bà Trưng.'],
        'bus': ['Ba vé Đà Lạt về Sài Gòn vào ngày mười hai tháng mười hai.', 'Mình muốn đổi tuyến sang Thành phố Hồ Chí Minh đi Vũng Tàu.'],
        'highlands': ['Mình đặt bạc xỉu tại Highlands, nhận ở quầy.', 'Hai trà sen vàng và một phin sữa đá nhé.'],
        'correction': ['Mình vừa nói Cinestar Sinh Viên chứ không phải Quốc Thanh.', 'Không đổi hành trình, chỉ đổi ngày thôi.'],
        'contrast': ['Lịch của mình hôm nay còn trống.', 'Bạn nhắc lại lựa chọn của mình nhé.'],
    },
    'test': {
        'mimi': ['Chào MiMi, mình nhờ đặt vé xem phim tối nay.', 'MiMi ơi, nghe rõ rồi thì trả lời mình nhé.'],
        'cinema': ['Mình chọn Cinestar Quốc Thanh, phim Dune phần hai, hai người.', 'Mở sơ đồ ghế suất mười chín giờ mười lăm ở Cinestar Sinh Viên.'],
        'bus': ['Tìm xe Đà Lạt về Thành phố Hồ Chí Minh cho bốn người.', 'Hai hành khách từ Sài Gòn đến Đà Lạt ngày năm tháng mười hai năm hai nghìn không trăm hai mươi sáu.'],
        'highlands': ['MiMi đặt giúp mình hai bạc xỉu ở Highlands Coffee.', 'Giỏ của mình chỉ còn một trà sen vàng thôi.'],
        'correction': ['Mình cần vé phim tại rạp Quốc Thanh, không phải vé xe.', 'Giữ nguyên ba người và đổi điểm đến thành Vũng Tàu.'],
        'contrast': ['Mình muốn tự kiểm tra thông tin trước khi xác nhận.', 'Đây là lựa chọn của mình, bạn giữ lại nhé.'],
    },
}

PROMPTS = [
    {'id': f'{split}-{category}-{index:02}', 'split': split, 'category': category,
     'group': f'{split}-{category}-{index:02}', 'text': text}
    for split, categories in GROUPS.items() for category, texts in categories.items()
    for index, text in enumerate(texts, 1)
]
