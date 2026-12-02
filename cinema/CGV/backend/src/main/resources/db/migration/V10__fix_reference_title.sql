-- Fix title-casing of one reference title (combining marks broke Python str.title() in V9).
UPDATE movies SET title = 'Dune: Hành Tinh Cát – Phần Một (Chiếu Lại)' WHERE data_origin = 'REFERENCE' AND title LIKE 'Dune: H%Một%';
