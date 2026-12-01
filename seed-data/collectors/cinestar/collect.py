"""CINESTAR collector. Public HTML only, robots.txt allows "/" (checked on every run). One request / 2.5 s.

Only facts are kept (titles, credits, runtime, dates, ratings, times, rooms, addresses). Synopses are the site's copyrighted
text and are not stored; posters stay links. Output: raw/cinestar.json
"""
import datetime as dt, io, json, os, re, sys, time, urllib.request, urllib.robotparser

BASE, UA = "https://cinestar.com.vn", "cinema-research-bot/0.1"
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "raw", "cinestar.json")
MOVIE = ("id name_vn director actor country_name_vn formats_name_vn type_name_vn release_date end_date image trailer status time time_m "
         "limitage_vn language_vn").split()
CINEMA = "id name_vn address area_name_vn telephone maps infor_cinema image".split()
SHOW = "time showtime_id theater_id room_name room_type_name_vn".split()


def get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        html = r.read().decode("utf-8")
    time.sleep(2.5)
    m = re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    return json.loads(m[1])["props"]["pageProps"]["res"]


def main():
    rp = urllib.robotparser.RobotFileParser()
    req = urllib.request.Request(BASE + "/robots.txt", headers={"User-Agent": UA})
    rp.parse(urllib.request.urlopen(req, timeout=30).read().decode().splitlines())
    if not rp.can_fetch(UA, BASE + "/movie/x/"):
        sys.exit("BLOCKED: robots.txt no longer allows collection")
    home = get("/")
    movies, errors = {}, []
    for m in home["listMovie"] + home["listComingMovie"]:
        movies[m["id"]] = {k: m.get(k) for k in MOVIE}
    for i, mid in enumerate(list(movies)):
        try:
            sch = (get(f"/movie/{mid}/").get("dataShowTime") or {}).get("schedule") or []
            movies[mid]["schedule"] = [{"date": d["date"], "times": [{k: t.get(k) for k in SHOW} for t in d["times"]]} for d in sch]
        except Exception as e:
            errors.append([mid, str(e)]); movies[mid]["schedule"] = []
    out = {"collectedAt": dt.datetime.now().astimezone().isoformat(timespec="seconds"), "source": BASE, "errors": errors,
           "cinemas": [{k: c.get(k) for k in CINEMA} for c in home["listCinemas"]], "movies": list(movies.values())}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with io.open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("cinemas", len(out["cinemas"]), "movies", len(movies), "showtimes",
          sum(len(d["times"]) for m in movies.values() for d in m["schedule"]), "errors", len(errors))


if __name__ == "__main__":
    main()
