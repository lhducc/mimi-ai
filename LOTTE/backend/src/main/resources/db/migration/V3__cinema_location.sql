-- Cinema location: ward + coordinates. Coordinates are only stored when they come from a cited public source.
ALTER TABLE cinemas
  ADD COLUMN ward                VARCHAR(80),
  ADD COLUMN latitude            NUMERIC(9, 6),
  ADD COLUMN longitude           NUMERIC(9, 6),
  ADD COLUMN location_verified   BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN location_source     VARCHAR(255),
  ADD COLUMN location_updated_at TIMESTAMPTZ,
  ADD CONSTRAINT ck_cinemas_lat CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT ck_cinemas_lng CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT ck_cinemas_latlng_pair CHECK ((latitude IS NULL) = (longitude IS NULL)),
  ADD CONSTRAINT ck_cinemas_verified_has_coords CHECK (NOT location_verified OR latitude IS NOT NULL);
CREATE INDEX IF NOT EXISTS idx_cinemas_active_geo ON cinemas(active) WHERE latitude IS NOT NULL;
