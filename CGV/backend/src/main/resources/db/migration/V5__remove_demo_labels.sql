-- Remove visible "demo" wording from catalogue and account names.
UPDATE cinemas c SET address = v.address, description = v.description FROM (VALUES
  ('lumio-campus',       'Nhà văn hoá Sinh viên, Phường Đông Hoà, TP. HCM',            'Rạp gần khu đại học, 3 phòng chiếu.'),
  ('lumio-riverside',    '12 Đường Bờ Sông, Quận 7, TP. HCM',                         'Rạp ven sông, 3 phòng chiếu.'),
  ('lumio-quang-trung',  '271 Đường Quang Trung, Quận Gò Vấp, TP. HCM',               'Rạp khu Bắc thành phố, 4 phòng chiếu.'),
  ('lumio-thu-duc',      'Tầng 4, TTTM Vạn Phúc, TP. Thủ Đức, TP. HCM',               'Rạp trong trung tâm thương mại, 4 phòng chiếu.'),
  ('lumio-hai-ba-trung', '135 Phố Huế, Quận Hai Bà Trưng, Hà Nội',                    'Rạp trung tâm Hà Nội, 4 phòng chiếu.'),
  ('lumio-da-nang',      '88 Đường Võ Nguyên Giáp, Quận Sơn Trà, Đà Nẵng',            'Rạp ven biển miền Trung, 4 phòng chiếu.'),
  ('lumio-can-tho',      '12 Đường Hai Bà Trưng, Quận Ninh Kiều, Cần Thơ',            'Rạp gần bến Ninh Kiều, 4 phòng chiếu.')
) AS v(slug, address, description) WHERE c.slug = v.slug;
UPDATE movies SET
  country = CASE WHEN country ILIKE '%demo%' THEN nullif(trim(regexp_replace(country, '\s*\(?demo\)?', '', 'gi')), '') END,
  synopsis = trim(regexp_replace(regexp_replace(synopsis, '\s*\((demo|hư cấu)\)', '', 'gi'), '\s*hư cấu', '', 'gi'))
WHERE country ILIKE '%demo%' OR synopsis ~* '(demo|hư cấu)';
UPDATE movies SET country = 'Quốc tế' WHERE country IS NULL;
UPDATE users SET full_name = trim(regexp_replace(full_name, '\s*\(demo\)', '', 'gi'))
WHERE full_name ILIKE '%(demo)%';
UPDATE users SET full_name = 'Quản trị viên' WHERE full_name = 'Quản trị Demo';
UPDATE users SET full_name = 'Nhân viên soát vé' WHERE full_name = 'Nhân viên Demo';
UPDATE users SET full_name = 'Khách hàng' WHERE full_name = 'Khách hàng Demo';
