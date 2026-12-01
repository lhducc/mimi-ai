-- LUMIO commerce layer: ticket types, vouchers, membership tiers, loyalty points, refunds, notifications.
-- Business-rule structure researched from public cinema-chain pages (see docs/research); all names/values are LUMIO's own.

-- Ticket types (price modifier applied per seat on top of the seat-type price)
CREATE TABLE ticket_types (
  code          VARCHAR(16) PRIMARY KEY,
  name          VARCHAR(60) NOT NULL,
  description   VARCHAR(200),
  discount_pct  INT NOT NULL DEFAULT 0 CHECK (discount_pct BETWEEN 0 AND 90),
  requires_id   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order    INT NOT NULL DEFAULT 0,
  active        BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO ticket_types (code, name, description, discount_pct, requires_id, sort_order) VALUES
 ('ADULT',   'Người lớn',  'Vé tiêu chuẩn', 0, FALSE, 1),
 ('STUDENT', 'HSSV / U22', 'Xuất trình thẻ HSSV hoặc giấy tờ dưới 22 tuổi tại quầy', 20, TRUE, 2),
 ('CHILD',   'Trẻ em',     'Cao dưới 1m3, đi cùng người lớn', 30, TRUE, 3),
 ('SENIOR',  'Người cao tuổi', 'Từ 60 tuổi, xuất trình CCCD', 30, TRUE, 4);

ALTER TABLE booking_seats
  ADD COLUMN ticket_type VARCHAR(16) NOT NULL DEFAULT 'ADULT' REFERENCES ticket_types(code),
  ADD COLUMN base_price INT;
UPDATE booking_seats SET base_price = price WHERE base_price IS NULL;
ALTER TABLE booking_seats ALTER COLUMN base_price SET NOT NULL;

-- Membership tiers: points earned as % of spend; 1 point = 1,000 VND when redeemed.
CREATE TABLE membership_tiers (
  code             VARCHAR(16) PRIMARY KEY,
  name             VARCHAR(40) NOT NULL,
  min_annual_spend BIGINT NOT NULL CHECK (min_annual_spend >= 0),
  ticket_point_pct INT NOT NULL CHECK (ticket_point_pct BETWEEN 0 AND 50),
  fnb_point_pct    INT NOT NULL CHECK (fnb_point_pct BETWEEN 0 AND 50),
  perks            VARCHAR(400),
  rank             INT NOT NULL UNIQUE
);
INSERT INTO membership_tiers VALUES
 ('MEMBER',   'Lumi Member',   0,        5, 3, 'Tích điểm 5% vé, 3% bắp nước. Quà sinh nhật: 1 combo nhỏ.', 1),
 ('SILVER',   'Lumi Silver',   2000000,  5, 3, 'Như Member + 1 vé 2D miễn phí khi lên hạng.', 2),
 ('GOLD',     'Lumi Gold',     4000000,  7, 4, 'Tích điểm 7% vé, 4% bắp nước. Ưu tiên suất chiếu sớm.', 3),
 ('PLATINUM', 'Lumi Platinum', 8000000, 10, 5, 'Tích điểm 10% vé, 5% bắp nước. Phòng chờ riêng tại rạp có hỗ trợ.', 4);

ALTER TABLE users
  ADD COLUMN member_code   VARCHAR(16) UNIQUE,
  ADD COLUMN tier_code     VARCHAR(16) NOT NULL DEFAULT 'MEMBER' REFERENCES membership_tiers(code),
  ADD COLUMN points        INT NOT NULL DEFAULT 0 CHECK (points >= 0),
  ADD COLUMN annual_spend  BIGINT NOT NULL DEFAULT 0 CHECK (annual_spend >= 0),
  ADD COLUMN birthday      DATE;
UPDATE users SET member_code = 'LM' || lpad(id::text, 8, '0') WHERE member_code IS NULL;

CREATE TABLE loyalty_transactions (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id),
  booking_id  BIGINT REFERENCES bookings(id),
  kind        VARCHAR(12) NOT NULL CHECK (kind IN ('EARN','REDEEM','REVERT','ADJUST')),
  points      INT NOT NULL,
  note        VARCHAR(200),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_loyalty_user ON loyalty_transactions(user_id, created_at DESC);
-- one EARN / one REDEEM per booking, so retries can never double-credit
CREATE UNIQUE INDEX uq_loyalty_booking_kind ON loyalty_transactions(booking_id, kind) WHERE booking_id IS NOT NULL AND kind IN ('EARN','REDEEM');

-- Vouchers
CREATE TABLE vouchers (
  id             BIGSERIAL PRIMARY KEY,
  code           VARCHAR(30) NOT NULL UNIQUE,
  title          VARCHAR(120) NOT NULL,
  description    VARCHAR(400),
  kind           VARCHAR(10) NOT NULL CHECK (kind IN ('PERCENT','FIXED')),
  value          INT NOT NULL CHECK (value > 0),
  max_discount   INT CHECK (max_discount IS NULL OR max_discount > 0),
  min_order      INT NOT NULL DEFAULT 0 CHECK (min_order >= 0),
  usage_limit    INT CHECK (usage_limit IS NULL OR usage_limit > 0),
  per_user_limit INT NOT NULL DEFAULT 1 CHECK (per_user_limit > 0),
  used_count     INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  min_tier_rank  INT NOT NULL DEFAULT 1,
  weekday_only   SMALLINT CHECK (weekday_only BETWEEN 1 AND 7),
  movie_id       BIGINT REFERENCES movies(id),
  cinema_id      BIGINT REFERENCES cinemas(id),
  starts_at      TIMESTAMPTZ NOT NULL,
  ends_at        TIMESTAMPTZ NOT NULL,
  public         BOOLEAN NOT NULL DEFAULT TRUE,
  active         BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (ends_at > starts_at),
  CHECK (kind <> 'PERCENT' OR value <= 100),
  CHECK (usage_limit IS NULL OR used_count <= usage_limit)
);

ALTER TABLE bookings
  ADD COLUMN voucher_id      BIGINT REFERENCES vouchers(id),
  ADD COLUMN discount_total  INT NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  ADD COLUMN points_used     INT NOT NULL DEFAULT 0 CHECK (points_used >= 0),
  ADD COLUMN points_earned   INT NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
  ADD COLUMN refunded_at     TIMESTAMPTZ,
  ADD COLUMN refund_amount   INT;
ALTER TABLE bookings DROP CONSTRAINT bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check CHECK (status IN ('PENDING_PAYMENT','CONFIRMED','CANCELLED','EXPIRED','REFUNDED'));

CREATE TABLE voucher_redemptions (
  id          BIGSERIAL PRIMARY KEY,
  voucher_id  BIGINT NOT NULL REFERENCES vouchers(id),
  booking_id  BIGINT NOT NULL UNIQUE REFERENCES bookings(id),
  user_id     BIGINT NOT NULL REFERENCES users(id),
  discount    INT NOT NULL CHECK (discount >= 0),
  status      VARCHAR(10) NOT NULL DEFAULT 'USED' CHECK (status IN ('USED','REVERSED')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_voucher_redemptions_user ON voucher_redemptions(voucher_id, user_id);

ALTER TABLE payments DROP CONSTRAINT payments_outcome_check;
ALTER TABLE payments ADD CONSTRAINT payments_outcome_check CHECK (outcome IN ('SUCCESS','FAILED','CANCELLED','TIMEOUT','REFUND'));

CREATE TABLE notifications (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id),
  title       VARCHAR(120) NOT NULL,
  body        VARCHAR(500),
  link        VARCHAR(200),
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);

-- Movie metadata provenance
ALTER TABLE movies
  ADD COLUMN director     VARCHAR(200),
  ADD COLUMN cast_list    VARCHAR(500),
  ADD COLUMN data_origin  VARCHAR(12) NOT NULL DEFAULT 'SANDBOX' CHECK (data_origin IN ('REFERENCE','SANDBOX')),
  ADD COLUMN source_note  VARCHAR(300),
  ADD COLUMN verified_at  TIMESTAMPTZ;

-- Demo vouchers (sandbox values)
INSERT INTO vouchers (code, title, description, kind, value, max_discount, min_order, usage_limit, per_user_limit, min_tier_rank, weekday_only, starts_at, ends_at) VALUES
 ('LUMIO20',   'Giảm 20% đơn từ 150.000đ', 'Tối đa 50.000đ, mỗi tài khoản 1 lần.', 'PERCENT', 20, 50000, 150000, 1000, 1, 1, NULL, now() - interval '1 day', now() + interval '180 days'),
 ('WEDNESDAY', 'Thứ Tư vui vẻ: giảm 30.000đ', 'Chỉ áp dụng cho suất chiếu thứ Tư.', 'FIXED', 30000, NULL, 0, NULL, 4, 1, 3, now() - interval '1 day', now() + interval '365 days'),
 ('GOLD50K',   'Ưu đãi hạng Gold: giảm 50.000đ', 'Dành cho thành viên Gold trở lên.', 'FIXED', 50000, NULL, 200000, 500, 2, 3, NULL, now() - interval '1 day', now() + interval '180 days'),
 ('EXPIRED10', 'Voucher đã hết hạn', 'Dùng để kiểm thử.', 'PERCENT', 10, NULL, 0, NULL, 1, 1, NULL, now() - interval '30 days', now() - interval '1 day'),
 ('LIMIT1',    'Voucher giới hạn 1 lượt', 'Chỉ 1 lượt dùng trên toàn hệ thống.', 'FIXED', 20000, NULL, 0, 1, 1, 1, NULL, now() - interval '1 day', now() + interval '30 days');
UPDATE vouchers SET public = FALSE WHERE code IN ('EXPIRED10','LIMIT1');

-- Every account gets a membership code at insert time.
CREATE FUNCTION lumio_set_member_code() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.member_code IS NULL THEN NEW.member_code := 'LM' || lpad(NEW.id::text, 8, '0'); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_users_member_code BEFORE INSERT ON users FOR EACH ROW EXECUTE FUNCTION lumio_set_member_code();

-- base_price = seat-type price before ticket-type discount; defaults to price for writers that do not know ticket types.
CREATE FUNCTION lumio_booking_seat_base_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.base_price IS NULL THEN NEW.base_price := NEW.price; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_booking_seats_base_price BEFORE INSERT ON booking_seats FOR EACH ROW EXECUTE FUNCTION lumio_booking_seat_base_price();
