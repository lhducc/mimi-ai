-- Cinema location: ward + verified coordinates. Reuses the existing address/city columns.
-- LUMIO is a fictional sandbox brand: each cinema is placed at a REAL public venue (mall / cultural centre) as a
-- simulated location. Coordinates come from the OpenStreetMap object named in location_source
-- (looked up through the OSM-based Photon geocoder on 2026-11-25). See docs/CINEMA_LOCATION_ADDRESS_SOURCES.md.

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

-- Only rows still carrying the previous placeholder sandbox data are updated (idempotent, admin edits win).
UPDATE cinemas c SET
  address = v.address, city = v.city, ward = v.ward, latitude = v.lat, longitude = v.lng,
  location_verified = TRUE, location_source = v.src, location_updated_at = now(),
  description = v.description
FROM (VALUES
  ('lumio-campus', 'Nhà Văn hóa Sinh viên, 6 Lưu Hữu Phước, Đông Hòa, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'Đông Hòa',
     10.875167, 106.800719, 'OpenStreetMap way/717915808 (Nhà Văn hóa Sinh viên)', 'Vị trí mô phỏng tại Nhà Văn hóa Sinh viên, 3 phòng chiếu.'),
  ('lumio-riverside', 'SC VivoCity, 1058 Nguyễn Văn Linh, Tân Hưng, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'Tân Hưng',
     10.729942, 106.703388, 'OpenStreetMap way/362000989 (SC VivoCity); số nhà theo trang SC VivoCity/Mapletree', 'Vị trí mô phỏng tại TTTM SC VivoCity, 3 phòng chiếu.'),
  ('lumio-quang-trung', 'Emart Gò Vấp, Đường Phan Văn Trị, An Nhơn, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'An Nhơn',
     10.823562, 106.693582, 'OpenStreetMap way/504577451 (Siêu thị Emart Gò Vấp)', 'Vị trí mô phỏng tại Emart Gò Vấp, 4 phòng chiếu.'),
  ('lumio-thu-duc', 'Vincom Plaza Thủ Đức, 216 Võ Văn Ngân, Thủ Đức, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'Thủ Đức',
     10.849866, 106.765177, 'OpenStreetMap way/367930334 (Vincom Plaza Thủ Đức)', 'Vị trí mô phỏng tại Vincom Plaza Thủ Đức, 4 phòng chiếu.'),
  ('lumio-hai-ba-trung', 'Vincom Center Bà Triệu, 191 Bà Triệu, Hai Bà Trưng, Hà Nội', 'Hà Nội', 'Hai Bà Trưng',
     21.011189, 105.849471, 'OpenStreetMap relation/11534793 (Vincom Center Bà Triệu)', 'Vị trí mô phỏng tại Vincom Center Bà Triệu, 4 phòng chiếu.'),
  ('lumio-da-nang', 'Vincom Plaza, 910A Ngô Quyền, An Hải, Đà Nẵng', 'Đà Nẵng', 'An Hải',
     16.071360, 108.230259, 'OpenStreetMap way/693393717 (Vincom Plaza Ngô Quyền)', 'Vị trí mô phỏng tại Vincom Plaza Ngô Quyền, 4 phòng chiếu.'),
  ('lumio-can-tho', 'Vincom Plaza Xuân Khánh, 209 Đường 30 Tháng 4, Ninh Kiều, Cần Thơ', 'Cần Thơ', 'Ninh Kiều',
     10.024474, 105.774745, 'OpenStreetMap way/455051190 (Vincom Plaza Xuân Khánh); số nhà theo nguồn công khai', 'Vị trí mô phỏng tại Vincom Plaza Xuân Khánh, 4 phòng chiếu.'),
  ('lumio-vung-tau', 'Lotte Mart Vũng Tàu, Đường 3 Tháng 2, Tam Thắng, Vũng Tàu', 'Vũng Tàu', 'Tam Thắng',
     10.350373, 107.094003, 'OpenStreetMap way/314386465 (Lotte Mart Vũng Tàu)', 'Vị trí mô phỏng tại Lotte Mart Vũng Tàu. Rạp đang tạm ngưng hoạt động để nâng cấp.')
) AS v(slug, address, city, ward, lat, lng, src, description)
WHERE c.slug = v.slug AND c.latitude IS NULL;

CREATE INDEX IF NOT EXISTS idx_cinemas_active_geo ON cinemas(active) WHERE latitude IS NOT NULL;
