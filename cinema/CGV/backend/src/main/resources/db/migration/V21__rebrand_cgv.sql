-- Rebrand existing LUMIO demo rows to CGV without altering earlier migration checksums.
UPDATE cinemas
SET name = REPLACE(name, 'LUMIO', 'CGV'),
    slug = REPLACE(slug, 'lumio-', 'cgv-')
WHERE name LIKE '%LUMIO%' OR slug LIKE 'lumio-%';

UPDATE users
SET email = REPLACE(email, '@lumio.local', '@cgv.local')
WHERE email LIKE '%@lumio.local'
  AND NOT EXISTS (
    SELECT 1 FROM users u2 WHERE u2.email = REPLACE(users.email, '@lumio.local', '@cgv.local')
  );

UPDATE vouchers
SET code = 'CGV20'
WHERE code = 'LUMIO20'
  AND NOT EXISTS (SELECT 1 FROM vouchers v2 WHERE v2.code = 'CGV20');

UPDATE vouchers
SET title = REPLACE(title, 'LUMIO', 'CGV'),
    description = REPLACE(description, 'LUMIO', 'CGV')
WHERE title LIKE '%LUMIO%' OR description LIKE '%LUMIO%';

UPDATE bookings
SET reference = REPLACE(reference, 'LUMIO-', 'CGV-')
WHERE reference LIKE 'LUMIO-%';

UPDATE notifications
SET title = REPLACE(title, 'LUMIO', 'CGV'),
    body = REPLACE(body, 'LUMIO', 'CGV')
WHERE title LIKE '%LUMIO%' OR body LIKE '%LUMIO%';

CREATE OR REPLACE FUNCTION lumio_set_member_code() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.member_code IS NULL THEN NEW.member_code := 'CGV' || lpad(NEW.id::text, 8, '0'); END IF;
  RETURN NEW;
END $$;
