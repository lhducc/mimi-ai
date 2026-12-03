"""Tests of the seeder on throw-away databases (tmp_*_demo, dropped at the end). Needs a seeded cinestar_demo and PGPASSWORD.

  python seed-data/tests/test_seed.py
"""
import datetime as dt, io, json, os, pathlib, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = os.path.join(HERE, "..", "scripts"); sys.path.insert(0, SCRIPTS)
import seed as S
G = S.G
BIN = os.path.dirname(S.PSQL)
COPY, EMPTY = "tmp_refresh_demo", "tmp_city_demo"


def run(script, *args, **env):
    r = subprocess.run([sys.executable, os.path.join(SCRIPTS, script), *args], capture_output=True, encoding="utf-8", env={**os.environ, "PYTHONUTF8": "1", **env})
    return r.returncode, r.stdout + r.stderr


def gen(brand, scale="small", city=None):
    with tempfile.TemporaryDirectory() as d:
        ex = dict(max_ids={}, cinemas={}, movies={}, concessions=[(1, 50000, "COMBO"), (2, 30000, "DRINK")], voucher=dict(id=1, value=15000, min=120000, limit=50))
        g = G.Gen(brand, dt.date(2026, 12, 1), dt.date(2026, 12, 2), scale, dt.datetime(2026, 12, 1, 12, 0, tzinfo=G.TZ), ex, city, d); rep = g.run()
        files = {f: pathlib.Path(d, f).read_text("utf-8") for f in sorted(os.listdir(d))}
    return g, rep, files


class Posters(unittest.TestCase):  # pure, no database needed
    def test_banner_shared_by_different_movies_is_dropped(self):
        ms = [dict(title="Mầm nhớ (HANIFF)", poster="https://x/haniff.jpg"), dict(title="Kurak (HANIFF)", poster="https://x/haniff.jpg"),
              dict(title="HEXE LT (P)", poster="https://x/hexed.jpg"), dict(title="HEXE PĐ (P)", poster="https://x/hexed.jpg")]
        G.dedupe_posters(ms)
        self.assertEqual([m["poster"] for m in ms], [None, None, "https://x/hexed.jpg", "https://x/hexed.jpg"])

    def test_no_brand_keeps_a_poster_on_two_different_movies(self):
        for norm in (G.norm_cinestar, G.norm_lotte, G.norm_cgv):
            by = {}
            for m in G.dedupe_posters(norm()[1]):
                if m["poster"] and m["poster"] not in G.JOINT_POSTERS: by.setdefault(m["poster"], set()).add(G.base_title(m["title"]))
            self.assertEqual({u: t for u, t in by.items() if len(t) > 1}, {}, norm.__name__)


class Generator(unittest.TestCase):
    def test_same_seed_same_data(self):
        self.assertEqual(gen("cinestar")[2], gen("cinestar")[2])

    def test_scale_changes_customers(self):
        self.assertEqual([gen("cinestar", s)[1]["users"] for s in ("small", "medium", "large")], [1200, 8000, 12000])

    def test_city_filter(self):
        g, rep, _ = gen("cgv", city="Đà Nẵng")
        self.assertGreater(len(g.cinemas), 0); self.assertEqual({c["city"] for c in g.cinemas}, {"Đà Nẵng"})
        self.assertTrue(all(s["h"]["cinema"]["city"] == "Đà Nẵng" for s in g.shows))

    def test_voucher_limit_and_one_per_customer(self):
        g, _, _ = gen("lotte", "medium"); v = g.rows["voucher_redemptions"]
        self.assertGreater(len(v), 0); self.assertLessEqual(len(v), 50); self.assertEqual(len({x[2] for x in v}), len(v))

    def test_no_overlap_and_no_show_before_release(self):
        for b in G.BRANDS:
            g, _, _ = gen(b, city=None if b == "cinestar" else "Đà Nẵng"); by = {}
            for s in g.shows:
                by.setdefault(s["h"]["id"], []).append(s)
                if s["kind"] != "OFFICIAL": self.assertGreaterEqual(s["t"].date(), s["m"]["release"])
            for l in by.values():
                l.sort(key=lambda s: s["t"])
                for x, y in zip(l, l[1:]): self.assertGreaterEqual(y["t"], x["e"])


class Databases(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tearDownClass()
        S.sql("postgres", f"CREATE DATABASE {COPY} TEMPLATE cinestar_demo"); S.sql("postgres", f"CREATE DATABASE {EMPTY}")
        dump = subprocess.run([os.path.join(BIN, "pg_dump"), "-h", "localhost", "-U", "postgres", "-w", "-s", "-n", "public", "cinestar_demo"], capture_output=True, encoding="utf-8", check=True).stdout
        S.sql(EMPTY, dump.replace("CREATE SCHEMA public;", ""))

    @classmethod
    def tearDownClass(cls):
        for d in (COPY, EMPTY): S.sql("postgres", f"DROP DATABASE IF EXISTS {d}")

    def test_city_and_scale_apply_then_idempotent(self):
        a = ("--brand", "cinestar", "--db", EMPTY, "--city", "Huế", "--scale", "small", "--apply")
        c, out = run("seed.py", *a); self.assertEqual(c, 0, out); self.assertIn("SEEDED", out)
        self.assertEqual(S.sql(EMPTY, "SELECT string_agg(DISTINCT city, ',') FROM cinemas WHERE active"), "Huế")
        self.assertEqual(S.sql(EMPTY, "SELECT count(*) FROM users WHERE email LIKE 'sim.%'"), "1200")
        n = S.sql(EMPTY, "SELECT count(*) FROM bookings"); self.assertGreater(int(n), 0)
        c, out = run("seed.py", *a); self.assertIn("already seeded", out); self.assertEqual(S.sql(EMPTY, "SELECT count(*) FROM bookings"), n)

    def test_refuses_other_databases(self):
        for d in ("cinema", "lumio", "lotte", "postgres"):
            c, out = run("seed.py", "--brand", "cinestar", "--db", d, "--apply"); self.assertNotEqual(c, 0); self.assertIn("REFUSED", out)
            c, out = run("refresh.py", "--db", d, "--apply"); self.assertNotEqual(c, 0); self.assertIn("REFUSED", out)

    def test_refresh_replaces_unbooked_projection_only(self):
        pick = "SELECT json_build_array(s.id, m.source_url, c.name, h.name, to_char(s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh','DD/MM/YYYY'), to_char(s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh','HH24:MI')) FROM showtimes s " \
               "JOIN movies m ON m.id=s.movie_id JOIN halls h ON h.id=s.hall_id JOIN cinemas c ON c.id=h.cinema_id JOIN seed_meta.provenance p ON p.entity='showtime' AND p.entity_id=s.id AND p.source_type='PROJECTED' " \
               "WHERE (s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date='2026-12-11' AND {} EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id=s.id) ORDER BY s.id LIMIT 1"
        free, sold = json.loads(S.sql(COPY, pick.format("NOT"))), json.loads(S.sql(COPY, pick.format("")))
        raw = G.jload("seed-data/raw/cinestar.json"); cin = {c["name_vn"]: c["id"] for c in raw["cinemas"]}
        m = next(x for x in raw["movies"] if x["status"] == "2" and (x["time"] or "").isdigit() and int(x["time"]) <= 110 and f"https://cinestar.com.vn/movie/{x['id']}/" not in (free[1], sold[1]))
        for x in raw["movies"]: x["schedule"] = []
        for s in (free, sold):
            m["schedule"].append(dict(date=s[4], times=[dict(time=s[5], showtime_id="t", theater_id=cin[s[2]], room_name=s[3].replace("Rạp ", ""), room_type_name_vn="Standard")]))
        new = dict(m, id="00000000-0000-0000-0000-000000000000", name_vn="PHIM MỚI KIỂM THỬ", schedule=[]); raw["movies"].append(new)
        with tempfile.TemporaryDirectory() as d:
            f = os.path.join(d, "raw.json")
            with io.open(f, "w", encoding="utf-8") as h: json.dump(raw, h, ensure_ascii=False)
            before = S.sql(COPY, "SELECT (SELECT count(*) FROM bookings)||'/'||(SELECT count(*) FROM tickets)"); shows = S.sql(COPY, "SELECT count(*) FROM showtimes")
            c, out = run("refresh.py", "--db", COPY, "--dry-run", SEED_RAW=f); self.assertEqual(c, 0, out)
            self.assertEqual(S.sql(COPY, "SELECT count(*) FROM showtimes"), shows)
            c, out = run("refresh.py", "--db", COPY, "--apply", SEED_RAW=f); self.assertEqual(c, 0, out); r = json.loads(out.splitlines()[0])
            self.assertEqual((r["add"], r["conflict"], r["new_movie"]), (1, 1, 1), out); self.assertGreaterEqual(r["remove"], 1)
            self.assertEqual(S.sql(COPY, f"SELECT count(*) FROM showtimes WHERE id={free[0]}"), "0")
            self.assertEqual(S.sql(COPY, f"SELECT count(*) FROM showtimes WHERE id={sold[0]}"), "1")
            self.assertEqual(S.sql(COPY, "SELECT (SELECT count(*) FROM bookings)||'/'||(SELECT count(*) FROM tickets)"), before)
            self.assertEqual(S.sql(COPY, "SELECT count(*) FROM ticket_prices t JOIN showtimes s ON s.id=t.showtime_id WHERE s.id>(SELECT max(entity_id) FROM seed_meta.provenance WHERE entity='showtime')-1"), "3")
            self.assertEqual(S.sql(COPY, "SELECT count(*) FROM movies WHERE title='PHIM MỚI KIỂM THỬ'"), "1")
            c, out = run("refresh.py", "--db", COPY, "--apply", SEED_RAW=f); r = json.loads(out.splitlines()[0])
            self.assertEqual((r["add"], r["known"], r["new_movie"]), (0, 1, 0), out)


if __name__ == "__main__":
    unittest.main(verbosity=2)
