-- Drop the "(Demo)" suffix from cinema names; the app header keeps the DEMO / SANDBOX badge.
UPDATE cinemas SET name = regexp_replace(name, '\s*\(Demo\)$', '') WHERE name LIKE '% (Demo)';
