-- LOTTE sandbox extensions: data provenance, promotions/vouchers, membership, refund + timeout payments.

-- Provenance of every imported public record (movies, cinemas).
CREATE TABLE data_sources (
  id          BIGSERIAL PRIMARY KEY,
  code        VARCHAR(40)  NOT NULL UNIQUE,
  name        VARCHAR(120) NOT NULL,
  base_url    VARCHAR(255),
  notes       VARCHAR(500)
);

CREATE TABLE import_records (
  id           BIGSERIAL PRIMARY KEY,
  source_id    BIGINT REFERENCES data_sources(id),
  entity       VARCHAR(20) NOT NULL CHECK (entity IN ('MOVIE','CINEMA')),
  entity_key   VARCHAR(120) NOT NULL,
  data_status  VARCHAR(12) NOT NULL CHECK (data_status IN ('VERIFIED','UNVERIFIED','SIMULATED','BLOCKED')),
  checksum     VARCHAR(64) NOT NULL,
  imported_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entity, entity_key)
);

ALTER TABLE movies
  ADD COLUMN slug             VARCHAR(120),
  ADD COLUMN director         VARCHAR(200),
  ADD COLUMN cast_list        VARCHAR(500),
  ADD COLUMN poster_url       VARCHAR(400),
  ADD COLUMN subtitle         VARCHAR(60),
  ADD COLUMN source_url       VARCHAR(400),
  ADD COLUMN source_provider  VARCHAR(120),
  ADD COLUMN last_verified_at TIMESTAMPTZ,
  ADD COLUMN data_status      VARCHAR(12) NOT NULL DEFAULT 'SIMULATED'
      CHECK (data_status IN ('VERIFIED','UNVERIFIED','SIMULATED'));
CREATE UNIQUE INDEX uq_movies_slug ON movies(slug) WHERE slug IS NOT NULL;
ALTER TABLE movies DROP CONSTRAINT IF EXISTS movies_status_check;
ALTER TABLE movies ADD CONSTRAINT movies_status_check CHECK (status IN ('NOW_SHOWING','COMING_SOON','SPECIAL','ARCHIVED','ENDED'));

ALTER TABLE cinemas
  ADD COLUMN province     VARCHAR(80),
  ADD COLUMN district     VARCHAR(80),
  ADD COLUMN facilities   VARCHAR(255),
  ADD COLUMN source_url   VARCHAR(400),
  ADD COLUMN data_status  VARCHAR(12) NOT NULL DEFAULT 'SIMULATED'
      CHECK (data_status IN ('VERIFIED','UNVERIFIED','SIMULATED'));

-- Promotions shown publicly (sandbox copy, not real LOTTE campaigns) and redeemable vouchers.
CREATE TABLE promotions (
  id          BIGSERIAL PRIMARY KEY,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  title       VARCHAR(160) NOT NULL,
  summary     VARCHAR(300) NOT NULL,
  body        TEXT,
  hue         INT NOT NULL DEFAULT 0,
  starts_on   DATE NOT NULL,
  ends_on     DATE NOT NULL,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (ends_on >= starts_on)
);

CREATE TABLE vouchers (
  id              BIGSERIAL PRIMARY KEY,
  code            VARCHAR(30) NOT NULL UNIQUE,
  description     VARCHAR(200) NOT NULL,
  discount_type   VARCHAR(10) NOT NULL CHECK (discount_type IN ('PERCENT','AMOUNT')),
  discount_value  INT NOT NULL CHECK (discount_value > 0),
  min_total       INT NOT NULL DEFAULT 0,
  max_redemptions INT NOT NULL DEFAULT 1000,
  valid_until     DATE NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (discount_type <> 'PERCENT' OR discount_value <= 100)
);

ALTER TABLE bookings
  ADD COLUMN discount     INT NOT NULL DEFAULT 0 CHECK (discount >= 0),
  ADD COLUMN voucher_id   BIGINT REFERENCES vouchers(id),
  ADD COLUMN refunded_at  TIMESTAMPTZ;
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('PENDING_PAYMENT','CONFIRMED','CANCELLED','EXPIRED','REFUNDED'));

CREATE TABLE voucher_redemptions (
  id          BIGSERIAL PRIMARY KEY,
  voucher_id  BIGINT NOT NULL REFERENCES vouchers(id),
  booking_id  BIGINT NOT NULL UNIQUE REFERENCES bookings(id),
  user_id     BIGINT NOT NULL REFERENCES users(id),
  amount      INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_voucher_redemptions_voucher ON voucher_redemptions(voucher_id);

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_outcome_check;
ALTER TABLE payments ADD CONSTRAINT payments_outcome_check CHECK (outcome IN ('SUCCESS','FAILED','TIMEOUT','CANCELLED','REFUNDED'));
CREATE INDEX idx_payments_booking ON payments(booking_id);

-- Membership: points accrue from confirmed sandbox bookings (1 point per 1,000 VND). Tier derived from points.
CREATE TABLE memberships (
  user_id    BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  points     INT NOT NULL DEFAULT 0 CHECK (points >= 0),
  tier       VARCHAR(12) NOT NULL DEFAULT 'MEMBER' CHECK (tier IN ('MEMBER','VIP','VVIP')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO data_sources (code, name, base_url, notes) VALUES
 ('LOTTE_VN_SITE', 'LOTTE Cinema Vietnam public website', 'https://www.lottecinemavn.com/', 'Public pages only, manual/light research'),
 ('OSM_NOMINATIM', 'OpenStreetMap Nominatim', 'https://nominatim.openstreetmap.org/', 'Coordinates, ODbL'),
 ('SANDBOX', 'Sandbox simulation', NULL, 'Generated locally; not real data');

INSERT INTO promotions (slug, title, summary, body, hue, starts_on, ends_on) VALUES
 ('thu-tu-vui-ve', 'Thứ Tư vui vẻ (mô phỏng)', 'Giá vé ưu đãi mỗi thứ Tư trong sandbox.', 'Ưu đãi mô phỏng dùng để kiểm thử luồng voucher. Không phải chương trình thật của LOTTE Cinema.', 0, CURRENT_DATE - 30, CURRENT_DATE + 60),
 ('combo-sinh-vien', 'Combo sinh viên (mô phỏng)', 'Giảm 20% combo khi dùng mã SVSANDBOX.', 'Nhập mã SVSANDBOX ở bước thanh toán demo. Mã chỉ hoạt động trong sandbox.', 330, CURRENT_DATE - 10, CURRENT_DATE + 45),
 ('thanh-vien-moi', 'Chào thành viên mới (mô phỏng)', 'Giảm 30.000đ cho đơn đầu tiên với mã WELCOME30.', 'Dữ liệu mô phỏng để kiểm thử voucher theo số tiền.', 15, CURRENT_DATE - 5, CURRENT_DATE + 90);

INSERT INTO vouchers (code, description, discount_type, discount_value, min_total, max_redemptions, valid_until) VALUES
 ('SVSANDBOX', 'Giảm 20% tổng đơn (sandbox)', 'PERCENT', 20, 100000, 500, CURRENT_DATE + 45),
 ('WELCOME30', 'Giảm 30.000đ (sandbox)', 'AMOUNT', 30000, 80000, 1000, CURRENT_DATE + 90),
 ('EXPIRED10', 'Voucher đã hết hạn (kiểm thử)', 'PERCENT', 10, 0, 100, CURRENT_DATE - 1);
