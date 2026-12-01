-- Luu duong di that (OSRM hoac du phong) cua don giao hang de tracking khong phai goi lai OSRM moi lan poll.
ALTER TABLE delivery ADD COLUMN route_json TEXT;
ALTER TABLE delivery ADD COLUMN route_duration_minutes INTEGER;
ALTER TABLE delivery ADD COLUMN route_source VARCHAR(16);
