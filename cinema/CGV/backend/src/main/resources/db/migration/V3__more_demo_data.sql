-- MORE DEMO DATA. All names are fictional and invented for the LUMIO sandbox.

INSERT INTO cinemas (slug, name, address, city, hotline, description) VALUES
 ('lumio-quang-trung', 'LUMIO Quang Trung (Demo)', '271 Đường Mẫu Quang Trung, Quận Gò Vấp Demo, TP. HCM', 'TP. HCM', '1900 0002', 'Rạp demo khu Bắc thành phố.'),
 ('lumio-thu-duc', 'LUMIO Thủ Đức (Demo)', 'Tầng 4, TTTM Giả Lập, TP. Thủ Đức, TP. HCM', 'TP. HCM', '1900 0003', 'Rạp demo trong trung tâm thương mại.'),
 ('lumio-hai-ba-trung', 'LUMIO Hai Bà Trưng (Demo)', '135 Phố Thử Nghiệm, Quận Hai Bà Trưng, Hà Nội', 'Hà Nội', '1900 0004', 'Rạp demo tại Hà Nội.'),
 ('lumio-da-nang', 'LUMIO Đà Nẵng (Demo)', '88 Đường Ven Biển Mẫu, Quận Hải Châu, Đà Nẵng', 'Đà Nẵng', '1900 0005', 'Rạp demo miền Trung.'),
 ('lumio-can-tho', 'LUMIO Cần Thơ (Demo)', '12 Bến Ninh Kiều Mẫu, Quận Ninh Kiều, Cần Thơ', 'Cần Thơ', '1900 0006', 'Rạp demo miền Tây.');

INSERT INTO halls (cinema_id, name, hall_type)
SELECT c.id, h.name, h.t FROM cinemas c
CROSS JOIN (VALUES ('Phòng 1','2D'), ('Phòng 2','2D'), ('Phòng 3','3D'), ('Phòng 4','PREMIUM')) AS h(name, t)
WHERE c.slug IN ('lumio-quang-trung','lumio-thu-duc','lumio-hai-ba-trung','lumio-da-nang','lumio-can-tho');

-- Seats for halls that have none yet: rows A..J, 14 per row, VIP centre of F..I, couple row K.
INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
SELECT h.id, r.lbl, n,
       CASE WHEN r.lbl IN ('F','G','H','I') AND n BETWEEN 4 AND 11 THEN 'VIP' ELSE 'STANDARD' END
FROM halls h
CROSS JOIN (VALUES ('A'),('B'),('C'),('D'),('E'),('F'),('G'),('H'),('I'),('J')) AS r(lbl)
CROSS JOIN generate_series(1, 14) AS n
WHERE NOT EXISTS (SELECT 1 FROM seats s WHERE s.hall_id = h.id);

INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
SELECT h.id, 'K', n, 'COUPLE' FROM halls h CROSS JOIN generate_series(1, 6) AS n
WHERE NOT EXISTS (SELECT 1 FROM seats s WHERE s.hall_id = h.id AND s.row_label = 'K');

INSERT INTO movies (title, original_title, synopsis, duration_minutes, release_date, age_rating, language, country, genres, format, poster_hue, status) VALUES
 ('Gió Qua Phố Cổ', 'Wind Through the Old Quarter', 'Một hoạ sĩ già và cô bé đưa thư cùng vẽ lại con phố sắp bị giải toả.', 109, CURRENT_DATE - 8, 'P', 'Tiếng Việt', 'Việt Nam (demo)', 'Gia đình, Chính kịch', '2D', 35, 'NOW_SHOWING'),
 ('Kẻ Săn Bão', 'Storm Chaser', 'Đội săn bão nghiệp dư đuổi theo cơn lốc lớn nhất thập kỷ.', 124, CURRENT_DATE - 6, 'T13', 'Phụ đề', 'Demo', 'Hành động, Thảm hoạ', 'IMAX', 200, 'NOW_SHOWING'),
 ('Tiệm Bánh Nửa Đêm', 'Midnight Bakery', 'Tiệm bánh chỉ mở lúc nửa đêm và chỉ bán cho người có chuyện buồn.', 101, CURRENT_DATE - 12, 'K', 'Tiếng Việt', 'Việt Nam (demo)', 'Tình cảm, Hài', '2D', 15, 'NOW_SHOWING'),
 ('Mã Số 404', 'Code 404', 'Một lập trình viên phát hiện thành phố ảo mình tạo ra đang tự viết lại chính nó.', 118, CURRENT_DATE - 4, 'T16', 'Phụ đề', 'Demo', 'Khoa học viễn tưởng, Giật gân', '2D', 160, 'NOW_SHOWING'),
 ('Ngôi Nhà Trên Đồi Sương', 'House on Misty Hill', 'Gia đình mới chuyển đến nghe tiếng piano mỗi đêm từ tầng áp mái.', 99, CURRENT_DATE - 9, 'T18', 'Tiếng Việt', 'Việt Nam (demo)', 'Kinh dị', '2D', 270, 'NOW_SHOWING'),
 ('Đường Đua Sao Băng', 'Meteor Rally', 'Cuộc đua xe xuyên sa mạc giữa những tay đua cuối cùng của thế kỷ.', 131, CURRENT_DATE - 1, 'T13', 'Phụ đề', 'Demo', 'Hành động, Phiêu lưu', 'IMAX', 10, 'NOW_SHOWING'),
 ('Cá Voi Và Cậu Bé', 'The Whale and the Boy', 'Cậu bé làng chài kết bạn với một chú cá voi lạc đàn.', 95, CURRENT_DATE - 20, 'P', 'Lồng tiếng', 'Demo', 'Hoạt hình, Phiêu lưu', '3D', 190, 'NOW_SHOWING'),
 ('Luật Sư Bất Đắc Dĩ', 'Reluctant Counsel', 'Thợ sửa khoá bị ép phải bào chữa trong phiên toà lớn nhất năm.', 113, CURRENT_DATE - 7, 'T16', 'Tiếng Việt', 'Việt Nam (demo)', 'Hài, Hình sự', '2D', 55, 'NOW_SHOWING'),
 ('Vũ Điệu Cuối Mùa', 'Last Dance of the Season', 'Nhóm vũ công đường phố có một cơ hội cuối để giữ sân tập.', 106, CURRENT_DATE - 11, 'T13', 'Tiếng Việt', 'Việt Nam (demo)', 'Âm nhạc, Thanh xuân', '2D', 320, 'NOW_SHOWING'),
 ('Biên Giới Băng', 'Frozen Frontier', 'Đội cứu hộ vùng cực mắc kẹt cùng một bí mật dưới lớp băng.', 127, CURRENT_DATE - 3, 'T16', 'Phụ đề', 'Demo', 'Phiêu lưu, Giật gân', 'PREMIUM', 185, 'NOW_SHOWING'),
 ('Người Giữ Đồng Hồ', 'The Clockkeeper', 'Ông thợ đồng hồ có thể dừng thời gian đúng một phút mỗi ngày.', 115, CURRENT_DATE + 7, 'T13', 'Phụ đề', 'Demo', 'Giả tưởng, Chính kịch', '2D', 40, 'COMING_SOON'),
 ('Siêu Thú Cơ Khí', 'Mecha Beasts', 'Những cỗ máy hình thú bảo vệ thành phố khỏi đợt sóng thần.', 122, CURRENT_DATE + 15, 'T13', 'Lồng tiếng', 'Demo', 'Hành động, Khoa học viễn tưởng', 'IMAX', 230, 'COMING_SOON'),
 ('Hẹn Em Ngày Nắng', 'See You on a Sunny Day', 'Hai người lạ hẹn nhau mỗi năm một lần ở cùng một nhà ga.', 104, CURRENT_DATE + 25, 'K', 'Tiếng Việt', 'Việt Nam (demo)', 'Tình cảm', '2D', 345, 'COMING_SOON'),
 ('Lời Nguyền Giếng Cổ', 'Curse of the Old Well', 'Nhóm làm phim tài liệu đánh thức một truyền thuyết làng quê.', 97, CURRENT_DATE + 32, 'T18', 'Tiếng Việt', 'Việt Nam (demo)', 'Kinh dị', '2D', 290, 'COMING_SOON'),
 ('Phi Đội Giấy', 'Paper Squadron', 'Đàn máy bay giấy của lớp 5B bay khắp thành phố.', 90, CURRENT_DATE + 40, 'P', 'Lồng tiếng', 'Demo', 'Hoạt hình, Gia đình', '3D', 60, 'COMING_SOON'),
 ('Hoà Nhạc Ánh Sáng (Đặc biệt)', 'Concert of Lights', 'Suất chiếu đặc biệt hư cấu: phim hoà nhạc kèm hiệu ứng ánh sáng trong phòng.', 140, CURRENT_DATE - 2, 'P', 'Không thoại', 'Demo', 'Âm nhạc', 'PREMIUM', 50, 'SPECIAL'),
 ('Marathon Kinh Dị Đêm Thứ Sáu', 'Friday Horror Marathon', 'Suất đặc biệt hư cấu ghép 2 phim ngắn kinh dị, chiếu muộn.', 150, CURRENT_DATE - 1, 'T18', 'Phụ đề', 'Demo', 'Kinh dị', '2D', 300, 'SPECIAL');

INSERT INTO concessions (name, category, description, price) VALUES
 ('Combo Gia Đình', 'COMBO', '2 bắp lớn + 4 nước 22oz', 199000),
 ('Combo Bạn Bè', 'COMBO', '1 bắp lớn + 3 nước 22oz + 1 snack', 169000),
 ('Bắp Bơ Mặn', 'POPCORN', 'Bắp rang bơ mặn cỡ vừa', 55000),
 ('Bắp Mix 2 Vị', 'POPCORN', 'Nửa caramel, nửa phô mai', 72000),
 ('Nước Suối', 'DRINK', 'Chai 500ml', 20000),
 ('Trà Sữa Trân Châu', 'DRINK', 'Size L', 49000),
 ('Cà Phê Sữa Đá', 'DRINK', 'Ly 16oz', 35000),
 ('Nachos Phô Mai', 'SNACK', 'Bánh nachos kèm sốt phô mai', 59000),
 ('Khoai Tây Lắc', 'SNACK', 'Khoai tây chiên lắc phô mai', 45000),
 ('Kẹo Dẻo Trái Cây', 'SNACK', 'Gói 100g', 30000);
