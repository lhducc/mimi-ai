-- DEMO DATA ONLY. Fictional cinemas and movies invented for the LUMIO sandbox.
-- Nothing here is real cinema inventory.

INSERT INTO cinemas (slug, name, address, city, hotline, description) VALUES
 ('lumio-campus', 'LUMIO Campus (Demo)', 'Khu Văn hóa Sinh viên giả lập, Phường Demo, TP. HCM', 'TP. HCM', '1900 0000',
  'Rạp demo lấy cảm hứng bố cục trang rạp chiếu phim. Dữ liệu hoàn toàn hư cấu.'),
 ('lumio-riverside', 'LUMIO Riverside (Demo)', '12 Đường Bờ Sông Mẫu, Quận Demo, TP. HCM', 'TP. HCM', '1900 0001',
  'Rạp demo thứ hai để thử chọn rạp.');

INSERT INTO halls (cinema_id, name, hall_type)
SELECT c.id, h.name, h.t FROM cinemas c
CROSS JOIN (VALUES ('Phòng 1','2D'), ('Phòng 2','3D'), ('Phòng 3','PREMIUM')) AS h(name, t);

-- Seat layout per hall: rows A..H; A-D standard, E-G VIP (centre), H couple seats.
INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
SELECT h.id, r.lbl, n,
       CASE WHEN r.lbl IN ('E','F','G') AND n BETWEEN 3 AND 10 THEN 'VIP' ELSE 'STANDARD' END
FROM halls h
CROSS JOIN (VALUES ('A'),('B'),('C'),('D'),('E'),('F'),('G')) AS r(lbl)
CROSS JOIN generate_series(1, 12) AS n;

INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
SELECT h.id, 'H', n, 'COUPLE' FROM halls h CROSS JOIN generate_series(1, 5) AS n;

INSERT INTO movies (title, original_title, synopsis, duration_minutes, release_date, age_rating, language, country, genres, format, poster_hue, status) VALUES
 ('Quỹ Đạo Cuối Cùng', 'The Last Orbit', 'Một phi hành đoàn nhỏ phải đưa trạm vũ trụ cũ về nhà trước khi nó rơi khỏi quỹ đạo.', 128, CURRENT_DATE - 10, 'T13', 'Phụ đề', 'Việt Nam (demo)', 'Khoa học viễn tưởng, Phiêu lưu', '2D', 250, 'NOW_SHOWING'),
 ('Mùa Hạ Ở Đà Lạt', 'Dalat Summer', 'Ba người bạn cũ gặp lại trong một mùa hè mưa và mở lại chiếc hộp kỷ niệm.', 104, CURRENT_DATE - 5, 'K', 'Tiếng Việt', 'Việt Nam (demo)', 'Tình cảm, Gia đình', '2D', 330, 'NOW_SHOWING'),
 ('Bóng Đêm Bến Cảng', 'Harbor Shadows', 'Thám tử nghỉ hưu bị cuốn vào vụ mất tích ở bến cảng lúc nửa đêm.', 117, CURRENT_DATE - 3, 'T18', 'Phụ đề', 'Demo', 'Hình sự, Giật gân', '2D', 210, 'NOW_SHOWING'),
 ('Mèo Mây Phiêu Lưu', 'Cloud Cat Adventure', 'Chú mèo làm từ mây đi tìm cầu vồng bị đánh cắp.', 92, CURRENT_DATE - 14, 'P', 'Lồng tiếng', 'Demo', 'Hoạt hình, Gia đình', '3D', 45, 'NOW_SHOWING'),
 ('Nhịp Tim Thành Phố', 'City Pulse', 'Một DJ trẻ và tay đua xe đạp giao hàng cùng cứu khu chợ đêm.', 111, CURRENT_DATE - 2, 'T16', 'Tiếng Việt', 'Việt Nam (demo)', 'Hành động, Âm nhạc', '2D', 290, 'NOW_SHOWING'),
 ('Ngọn Hải Đăng Thứ Bảy', 'The Seventh Lighthouse', 'Người gác hải đăng nhận được tín hiệu từ con tàu đã chìm 50 năm trước.', 121, CURRENT_DATE + 12, 'T16', 'Phụ đề', 'Demo', 'Bí ẩn, Kinh dị', '2D', 190, 'COMING_SOON'),
 ('Vương Quốc Giấy', 'Paper Kingdom', 'Những nhân vật origami sống dậy trong một tiệm sách cũ.', 98, CURRENT_DATE + 20, 'P', 'Lồng tiếng', 'Demo', 'Hoạt hình', '3D', 20, 'COMING_SOON'),
 ('Đêm Phim Kinh Điển: Sóng Âm', 'Classic Night: Soundwave', 'Suất chiếu đặc biệt hư cấu kèm giao lưu ê-kíp (demo).', 135, CURRENT_DATE - 30, 'T13', 'Phụ đề', 'Demo', 'Âm nhạc, Tài liệu', 'PREMIUM', 275, 'SPECIAL');

INSERT INTO concessions (name, category, description, price) VALUES
 ('Combo Solo', 'COMBO', '1 bắp ngọt lớn + 1 nước 32oz', 89000),
 ('Combo Couple', 'COMBO', '1 bắp lớn + 2 nước 32oz', 119000),
 ('Bắp Caramel', 'POPCORN', 'Bắp rang caramel cỡ lớn', 65000),
 ('Bắp Phô Mai', 'POPCORN', 'Bắp rang phô mai cỡ lớn', 65000),
 ('Nước Ngọt 32oz', 'DRINK', 'Nước ngọt có ga', 39000),
 ('Trà Đào', 'DRINK', 'Trà đào cam sả', 45000),
 ('Xúc Xích Nướng', 'SNACK', 'Xúc xích nướng phô mai', 42000);
