-- Preserve existing IDs, orders, prices and foreign keys when upgrading a database
-- seeded before the Highlands rebrand. New databases are seeded with hl-* IDs.
UPDATE store SET name = REPLACE(REPLACE(name, 'Bamboo Bean Coffee', 'Highlands Coffee'), 'Bamboo Bean', 'Highlands');
UPDATE product SET name = REPLACE(name, 'Bamboo Bean', 'Highlands'), description = REPLACE(description, 'Bamboo Bean', 'Highlands');
UPDATE category SET name = REPLACE(name, 'Bamboo Bean', 'Highlands'), description = REPLACE(description, 'Bamboo Bean', 'Highlands');
UPDATE promotion SET title = REPLACE(title, 'Bamboo Bean', 'Highlands');
