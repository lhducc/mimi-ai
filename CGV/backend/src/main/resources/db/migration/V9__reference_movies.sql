-- Reference movie catalogue: titles, genres, duration and release dates observed on a public cinema listing
-- on 2026-11-25 (see docs/research/DATA_SOURCES.md). Facts only: no posters, synopses or ratings were copied.
-- Age rating is published only inside poster artwork there, so it is stored as NA (not yet verified).
-- Durations not published yet are NULL. Showtimes for these titles are LUMIO sandbox schedules, not official ones.

ALTER TABLE movies DROP CONSTRAINT movies_age_rating_check;
ALTER TABLE movies ADD CONSTRAINT movies_age_rating_check CHECK (age_rating IN ('P','K','T13','T16','T18','NA'));
ALTER TABLE movies ALTER COLUMN duration_minutes DROP NOT NULL;

-- Retire the fictional NOW_SHOWING / COMING_SOON titles; fictional SPECIAL screenings stay (marked SANDBOX).
UPDATE movies SET status = 'ARCHIVED' WHERE data_origin = 'SANDBOX' AND status IN ('NOW_SHOWING','COMING_SOON');

INSERT INTO movies (title, duration_minutes, release_date, age_rating, genres, format, poster_hue, status, data_origin, source_note, verified_at) VALUES
('Trại Giam Hạnh Phúc', 127, '2026-11-20', 'NA', 'Gia đình, Hài, Tâm Lý', '2D', 54, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/trai-giam-hanh-phuc.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân', 158, '2026-11-20', 'NA', 'Hành Động, Khoa Học Viễn Tưởng, Phiêu Lưu, Thần thoại', '2D', 37, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/hunger-game-sunrise-reaping.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Ngày Con Còn Mẹ', 113, '2026-11-11', 'NA', 'Gia đình, Tâm Lý', '2D', 80, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/ngay-con-con-me.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Ma Mút Con Vượt Kỷ Băng Hà', 73, '2026-11-20', 'NA', 'Hoạt Hình', '2D', 72, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/little-mammoth.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Dune: Hành Tinh Cát - Phần Hai (Chiếu Lại)', 177, '2026-11-18', 'NA', 'Hành Động, Khoa Học Viễn Tưởng', '2D', 217, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/dune-2.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Dune: HàNh Tinh CáT – PhầN Một  (Chiếu Lại)', 165, '2026-11-13', 'NA', 'Hành Động, Khoa Học Viễn Tưởng', '2D', 170, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/dune.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Godzilla Trừ Không', 135, '2026-11-06', 'NA', 'Hành Động, Khoa Học Viễn Tưởng', '2D', 235, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/godzilla-minus-zero.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Ramayana: Khởi Nguồn Một Huyền Thoại', 168, '2026-11-06', 'NA', 'Hành Động, Phiêu Lưu, Tâm Lý, Thần thoại', '2D', 159, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/ramayana.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Ebenezer Phép Màu Đêm Giáng Sinh', 116, '2026-11-13', 'NA', 'Thần thoại', '2D', 150, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/phep-mau-giang-sinh.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Kiến Lé Phiêu Lưu Ké', 77, '2026-11-20', 'NA', 'Hài, Hoạt Hình', '2D', 285, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/arnie-barney-water-quest.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Bò Sữa Bay', 108, '2026-11-06', 'NA', 'Hài, Hành Động, Tâm Lý', '2D', 340, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/bo-sua-bay.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Chị Chị Em Em 3', 122, '2026-10-30', 'NA', 'Tâm Lý, Tình cảm', '2D', 329, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/sister-sister-3.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Kẻ Hồi Sinh', 101, '2026-11-13', 'NA', 'Hành Động', '2D', 12, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/ke-hoi-sinh.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Bí Kíp Luyện Cướp', 122, '2026-11-13', 'NA', 'Hài', '2D', 29, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/bi-kip-luyen-cuop.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Phim Điện Ảnh Thám Tử Siêu Mông: Ngôi Sao Và Mặt Trăng', 77, '2026-11-13', 'NA', 'Hoạt Hình', '2D', 99, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/butt-detective.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Thòng Lọng Ma: Quỷ Cái Đòi Mạng', 105, '2026-11-13', 'NA', 'Kinh Dị', '2D', 52, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/rope-curse-kuntilanak.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Khi Thần Chết Đổ Chuông', 86, '2026-11-06', 'NA', 'Kinh Dị', '2D', 250, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/the-bell-a-call-to-die.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Chàng Mèo Mang Mũ', 107, '2026-11-06', 'NA', 'Gia đình, Hài, Hoạt Hình, Phiêu Lưu', '2D', 54, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/the-cat-in-the-hat.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Clayface', 108, '2026-10-30', 'NA', 'Hồi hộp, Kinh Dị', '2D', 119, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/clayface.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Shaun The Sheep: “Quái Lạ” Ghé Nhà', 81, '2026-10-16', 'NA', 'Gia đình, Hài, Hoạt Hình, Phiêu Lưu', '2D', 340, 'NOW_SHOWING', 'REFERENCE', 'Public listing https://www.cgv.vn/default/shaun-the-sheep-2026.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Những Thảm Họa Phiêu Lưu Mới Của Cliff Booth', 142, '2026-11-25', 'NA', 'Hành Động', '2D', 227, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/cliff-booth.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Viên Đạn Cuối Cùng', NULL, '2027-01-08', 'NA', 'Tâm Lý', '2D', 86, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/vien-dan-cuoi-cung.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Running Man Việt Nam 2026 - Về Nhà', 181, '2026-11-27', 'NA', 'Truyền hình thực tế', '2D', 81, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/running-man-vietnam-ve-nha.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('You Can See Everything - Điểm Mù', 175, '2026-11-27', 'NA', 'Phim tài liệu', '2D', 354, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/diem-mu.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Gặp Gỡ Thông Gia: Dâu Mới Trình Làng', 106, '2026-11-27', 'NA', 'Hài', '2D', 32, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/focker-in-law.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Vỏ Bọc Tân Binh', NULL, '2026-11-27', 'NA', 'Bí ẩn, Hồi hộp, Tâm Lý', '2D', 138, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/vo-boc-tan-binh.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Hexe: Thế Giới Phép Thuật', 110, '2026-11-27', 'NA', 'Gia đình, Hài, Hoạt Hình, Phiêu Lưu, Thần thoại', '2D', 118, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/hexed.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Kumanthong: Quỷ Thắp Nhang', NULL, '2026-11-27', 'NA', 'Kinh Dị', '2D', 334, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/quy-thap-nhang.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Mẹ Mìn: Giao Kèo Với Quỷ', 113, '2026-12-02', 'NA', 'Bí ẩn, Hồi hộp, Tâm Lý', '2D', 154, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/me-min.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Đêm Hung Tàn 2', NULL, '2026-12-04', 'NA', 'Hài, Hành Động', '2D', 50, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/violent-night-2.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Red Thread', 125, '2026-12-04', 'NA', 'Kinh Dị', '2D', 224, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/con-mat-thu-3.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Bắt Cá Ba Tay', NULL, '2026-12-04', 'NA', 'Hài, Tình cảm', '2D', 331, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/bat-ca-ba-tay.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Đơn Hàng Ma Ám', NULL, '2026-12-11', 'NA', 'Kinh Dị', '2D', 358, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/paket-santet.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Dune: HàNh Tinh CáT - PhầN Ba', NULL, '2026-12-18', 'NA', 'Hành Động, Khoa Học Viễn Tưởng', '2D', 232, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/dune-pt3.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Avengers: Ngày Tận Thế', NULL, '2026-12-18', 'NA', 'Hành Động, Khoa Học Viễn Tưởng, Phiêu Lưu', '2D', 108, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/avengers-doomsday.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Huyết Thống', NULL, '2026-12-25', 'NA', 'Kinh Dị', '2D', 28, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/huyet-thong.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Người Mẹ Xấu', NULL, '2026-12-31', 'NA', 'Hành Động, Tâm Lý', '2D', 164, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/nguoi-me-xau.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Phim Angry Birds 3', NULL, '2027-01-01', 'NA', 'Hoạt Hình', '2D', 76, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/angry-birds-3.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Trên Con Đường Mới', NULL, '2027-01-01', 'NA', 'Hành Động, Tình cảm', '2D', 181, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/tren-con-duong-moi.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Cộng Trừ Nhân Chia', NULL, NULL, 'NA', 'Hồi hộp, Tâm Lý', '2D', 178, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/cong-tru-nhan-chia.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Hậu Duệ Máu Và Xương', NULL, '2027-01-22', 'NA', 'Phiêu Lưu, Thần thoại', '2D', 232, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/children-blood-bone.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Bóng Người Bên Sông', NULL, '2027-01-15', 'NA', 'Kinh Dị', '2D', 10, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/river.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Chuyến Đi Nhớ Đời', NULL, '2027-01-22', 'NA', 'Gia đình', '2D', 227, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/chuyen-di-nho-doi.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Kỷ Băng Hà: Điểm Bùng Nổ', NULL, NULL, 'NA', 'Hài, Hoạt Hình, Phiêu Lưu', '2D', 219, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/iceage-boiling-point.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Thám Tử Kiên: Lời Nguyền Hoàng Kim', NULL, '2027-02-06', 'NA', 'Tâm Lý', '2D', 357, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/tham-tu-kien-2.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Loạn Thế', NULL, '2027-02-06', 'NA', 'Hành Động', '2D', 283, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/loan-the.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Yêu Sai Yêu LạI!', NULL, '2027-02-19', 'NA', 'Gia đình, Hài, Tình cảm', '2D', 286, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/yeu-sai-yeu-lai.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Werwulf Ma Sói', NULL, '2027-02-26', 'NA', 'Kinh Dị', '2D', 128, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/werwulf.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Gatto: Cuộc Phiêu Lưu Của Mèo Nero', NULL, '2027-03-05', 'NA', 'Hài, Hoạt Hình, Phiêu Lưu', '2D', 34, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/gatto.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('ĐiềU CòN LạI', NULL, NULL, 'NA', 'Hồi hộp, Tâm Lý', '2D', 244, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/remain.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Quỷ Ám: Kẻ Tử Đạo', NULL, '2027-03-12', 'NA', 'Kinh Dị', '2D', 174, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/exorcist-martyrs.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Không Đơn Độc', NULL, '2027-04-16', 'NA', 'Hoạt Hình', '2D', 107, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/not-alone.html', TIMESTAMPTZ '2026-11-25 01:30:00+07'),
('Chiến Bào', NULL, NULL, 'NA', 'Lịch Sử', '2D', 332, 'COMING_SOON', 'REFERENCE', 'Public listing https://www.cgv.vn/default/chien-bao.html', TIMESTAMPTZ '2026-11-25 01:30:00+07');
