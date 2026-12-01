-- Link to a public poster file and the public page a catalogue row was read from (filled by db/public/R__public_catalog.sql).
ALTER TABLE movies ADD COLUMN IF NOT EXISTS poster_url VARCHAR(500), ADD COLUMN IF NOT EXISTS source_url VARCHAR(500);
CREATE UNIQUE INDEX IF NOT EXISTS uq_movies_source_url ON movies(source_url);
-- Some public titles are not rated yet.
ALTER TABLE movies DROP CONSTRAINT movies_age_rating_check;
ALTER TABLE movies ADD CONSTRAINT movies_age_rating_check CHECK (age_rating IN ('P','K','T13','T16','T18','NA'));
