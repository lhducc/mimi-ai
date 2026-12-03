"""Deterministic data generator: normalized facts -> CSV files + load.sql for one brand.

Everything about people, sales, seats sold, prices without a source and unpublished schedules is SIMULATED / PROJECTED.
Nothing here is real business data of CGV, LOTTE Cinema or CINESTAR.
"""
import bisect, csv, datetime as dt, io, json, math, os, random, re, unicodedata
from collections import defaultdict

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REPO = os.path.dirname(ROOT)
TZ = dt.timezone(dt.timedelta(hours=7))
TURN = 15  # minutes, ShowtimeService.TURNAROUND
BRANDS = {
    "cgv": dict(db="cgv_demo", domain="cgv.local", ref="C", code="CGV-", customers=15000, bookings_per_customer=8),
    "lotte": dict(db="lotte_demo", domain="lotte.sandbox", ref="L", code="LTS-DEMO-", customers=12000, bookings_per_customer=8),
    "cinestar": dict(db="cinestar_demo", domain="cinestar.local", ref="S", code="CINESTAR-", customers=8000, bookings_per_customer=8),
}
SCALE = {"small": 0.15, "medium": 1.0, "large": 1.5}
B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def slugify(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in s if unicodedata.category(c) != "Mn").lower()).strip("-")[:100]


def jload(p):
    with io.open(os.path.join(REPO, p), encoding="utf-8-sig") as f:
        return json.load(f)


# ------------------------------------------------------------------ normalize

def norm_cinestar():
    d = jload(os.environ.get("SEED_RAW", "seed-data/raw/cinestar.json")); at = d["collectedAt"]
    day = lambda s: dt.datetime.strptime(s.split(" ")[0], "%m/%d/%Y").date() if s else None
    cinemas, movies = [], []
    for c in d["cinemas"]:
        n = re.search(r"(\d+)\s*phòng.*?(\d+)\s*ghế", c["infor_cinema"] or "")
        lat, lng = (float(x) for x in c["maps"].split(","))
        cinemas.append(dict(key=c["id"], name=c["name_vn"], slug="cinestar-" + slugify(re.sub(r"\(.*?\)|^Cinestar", "", c["name_vn"])), address=c["address"].strip(), city=c["area_name_vn"],
                            hotline=c["telephone"], lat=lat, lng=lng, halls=int(n[1]), seats=int(n[2]), url=f"https://cinestar.com.vn/book-tickets/{c['id']}/"))
    for m in d["movies"]:
        t = m["time"] or m.get("time_m") or ""
        rating = m["limitage_vn"] if m["limitage_vn"] in ("P", "K", "T13", "T16", "T18") else "NA"
        show = [(x["date"], s) for x in m["schedule"] for s in x["times"]]
        movies.append(dict(title=m["name_vn"].strip(), director=(m["director"] or "")[:200] or None, cast=(m["actor"] or "")[:500] or None, country=m["country_name_vn"],
                           genres=(m["type_name_vn"] or "")[:200], dur=int(t) if t.isdigit() and 1 <= int(t) <= 600 else None, rating=rating, lang=m["language_vn"],
                           release=day(m["release_date"]), end=day(m["end_date"]), poster=m["image"] or None, trailer="https://www.youtube.com/watch?v=" + m["trailer"] if re.fullmatch(r"[\w-]{11}", m["trailer"] or "") else None,
                           status="NOW_SHOWING" if m["status"] == "2" else "COMING_SOON", url=f"https://cinestar.com.vn/movie/{m['id']}/", weight=0.05 + len(show), official=show,
                           projectable=m["status"] == "2" and "HANIFF" not in m["name_vn"]))
    return cinemas, movies, at


def norm_lotte():
    at = "2026-11-25T00:00:00+07:00"
    cinemas = [dict(key=c["slug"], name=c["name"], slug=c["slug"], address=c["address"], city=c["province"], hotline=None, lat=c["lat"], lng=c["lng"], halls=None, seats=None,
                    url=c["addressSource"].split(" ")[0], ward=c.get("ward"), district=c.get("district")) for c in jload("LOTTE/backend/src/main/resources/seed/cinemas.json")]
    api = jload("LOTTE/docs/research-raw/lotte-movies-api-2026-11-25.json"); movies = []
    for st in ("showing", "upcoming"):
        for m in api[st]:
            g = m["ViewGradeCode"]; r = m["ReleaseDate"]; rel = dt.date(int(r[:4]), int(r[4:6]), int(r[6:8])); dur = int(m["PlayTime"] or 0) or None
            movies.append(dict(title=m["MovieName"].strip(), director=m["DirectorName"], cast=m["ActorName"], country=None, genres=m["MovieGenreName"], dur=dur,
                               rating={0: "P", 12: "K", 13: "T13", 16: "T16", 18: "T18"}.get(g), lang=None, release=rel, end=None, poster=m["PosterURL"], trailer=None, status=None,
                               url=f"https://www.lottecinemavn.com/LCHS/Contents/Movie/Movie-Detail-View.aspx?movie={m['RepresentationMovieCode']}",
                               weight=0.6 + math.sqrt(m["BookingRate"]), official=[], projectable=True))
    return cinemas, movies, at


def norm_cgv():
    at = "2026-11-25T21:30:00+07:00"; cinemas, movies = [], []
    for c in jload("CGV/docs/research/raw/cgv-cinemas-2026-11-25.json"):
        ll = c.get("ll") or [None, None]
        cinemas.append(dict(key=c["url"], name=c["name"], slug="cgv-" + slugify(re.sub("^CGV ", "", c["name"])), address=c["addr"], city=c["city"], hotline="1900 6017",
                            lat=float(ll[1]) if ll[1] else None, lng=float(ll[0]) if ll[0] else None, halls=None, seats=None, url=c["url"]))
    raw = jload("CGV/docs/research/raw/cgv-movies-2026-11-25.json"); i = 0
    for st in ("showing", "upcoming"):
        for m in raw[st]:
            f = lambda k: (re.search(k + r":\s*(.+)", m["info"]) or [None, None])[1]
            d = re.search(r"(\d+)", f("Thời lượng") or ""); r = re.search(r"(\d\d)-(\d\d)-(\d{4})", f("Khởi chiếu") or "")
            g = re.search(r"rating-(p|k|t13|t16|t18)\b", m["rating"] or ""); i += 1
            movies.append(dict(title=m["title"].strip(), director=None, cast=None, country=None, genres=(f("Thể loại") or "")[:200], dur=int(d[1]) if d else None,
                               rating=g[1].upper() if g else "NA", lang=None, release=dt.date(int(r[3]), int(r[2]), int(r[1])) if r else None, end=None, poster=m["poster"], trailer=None,
                               status=None, url=m["url"], weight=8.0 / (1 + i * 0.5) if st == "showing" else 1.2, official=[], projectable=True))
    return cinemas, movies, at


# ------------------------------------------------------------------ posters

# One poster URL legitimately covers several *movies* only when they are the same film in another
# version (LT / PĐ / SUB / Rerun / age suffix) or when the studio published one joint key art for them.
# Anything else (e.g. CINESTAR's HANIFF festival banner on 29 different films) is not a movie poster:
# it is dropped so the UI shows that movie's own title card instead of someone else's artwork.
JOINT_POSTERS = {
    # Official "Dune: Phần Một & Phần Hai" re-release key art; every chain uses it for both parts.
    "https://api-website.cinestar.com.vn/media/wysiwyg/Posters/11-2026/dune.png",
}
VERSION_TAG = re.compile(r"\((?:P|K|T13|T16|T18|HANIFF|Rerun|Chiếu Lại)\)|\b(?:LT|PĐ|SUB|2D|3D|IMAX)\b", re.I)


def base_title(t):
    return re.sub(r"[^a-z0-9]+", " ", slugify(VERSION_TAG.sub(" ", t))).strip()


DROPPED_POSTERS = set()  # URLs found on different movies; seed/refresh also clear them from existing rows


def dedupe_posters(movies, issues=None):
    by = defaultdict(list)
    for m in movies:
        if m.get("poster"): by[m["poster"]].append(m)
    for url, ms in by.items():
        if url in JOINT_POSTERS or len({base_title(m["title"]) for m in ms}) <= 1: continue
        for m in ms: m["poster"] = None
        DROPPED_POSTERS.add(url)
        if issues is not None: issues["poster_shared_by_different_movies_dropped"] += len(ms)
    return movies


# ------------------------------------------------------------------ simulation

class Gen:
    def __init__(self, brand, start, end, scale, now, existing, city=None, out=None):
        self.b, self.cfg, self.start, self.end, self.now, self.ex = brand, BRANDS[brand], start, end, now, existing
        self.scale = SCALE[scale]; self.rnd = random.Random(f"{brand}-20261130"); self.out = out; os.makedirs(out, exist_ok=True)
        self.cinemas, self.movies, self.at = dict(cgv=norm_cgv, lotte=norm_lotte, cinestar=norm_cinestar)[brand]()
        self.issues = defaultdict(int); dedupe_posters(self.movies, self.issues)
        if city: self.cinemas = [c for c in self.cinemas if c["city"] == city]
        self.next = dict(existing["max_ids"]); self.rows = defaultdict(list); self.prov = []

    def id(self, t):
        self.next[t] = self.next.get(t, 0) + 1; return self.next[t]

    def tag(self, entity, eid, kind, url, at=None, ok=True):
        self.prov.append((entity, eid, kind, url or "", at or self.at, "VERIFIED" if kind == "OFFICIAL" and ok else "UNVERIFIED"))

    # -- catalogue
    def catalogue(self):
        for c in self.cinemas:
            c["id"] = self.ex["cinemas"].get(c["slug"]) or self.id("cinemas"); c["new"] = c["slug"] not in self.ex["cinemas"]
            self.tag("cinema", c["id"], "OFFICIAL", c["url"])
        kept = []
        for m in self.movies:
            if not m["release"] or (self.b == "lotte" and not m["dur"]): self.issues["movies_without_release_or_runtime_skipped"] += 1; continue
            if self.b == "lotte" and not m["rating"]:
                self.issues["movies_unrated_skipped(schema requires a rating)"] += 1; continue
            if not m["dur"] and self.b == "cinestar": self.issues["movies_without_runtime_skipped"] += 1; continue
            if not m["status"]: m["status"] = "NOW_SHOWING" if m["release"] <= self.now.date() else "COMING_SOON"
            m["id"] = self.ex["movies"].get(m["url"]) or self.id("movies"); m["new"] = m["url"] not in self.ex["movies"]
            self.tag("movie", m["id"], "OFFICIAL", m["url"], ok=not (self.b == "cinestar" and m["dur"] == 99 and not m["official"]))  # 99 min is the site's placeholder runtime
            kept.append(m)
        self.movies = kept
        top = max((m["weight"] for m in kept), default=1)
        for m in kept: m["pop"] = min(1.0, (m["weight"] / top) ** 0.45)

    # -- halls / seats
    def halls(self):
        big = {"Hồ Chí Minh": 1.0, "Hà Nội": 0.95, "Đà Nẵng": 0.8, "Cần Thơ": 0.75}
        for c in self.cinemas:
            c["tier"] = big.get(c["city"], 0.6)
            names, types = [], {}
            for m in self.movies:
                for _, s in m["official"]:
                    if s["theater_id"] == c["key"]:
                        if s["room_name"] not in names: names.append(s["room_name"])
                        if s["room_type_name_vn"] != "Standard": types[s["room_name"]] = "PREMIUM"
            n = max(c["halls"] or 0, len(names)) if c["halls"] else self.rnd.choices([3, 4, 5, 6, 7], [2, 4, 4, 2, 1] if c["tier"] < .8 else [0, 2, 4, 4, 3])[0]
            k = 1
            while len(names) < n:
                s = f"{k:02d}"; k += 1
                if s not in names: names.append(s)
            names.sort(); c["hall_list"] = []
            if c["seats"]:
                w = [0.6 if types.get(x) else self.rnd.uniform(.7, 1.4) for x in names]; caps = [max(40, round(c["seats"] * x / sum(w))) for x in w]
            else:
                caps = [self.rnd.choice([64, 80, 96, 112, 128, 140, 168, 200]) for _ in names]
                if self.b != "cinestar" and c["tier"] >= .95 and len(names) >= 5: types[names[-1]] = "PREMIUM"; caps[-1] = 48
            for nm, cap in zip(names, caps):
                h = dict(id=self.id("halls"), cinema=c, name="Rạp " + nm, room=nm, type=types.get(nm, "2D"), rows=[]); c["hall_list"].append(h)
                self.rows["halls"].append((h["id"], c["id"], h["name"], h["type"], "t"))
                self.tag("hall", h["id"], "OFFICIAL" if any(True for m in self.movies for _, s in m["official"] if s["theater_id"] == c["key"] and s["room_name"] == nm) else "SIMULATED", c["url"])
                self.tag("seat_map", h["id"], "SIMULATED", "")
                width = max(6, min(22, round(math.sqrt(cap * self.rnd.uniform(1.3, 2.0))))); couple = 0 if h["type"] == "PREMIUM" else self.rnd.choice([0, 4, 5, 6, 8])
                left, r, nr = cap - couple, 0, max(1, math.ceil((cap - couple) / width))
                while left > 0:
                    w_ = min(width - (2 if r == 0 and width > 10 else 0), left); lab = chr(65 + r); row = []
                    for s in range(1, w_ + 1):
                        vip = h["type"] == "PREMIUM" or (nr >= 5 and r >= nr * .45 and r < nr * .9 and abs(s - (w_ + 1) / 2) <= w_ * .36)
                        act = self.rnd.random() > .004; sid = self.id("seats")
                        self.rows["seats"].append((sid, h["id"], lab, s, "VIP" if vip else "STANDARD", "t" if act else "f"))
                        if act:
                            q = 1.6 - abs(r / max(1, nr - 1) - .66) * 1.5 - abs(s - (w_ + 1) / 2) / w_ * 1.3; row.append((sid, "VIP" if vip else "STANDARD", s, q))
                    h["rows"].append(row); left -= w_; r += 1
                if couple:
                    row = []
                    for s in range(1, couple + 1):
                        sid = self.id("seats"); self.rows["seats"].append((sid, h["id"], chr(65 + r), s, "COUPLE", "t")); row.append((sid, "COUPLE", s * 2, .8))
                    h["rows"].append(row)
                h["cap"] = sum(len(x) for x in h["rows"])

    # -- prices
    def price(self, h, t):
        wk = t.weekday() >= 4; b = self.b; c = h["cinema"]
        if b == "cinestar":  # published: Monday 45k, before 10:00 45k, after 22:00 49k (2D); other prices are simulated
            if h["type"] == "PREMIUM": s = 95000 if t.weekday() == 0 else 99000 if wk is False else 119000
            elif t.weekday() == 0 or t.hour < 10: s = 45000
            elif t.hour >= 22: s = 49000
            else: s = round((65000 + 20000 * c["tier"] + (10000 if wk else 0)) / 5000) * 5000
            return dict(STANDARD=s, VIP=s + (0 if s <= 49000 else 5000), COUPLE=s * 2 + 10000)
        if b == "lotte": s = 105000 if wk and c["tier"] >= .75 else round((55000 + 35000 * c["tier"] + (15000 if wk else 0)) / 5000) * 5000
        else: s = round((55000 + 40000 * c["tier"] + (20000 if wk else 0)) / 5000) * 5000
        if t.hour < 11: s -= 15000
        elif t.hour >= 22: s -= 5000
        if h["type"] == "PREMIUM": s += 60000
        return dict(STANDARD=s, VIP=s + 5000 if b == "cgv" else s + 10000, COUPLE=s * 2 + 20000)

    def add_show(self, m, h, t, kind, url):
        e = t + dt.timedelta(minutes=m["dur"]); sid = self.id("showtimes"); p = self.price(h, t)
        self.rows["showtimes"].append((sid, m["id"], h["id"], t.isoformat(), e.isoformat(), "t"))
        for k, v in p.items(): self.rows["ticket_prices"].append((sid, k, v))
        self.tag("showtime", sid, kind, url)
        self.shows.append(dict(id=sid, m=m, h=h, t=t, e=e, p=p, kind=kind))

    def schedule(self):
        self.shows = []; booked = defaultdict(list); per = defaultdict(int); hall = {(c["key"], h["room"]): h for c in self.cinemas for h in c["hall_list"]}
        off = []
        for m in self.movies:
            for d, s in m["official"]:
                h = hall.get((s["theater_id"], s["room_name"]))
                if not h: continue
                hh, mm = map(int, s["time"].split(":")); t = dt.datetime.combine(dt.datetime.strptime(d, "%d/%m/%Y").date(), dt.time(hh, mm), TZ)
                if self.start <= t.date() <= self.end: off.append((t, m, h))
        for t, m, h in sorted(off, key=lambda x: (x[0], x[1]["id"])):
            e = t + dt.timedelta(minutes=m["dur"])
            if any(t < e2 and e > t2 for t2, e2 in booked[h["id"]]): self.issues["official_showtimes_overlapping_skipped"] += 1; continue
            if any(t < e2 + dt.timedelta(minutes=TURN) and e + dt.timedelta(minutes=TURN) > t2 for t2, e2 in booked[h["id"]]): self.issues["official_showtimes_with_under_15min_turnaround_kept"] += 1
            if m["release"] > t.date(): self.issues["official_early_screenings"] += 1
            booked[h["id"]].append((t, e)); per[(h["cinema"]["id"], t.date())] += 1; self.add_show(m, h, t, "OFFICIAL", m["url"])
        d = self.start
        while d <= self.end:
            for c in self.cinemas:
                n_off = per[(c["id"], d)]
                if n_off >= 2 * len(c["hall_list"]) and d != self.now.date(): continue  # published day: do not invent shows
                pool = [m for m in self.movies if m["projectable"] and m["dur"] and m["rating"] != "NA" and m["release"] <= d and (not m["end"] or d <= m["end"])]
                if not pool: continue
                for i, h in enumerate(c["hall_list"]):
                    cur = dt.datetime.combine(d, dt.time(8, 30), TZ) + dt.timedelta(minutes=5 * self.rnd.randrange(0, 12) + 10 * (i % 4))
                    last = dt.datetime.combine(d, dt.time(23, 0), TZ); seen = defaultdict(int)
                    while cur <= last:
                        w = [m["weight"] ** .6 / (1 + seen[m["id"]]) * (.25 if m["rating"] in ("T18", "T16") and cur.hour < 10 else 1) * (.3 if m["rating"] == "P" and cur.hour >= 21 else 1) for m in pool]
                        m = self.rnd.choices(pool, w)[0]; e = cur + dt.timedelta(minutes=m["dur"]); g = dt.timedelta(minutes=TURN)
                        hit = [x for x in booked[h["id"]] if cur < x[1] + g and e + g > x[0]]
                        if hit: cur = max(x[1] for x in hit) + g
                        else:
                            booked[h["id"]].append((cur, e)); seen[m["id"]] += 1
                            self.add_show(m, h, cur, "SIMULATED" if cur <= self.now else "PROJECTED", ""); cur = e + dt.timedelta(minutes=TURN + 5 * self.rnd.randrange(0, 3))
                        k = (5 - cur.minute % 5) % 5; cur += dt.timedelta(minutes=k)
            d += dt.timedelta(days=1)

    # -- customers
    def customers(self):
        n = int(self.cfg["customers"] * self.scale)
        L = "Nguyễn Trần Lê Phạm Hoàng Huỳnh Phan Vũ Võ Đặng Bùi Đỗ Hồ Ngô Dương Lý".split(); M = "Văn Thị Minh Ngọc Thanh Quốc Gia Hoài Bảo Kim".split()
        F = "An Bình Chi Dũng Giang Hà Khoa Linh Minh Ngọc Phúc Quân Trang Vy Sơn Thảo Tú Uyên Long Nhi".split()
        self.users = []
        for i in range(1, n + 1):
            u = self.id("users"); age = 700 * self.rnd.random() ** 1.5 + 3; c = self.now - dt.timedelta(days=age)
            self.rows["users"].append((u, f"sim.{self.b}.{i:05d}@example.invalid", "!", f"{self.rnd.choice(L)} {self.rnd.choice(M)} {self.rnd.choice(F)}", f"0000{i:06d}", "CUSTOMER", c.isoformat()))
            self.users.append((u, c))
        w = [self.rnd.paretovariate(1.6) for _ in self.users]; s = 0; self.cum = []
        for x in w: s += min(x, 12); self.cum.append(s)

    def pick_user(self, before):
        for _ in range(20):
            u, c = self.users[min(len(self.users) - 1, bisect.bisect(self.cum, self.rnd.random() * self.cum[-1]))]
            if c < before: return u
        return self.users[min(range(len(self.users)), key=lambda i: self.users[i][1])][0]

    # -- occupancy
    def target(self, s):
        t, p = s["t"], s["m"]["pop"]; wk = t.weekday() >= 4; h = t.hour
        slot = .45 if h < 11 else .6 if h < 14 else .8 if h < 17 else 1.0 if h < 18 else 1.25 if h < 22 else .7
        base = (.05 + .62 * p) * slot * (1.3 if wk else .85) * (.75 + .3 * s["h"]["cinema"]["tier"])
        base *= max(.55, 1.15 - .015 * max(0, (t.date() - s["m"]["release"]).days))
        f = min(1.0, base * self.rnd.lognormvariate(0, .38))
        lead = (t - self.now).total_seconds() / 3600
        if lead > 0:
            sold = .75 if lead < 3 else .5 if lead < 12 else .34 if lead < 24 else .2 if lead < 48 else .1 if lead < 96 else .045
            if p > .7 and 17 <= h < 22 and self.rnd.random() < .035: return min(1.0, self.rnd.uniform(.86, 1.08))  # pre-booked event screening
            f *= sold * self.rnd.uniform(.6, 1.4)
        return min(1.0, f)

    def bookings(self):
        r = self.rnd; self.stat = defaultdict(int); seq = 0; spent = defaultdict(int); pts = defaultdict(int); led = []
        conc = self.ex["concessions"]; used_v = set(); vcount = 0; V = self.ex.get("voucher"); all_b = []
        for s in self.shows:
            f = self.target(s); cap = s["h"]["cap"]; want = round(cap * f); rows = [[x for x in row] for row in s["h"]["rows"]]
            last = min(self.now - dt.timedelta(seconds=90), s["t"] - dt.timedelta(minutes=4)); got = 0; guard = 0
            while got < want and guard < 1200:
                guard += 1
                g = min(want - got, r.choices([1, 2, 3, 4, 5, 6], [18, 46, 14, 13, 5, 4])[0])
                best = None
                for ri in r.sample(range(len(rows)), min(len(rows), 4)):
                    row = rows[ri]
                    if len(row) < g: continue
                    for k in r.sample(range(len(row) - g + 1), min(6, len(row) - g + 1)):
                        seg = row[k:k + g]
                        if seg[0][1] != seg[-1][1] and seg[0][1] == "COUPLE": continue
                        step = 2 if seg[0][1] == "COUPLE" else 1
                        if seg[-1][2] - seg[0][2] != (g - 1) * step or (step == 2 and g > 2): continue
                        sc = sum(x[3] for x in seg) / g + r.uniform(0, .25)
                        if best is None or sc > best[0]: best = (sc, ri, k)
                if best is None:
                    if guard > 60:
                        flat = [(ri, k) for ri, row in enumerate(rows) for k in range(len(row))]
                        if not flat: break
                        ri, k = r.choice(flat); g = 1; best = (0, ri, k)
                    else: continue
                _, ri, k = best; seg = rows[ri][k:k + g]; x = r.random()
                if x >= .078: del rows[ri][k:k + g]; got += g  # failed / refunded orders give their seats back
                lead_min = r.expovariate(1 / (2600 if s["t"] > self.now else 1100)); at = last - dt.timedelta(minutes=min(lead_min, 60 * 24 * 12))
                all_b.append((at, s, seg, x))
        all_b.sort(key=lambda x: (x[0], x[1]["id"]))
        for at, s, seg, x in all_b:
            seq += 1; bid = self.id("bookings"); u = self.pick_user(at); n = seq + self.ex["max_ids"].get("bookings", 0); ref = ""
            for _ in range(7): ref = B32[n % 32] + ref; n //= 32
            ref = self.cfg["ref"] + ref; early = s["t"] - at > dt.timedelta(hours=5); conf = at + dt.timedelta(seconds=r.randint(20, 85))
            st = "CONFIRMED"
            if x < .045: st = "EXPIRED"
            elif x < .065: st = "CANCELLED"
            elif x < .078 and early and at + dt.timedelta(hours=1) < self.now and self.b != "cinestar": st = "REFUNDED"
            elif x < .071 and early and at + dt.timedelta(hours=1) < self.now and self.b == "cinestar": st = "REFUNDED"
            if st == "CONFIRMED" and x < .078: st = "EXPIRED"  # its seats were already offered to others
            lines, stotal = [], 0
            for sid, typ, _, _ in seg:
                base = s["p"][typ]; tt = "ADULT"; pr = base
                if self.b == "cgv":
                    tt = r.choices(["ADULT", "STUDENT", "SENIOR"], [74, 24, 2])[0]; pc = {"ADULT": 0, "STUDENT": 20, "SENIOR": 30}[tt]
                    pr = int(math.floor(base * (100 - pc) / 100000 + .5)) * 1000
                lines.append((sid, typ, tt, base, pr)); stotal += pr
            food, ctotal = [], 0
            if r.random() < .42:
                for cid, price, cat in r.sample(conc, r.choice([1, 1, 2])):
                    q = r.choice([1, 1, 1, 2]) if len(seg) > 1 else 1; food.append((cid, q, price)); ctotal += q * price
            disc = 0; vid = None
            if V and st in ("CONFIRMED", "REFUNDED") and u not in used_v and stotal + ctotal >= V["min"] and r.random() < .12 and vcount < V["limit"]:
                disc = min(V["value"], stotal + ctotal); vid = V["id"]; used_v.add(u)
                if st == "CONFIRMED" or self.b == "lotte": vcount += 1
            total = stotal + ctotal - disc; done = st in ("CONFIRMED", "REFUNDED"); earned = 0
            if self.b == "cgv" and done:
                tier = [(8000000, 10, 5), (4000000, 7, 4), (0, 5, 3)]; _, a, c_ = next(t for t in tier if spent[u] >= t[0]); gross = max(1, stotal + ctotal)
                earned = int((total * stotal / gross * a + total * ctotal / gross * c_) / 100 / 1000 + 1e-9)
            elif self.b == "lotte" and done: earned = total // 1000
            rf = at + dt.timedelta(minutes=r.randint(10, 50)) if st == "REFUNDED" else None
            canc = conf if st == "CANCELLED" else rf
            self.rows["bookings"].append((bid, ref, u, s["id"], st, stotal, ctotal, total, (at + dt.timedelta(minutes=5)).isoformat(), at.isoformat(), conf.isoformat() if done else "", canc.isoformat() if canc else "",
                                          rf.isoformat() if rf else "", total if rf else "", vid or "", disc, earned if self.b == "cgv" else ""))
            for sid, typ, tt, base, pr in lines:
                bs = self.id("booking_seats"); self.rows["booking_seats"].append((bs, bid, s["id"], sid, typ, pr, "t" if st == "CONFIRMED" else "f", tt, base))
                if done:
                    ts, red = ("CANCELLED" if rf else "VALID"), ""
                    if st == "CONFIRMED" and s["t"] <= self.now and r.random() < .94:
                        ra = s["t"] + dt.timedelta(minutes=r.randint(-18, 6))
                        if ra < self.now and ra > conf: ts, red = "USED", ra.isoformat()
                    tid = self.id("tickets"); code = self.cfg["code"] + "".join(r.choice(B32) for _ in range(20))
                    self.rows["tickets"].append((tid, bid, bs, code, ts, red, conf.isoformat()))
                    self.stat["tickets_" + ts] += 1
            for cid, q, price in food: self.rows["booking_concessions"].append((bid, cid, q, price))
            pay = lambda out, amt, when: self.rows["payments"].append((bid, f"sim-{self.b}-{bid}-{out}", out, amt, when.isoformat()))
            if done: pay("SUCCESS", total, conf)
            if st == "EXPIRED" and r.random() < .6: pay("FAILED", total, conf)
            if st == "CANCELLED": pay("CANCELLED", total, conf)
            if rf: pay({"cgv": "REFUND", "lotte": "REFUNDED", "cinestar": "REFUND"}[self.b], -total if self.b == "cgv" else total, rf)
            if vid: self.rows["voucher_redemptions"].append((vid, bid, u, disc, "REVERSED" if rf and self.b == "cgv" else "USED", conf.isoformat()))
            if done and self.b != "cinestar":
                if not rf: spent[u] += total; pts[u] += earned
                if self.b == "cgv" and earned:
                    self.rows["loyalty_transactions"].append((u, bid, "EARN", earned, "Tích điểm đơn " + ref, conf.isoformat()))
                    if rf: self.rows["loyalty_transactions"].append((u, bid, "REVERT", -earned, "Thu hồi điểm tích luỹ, đơn " + ref, rf.isoformat()))
            self.stat["bookings_" + st] += 1
            if st == "CONFIRMED": self.stat["revenue"] += total; self.stat["seats_sold"] += len(seg)
        for u in set(spent) | set(pts): self.rows["balances"].append((u, pts[u], spent[u]))
        self.vcount = vcount
        # live holds: free seats of soon-starting shows; timestamps are set by the database at load time
        taken = defaultdict(set)
        for x in self.rows["booking_seats"]:
            if x[6] == "t": taken[x[2]].add(x[3])
        soon = [s for s in self.shows if self.now + dt.timedelta(hours=1) < s["t"] < self.now + dt.timedelta(hours=40)]; r.shuffle(soon); done = set()
        for s in soon[:60]:
            row = [x for rw in s["h"]["rows"] for x in rw if x[0] not in taken[s["id"]]]
            u = self.pick_user(self.now - dt.timedelta(days=1))
            if len(row) < 2 or u in done: continue
            done.add(u); n = self.rnd.randrange(len(row)); seat = row[n]; self.rows["holds"].append((u, s["id"], seat[0], seat[1], s["p"][seat[1]]))

    def write(self):
        for t, rows in list(self.rows.items()) + [("provenance", self.prov)]:
            with io.open(os.path.join(self.out, t + ".csv"), "w", encoding="utf-8", newline="") as f: csv.writer(f).writerows(rows)
        with io.open(os.path.join(self.out, "catalogue.json"), "w", encoding="utf-8") as f:
            json.dump(dict(cinemas=[{k: v for k, v in c.items() if k != "hall_list"} for c in self.cinemas],
                           movies=[{k: (v.isoformat() if isinstance(v, dt.date) else v) for k, v in m.items() if k != "official"} for m in self.movies]), f, ensure_ascii=False, indent=1)

    def run(self):
        self.catalogue(); self.halls(); self.schedule(); self.customers(); self.bookings(); self.write()
        kinds = defaultdict(int)
        for s in self.shows: kinds[s["kind"]] += 1
        return dict(cinemas=len(self.cinemas), movies=len(self.movies), now_showing=sum(m["status"] == "NOW_SHOWING" for m in self.movies), **{k: len(v) for k, v in self.rows.items()},
                    showtimes_by_source=dict(kinds), stats=dict(self.stat), issues=dict(self.issues))
