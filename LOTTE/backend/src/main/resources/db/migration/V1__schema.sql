-- LOTTE Cinema Research Sandbox schema (local simulation only, not affiliated with LOTTE Cinema)

CREATE TABLE users (
  id            BIGSERIAL PRIMARY KEY,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(20),
  role          VARCHAR(16)  NOT NULL CHECK (role IN ('CUSTOMER','STAFF','ADMIN')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE cinemas (
  id          BIGSERIAL PRIMARY KEY,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  name        VARCHAR(120) NOT NULL,
  address     VARCHAR(255) NOT NULL,
  city        VARCHAR(80)  NOT NULL,
  hotline     VARCHAR(30),
  description TEXT,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE halls (
  id         BIGSERIAL PRIMARY KEY,
  cinema_id  BIGINT NOT NULL REFERENCES cinemas(id) ON DELETE CASCADE,
  name       VARCHAR(60) NOT NULL,
  hall_type  VARCHAR(20) NOT NULL DEFAULT '2D' CHECK (hall_type IN ('2D','3D','IMAX','PREMIUM')),
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (cinema_id, name)
);

CREATE TABLE seats (
  id          BIGSERIAL PRIMARY KEY,
  hall_id     BIGINT NOT NULL REFERENCES halls(id) ON DELETE CASCADE,
  row_label   VARCHAR(3) NOT NULL,
  seat_number INT NOT NULL CHECK (seat_number > 0),
  seat_type   VARCHAR(12) NOT NULL CHECK (seat_type IN ('STANDARD','VIP','COUPLE')),
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (hall_id, row_label, seat_number)
);
CREATE INDEX idx_seats_hall ON seats(hall_id);

CREATE TABLE movies (
  id               BIGSERIAL PRIMARY KEY,
  title            VARCHAR(200) NOT NULL,
  original_title   VARCHAR(200),
  synopsis         TEXT,
  duration_minutes INT NOT NULL CHECK (duration_minutes BETWEEN 1 AND 600),
  release_date     DATE,
  age_rating       VARCHAR(6) NOT NULL CHECK (age_rating IN ('P','K','T13','T16','T18')),
  language         VARCHAR(60),
  country          VARCHAR(60),
  genres           VARCHAR(200),
  format           VARCHAR(20) NOT NULL DEFAULT '2D',
  poster_hue       INT NOT NULL DEFAULT 260,
  trailer_url      VARCHAR(400),
  status           VARCHAR(16) NOT NULL CHECK (status IN ('NOW_SHOWING','COMING_SOON','SPECIAL','ARCHIVED')),
  version          BIGINT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_movies_status ON movies(status);

CREATE TABLE showtimes (
  id         BIGSERIAL PRIMARY KEY,
  movie_id   BIGINT NOT NULL REFERENCES movies(id),
  hall_id    BIGINT NOT NULL REFERENCES halls(id),
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  published  BOOLEAN NOT NULL DEFAULT TRUE,
  version    BIGINT NOT NULL DEFAULT 0,
  CHECK (ends_at > starts_at)
);
CREATE INDEX idx_showtimes_hall_time ON showtimes(hall_id, starts_at);
CREATE INDEX idx_showtimes_movie_time ON showtimes(movie_id, starts_at);

CREATE TABLE ticket_prices (
  id          BIGSERIAL PRIMARY KEY,
  showtime_id BIGINT NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
  seat_type   VARCHAR(12) NOT NULL CHECK (seat_type IN ('STANDARD','VIP','COUPLE')),
  price       INT NOT NULL CHECK (price >= 0),
  UNIQUE (showtime_id, seat_type)
);

CREATE TABLE concessions (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  category    VARCHAR(20) NOT NULL CHECK (category IN ('COMBO','POPCORN','DRINK','SNACK')),
  description VARCHAR(255),
  price       INT NOT NULL CHECK (price >= 0),
  available   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE bookings (
  id                BIGSERIAL PRIMARY KEY,
  reference         VARCHAR(12) NOT NULL UNIQUE,
  user_id           BIGINT NOT NULL REFERENCES users(id),
  showtime_id       BIGINT NOT NULL REFERENCES showtimes(id),
  status            VARCHAR(20) NOT NULL CHECK (status IN ('PENDING_PAYMENT','CONFIRMED','CANCELLED','EXPIRED')),
  seats_total       INT NOT NULL DEFAULT 0,
  concessions_total INT NOT NULL DEFAULT 0,
  total             INT NOT NULL DEFAULT 0,
  hold_expires_at   TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at      TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  version           BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_bookings_user ON bookings(user_id, created_at DESC);
CREATE INDEX idx_bookings_pending ON bookings(hold_expires_at) WHERE status = 'PENDING_PAYMENT';

CREATE TABLE booking_seats (
  id          BIGSERIAL PRIMARY KEY,
  booking_id  BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  showtime_id BIGINT NOT NULL REFERENCES showtimes(id),
  seat_id     BIGINT NOT NULL REFERENCES seats(id),
  seat_type   VARCHAR(12) NOT NULL,
  price       INT NOT NULL CHECK (price >= 0),
  active      BOOLEAN NOT NULL DEFAULT TRUE
);
-- THE critical guarantee: at most one live (held or booked) claim per seat per showtime.
CREATE UNIQUE INDEX uq_booking_seats_live ON booking_seats(showtime_id, seat_id) WHERE active;
CREATE INDEX idx_booking_seats_booking ON booking_seats(booking_id);

CREATE TABLE booking_concessions (
  id            BIGSERIAL PRIMARY KEY,
  booking_id    BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  concession_id BIGINT NOT NULL REFERENCES concessions(id),
  quantity      INT NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  unit_price    INT NOT NULL CHECK (unit_price >= 0),
  UNIQUE (booking_id, concession_id)
);

CREATE TABLE payments (
  id              BIGSERIAL PRIMARY KEY,
  booking_id      BIGINT NOT NULL REFERENCES bookings(id),
  idempotency_key VARCHAR(80) NOT NULL UNIQUE,
  outcome         VARCHAR(20) NOT NULL CHECK (outcome IN ('SUCCESS','FAILED','CANCELLED')),
  amount          INT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tickets (
  id              BIGSERIAL PRIMARY KEY,
  booking_id      BIGINT NOT NULL REFERENCES bookings(id),
  booking_seat_id BIGINT NOT NULL UNIQUE REFERENCES booking_seats(id),
  code            VARCHAR(40) NOT NULL UNIQUE,
  status          VARCHAR(12) NOT NULL CHECK (status IN ('VALID','USED','CANCELLED')),
  redeemed_at     TIMESTAMPTZ,
  redeemed_by     BIGINT REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id         BIGSERIAL PRIMARY KEY,
  actor_id   BIGINT REFERENCES users(id),
  action     VARCHAR(60) NOT NULL,
  entity     VARCHAR(40) NOT NULL,
  entity_id  BIGINT,
  details    VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
