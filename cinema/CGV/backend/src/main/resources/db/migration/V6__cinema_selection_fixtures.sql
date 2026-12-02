-- Cinema selection: fixture bookkeeping + an inactive cinema scenario (sandbox data only).

-- Records which version of the deterministic demo schedule has been applied, so DemoSeeder can
-- rebuild FUTURE fixture showtimes once without touching user-created bookings.
CREATE TABLE demo_fixtures (
  name       VARCHAR(60) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Scenario: a cinema that is temporarily closed. It is not listed and cannot be booked.
INSERT INTO cinemas (slug, name, address, city, hotline, description, active) VALUES
 ('lumio-vung-tau', 'LUMIO Vũng Tàu', '5 Đường Thùy Vân, Phường 2, Vũng Tàu', 'Vũng Tàu', '1900 0007',
  'Rạp đang tạm ngưng hoạt động để nâng cấp.', FALSE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO halls (cinema_id, name, hall_type)
SELECT c.id, 'Phòng 1', '2D' FROM cinemas c WHERE c.slug = 'lumio-vung-tau'
ON CONFLICT (cinema_id, name) DO NOTHING;

-- Cinema-scoped showtime lookups (cinema -> halls -> showtimes) stay index-backed.
CREATE INDEX IF NOT EXISTS idx_halls_cinema ON halls(cinema_id);
CREATE INDEX IF NOT EXISTS idx_showtimes_published_start ON showtimes(starts_at) WHERE published;
