CREATE TABLE demo_fixtures (
  name       VARCHAR(60) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_halls_cinema ON halls(cinema_id);
CREATE INDEX IF NOT EXISTS idx_showtimes_published_start ON showtimes(starts_at) WHERE published;
