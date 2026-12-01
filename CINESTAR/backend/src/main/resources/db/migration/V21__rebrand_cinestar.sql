-- Rebrand the remaining NEMA fixture rows to CINESTAR (the code already expects these names).
UPDATE cinemas c SET name = replace(name, 'NEMA', 'CINESTAR'), slug = replace(slug, 'nema-', 'cinestar-')
WHERE slug LIKE 'nema-%' AND NOT EXISTS (SELECT 1 FROM cinemas x WHERE x.slug = replace(c.slug, 'nema-', 'cinestar-'));
UPDATE users u SET email = replace(email, '@nema.local', '@cinestar.local')
WHERE email LIKE '%@nema.local' AND NOT EXISTS (SELECT 1 FROM users x WHERE x.email = replace(u.email, '@nema.local', '@cinestar.local'));
