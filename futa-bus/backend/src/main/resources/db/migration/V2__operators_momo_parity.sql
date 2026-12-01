-- Operators (nha xe), operator reviews, and richer amenities. Portable: H2 (PostgreSQL mode) and PostgreSQL 16.
-- Lists are comma-separated varchar; boarding_guide lines are separated by a pipe.

create table operator (
  id varchar(60) primary key,
  name varchar(120) not null,
  short_name varchar(40) not null,
  logo_url varchar(240),
  rating numeric(2,1) not null,
  review_count int not null default 0,
  gallery varchar(1000),
  boarding_guide varchar(1000),
  cancel_policy varchar(500),
  hotline varchar(30),
  is_featured boolean not null default false
);

create table operator_review (
  id varchar(40) primary key,
  operator_id varchar(60) not null,
  author_name varchar(120) not null,
  rating int not null,
  review_text varchar(1000),
  tags varchar(300),
  created_at timestamp not null
);
create index ix_operator_review_op on operator_review(operator_id, created_at);

insert into operator(id,name,short_name,logo_url,rating,review_count,gallery,boarding_guide,cancel_policy,hotline,is_featured) values
('op-futa', 'Phương Trang', 'FUTA', '/images/operators/op-futa-logo.png', 5.0, 1280,
 '/images/operators/op-futa-1.jpg,/images/operators/op-futa-2.jpg,/images/operators/op-futa-3.jpg,/images/operators/op-futa-4.jpg',
 'Quét mã QR trong vé điện tử để lên xe.|Hoặc dùng mã đặt vé đổi vé tại quầy.|Liên hệ 1900 6067 nếu có nhu cầu trung chuyển.',
 'Hủy trước 24 giờ hoàn 90%. Từ 12 đến 24 giờ hoàn 70%. Dưới 12 giờ không hoàn.', '1900 6067', true);
insert into operator(id,name,short_name,logo_url,rating,review_count,gallery,boarding_guide,cancel_policy,hotline,is_featured) values
('op-thanhbuoi', 'Thành Bưởi', 'Thành Bưởi', '/images/operators/op-thanhbuoi-logo.png', 4.7, 860,
 '/images/operators/op-thanhbuoi-1.jpg,/images/operators/op-thanhbuoi-2.jpg,/images/operators/op-thanhbuoi-3.jpg',
 'Quét mã QR trong vé điện tử để lên xe.|Hoặc dùng mã đặt vé đổi vé tại quầy.|Liên hệ 1900 6067 nếu có nhu cầu trung chuyển.',
 'Hủy trước 24 giờ hoàn 80%. Từ 12 đến 24 giờ hoàn 50%. Dưới 12 giờ không hoàn.', '1900 6067', false);
insert into operator(id,name,short_name,logo_url,rating,review_count,gallery,boarding_guide,cancel_policy,hotline,is_featured) values
('op-kumho', 'Kumho Samco', 'Kumho', '/images/operators/op-kumho-logo.png', 4.6, 540,
 '/images/operators/op-kumho-1.jpg,/images/operators/op-kumho-2.jpg,/images/operators/op-kumho-3.jpg',
 'Quét mã QR trong vé điện tử để lên xe.|Hoặc dùng mã đặt vé đổi vé tại quầy.|Liên hệ 1900 6067 nếu có nhu cầu trung chuyển.',
 'Hủy trước 24 giờ hoàn 80%. Từ 12 đến 24 giờ hoàn 50%. Dưới 12 giờ không hoàn.', '1900 6067', false);

-- Sample operator reviews.
insert into operator_review(id,operator_id,author_name,rating,review_text,tags,created_at) values
('opr-futa-01','op-futa','Nguyễn Minh Anh',5,'Xe sạch, giường êm, tài xế chạy rất êm.','Xe sạch,Tài xế thân thiện',timestamp '2026-11-20 03:10:00'),
('opr-futa-02','op-futa','Trần Quốc Bảo',5,'Đúng giờ, nhân viên hỗ trợ nhiệt tình.','Đúng giờ,Nhân viên nhiệt tình',timestamp '2026-11-18 08:45:00'),
('opr-futa-03','op-futa','Lê Thu Hà',5,'Có chăn gối, wifi ổn định, rất đáng tiền.','Tiện nghi tốt',timestamp '2026-11-15 14:20:00'),
('opr-futa-04','op-futa','Phạm Đức Long',4,'Xe tốt, chỉ hơi chờ ở bến một chút.','Xe sạch',timestamp '2026-11-12 01:30:00'),
('opr-futa-05','op-futa','Võ Ngọc Mai',5,'Trung chuyển tận nơi, rất tiện.','Trung chuyển tiện lợi',timestamp '2026-11-08 10:05:00'),
('opr-futa-06','op-futa','Đặng Hoàng Nam',5,'Đi lần thứ ba vẫn hài lòng.','Tài xế thân thiện',timestamp '2026-11-02 16:40:00'),
('opr-tb-01','op-thanhbuoi','Hồ Thị Lan',5,'Xe mới, ghế rộng rãi.','Xe sạch',timestamp '2026-11-19 05:15:00'),
('opr-tb-02','op-thanhbuoi','Bùi Văn Khoa',4,'Giá hợp lý, xuất bến đúng giờ.','Đúng giờ',timestamp '2026-11-14 09:00:00'),
('opr-tb-03','op-thanhbuoi','Ngô Thanh Tú',5,'Tài xế lái an toàn, nhẹ nhàng.','Tài xế thân thiện',timestamp '2026-11-06 12:30:00'),
('opr-kh-01','op-kumho','Đỗ Quỳnh Như',5,'Limousine êm, có rèm kéo riêng tư.','Tiện nghi tốt',timestamp '2026-11-17 07:50:00'),
('opr-kh-02','op-kumho','Lý Gia Huy',4,'Nhà vệ sinh trên xe sạch, nước uống đầy đủ.','Xe sạch',timestamp '2026-11-10 22:10:00'),
('opr-kh-03','op-kumho','Mai Thảo Vy',5,'Nhân viên thân thiện, hỗ trợ hành lý.','Nhân viên nhiệt tình',timestamp '2026-11-04 13:25:00');

-- Every route and trip belongs to an operator. Routes default to FUTA; trips are assigned
-- by the application (TripGenerator.operatorFor) so new trips get one too.
alter table route add column operator_id varchar(60) default 'op-futa';
update route set operator_id = 'op-futa' where operator_id is null;
alter table trip add column operator_id varchar(60);
create index ix_trip_operator on trip(operator_id);

-- Amenities: sleeper and limousine bed buses carry all ten, seat buses fewer.
update bus_type set amenities = 'curtain,tv,charger,headphone,wifi,water,blanket,toilet,usb,pillow' where id in ('bt-sleeper-40', 'bt-limousine-34');
update bus_type set amenities = 'curtain,charger,wifi,water,usb' where id = 'bt-seat-45';
update bus_type set amenities = 'curtain,charger,wifi,water,usb,pillow' where id = 'bt-limousine-9';
update bus set amenities = 'curtain,tv,charger,headphone,wifi,water,blanket,toilet,usb,pillow' where bus_type_id in ('bt-sleeper-40', 'bt-limousine-34');
update bus set amenities = 'curtain,charger,wifi,water,usb' where bus_type_id = 'bt-seat-45';
update bus set amenities = 'curtain,charger,wifi,water,usb,pillow' where bus_type_id = 'bt-limousine-9';
