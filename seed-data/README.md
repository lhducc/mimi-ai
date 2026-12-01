# Seed data 30/11–12/12/2026
Demo databases only: `cgv_demo`, `cinestar_demo`, `lotte_demo`. People, sales, occupancy, seat maps and most prices are SIMULATED; they are not business data of CGV, LOTTE or CINESTAR. Provenance of every movie, cinema, hall and show: `seed_meta.provenance`.

- Run a backend: `.\seed-data\scripts\run-demo.ps1 cgv|cinestar|lotte`
- Seed: `python seed-data/scripts/seed.py --brand cgv --dry-run|--apply` (PGPASSWORD set)
- Verify: `python seed-data/validators/integrity.py`
- Refresh CINESTAR: `python seed-data/collectors/cinestar/collect.py`, then `python seed-data/scripts/refresh.py --dry-run|--apply`
- Accounts: admin@ / staff@ / customer@ `cgv.local`, `cinestar.local`, `lotte.sandbox`, password `Demo@12345`
- Seeder tests: `python seed-data/tests/test_seed.py`
- With a backend off, integrity reports expired holds until its scheduler runs again.
