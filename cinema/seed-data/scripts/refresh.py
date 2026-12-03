"""Replace PROJECTED shows by newly published ones (CINESTAR; CGV and LOTTE refuse automated clients).

  python seed-data/collectors/cinestar/collect.py        # new raw snapshot
  python seed-data/scripts/refresh.py --dry-run | --apply

A projected show is removed only when no booking ever referenced it; a conflicting show with bookings wins and is reported.
"""
import argparse, datetime as dt, json, sys
import seed as S
G = S.G


def main():
    a = argparse.ArgumentParser(); a.add_argument("--db", default="cinestar_demo"); x = a.add_mutually_exclusive_group(required=True)
    x.add_argument("--dry-run", action="store_true"); x.add_argument("--apply", action="store_true"); o = a.parse_args(); db = o.db
    if not db.endswith("_demo"): sys.exit("REFUSED: only databases named *_demo")
    cin, mov, at = G.norm_cinestar(); G.dedupe_posters(mov); now = dt.datetime.now(G.TZ)
    halls = json.loads(S.sql(db, "SELECT json_object_agg(c.slug||'|'||h.name,json_build_array(h.id,h.hall_type)) FROM halls h JOIN cinemas c ON c.id=h.cinema_id WHERE h.active AND c.active"))
    movies = json.loads(S.sql(db, "SELECT json_object_agg(source_url,json_build_array(id,duration_minutes)) FROM movies WHERE source_url IS NOT NULL"))
    tier = {"Hồ Chí Minh": 1.0, "Hà Nội": .95, "Đà Nẵng": .8, "Cần Thơ": .75}; slug = {c["key"]: c for c in cin}; n = dict(known=0, add=0, remove=0, conflict=0, new_movie=0, unknown_hall=0)
    stm = [f"UPDATE movies SET poster_url=NULL WHERE poster_url IN ({','.join(S.q(u) for u in sorted(G.DROPPED_POSTERS))})"] if G.DROPPED_POSTERS else []
    shows = json.loads(S.sql(db, "SELECT coalesce(json_agg(json_build_array(s.id,s.hall_id,s.movie_id,extract(epoch from s.starts_at)::bigint,extract(epoch from s.ends_at)::bigint,p.source_type,EXISTS(SELECT 1 FROM bookings b WHERE b.showtime_id=s.id))),'[]') FROM showtimes s LEFT JOIN seed_meta.provenance p ON p.entity='showtime' AND p.entity_id=s.id"))
    by = {}
    for s in shows: by.setdefault(s[1], []).append(s)
    for m in mov:
        if m["url"] not in movies:
            n["new_movie"] += 1
            if not m["dur"] or not m["release"]: continue
            stm.append(f"INSERT INTO movies(title,duration_minutes,release_date,age_rating,language,country,genres,format,poster_hue,status,poster_url,source_url) VALUES ({S.q(m['title'])},{m['dur']},{S.q(m['release'])},{S.q(m['rating'])},{S.q(m['lang'])},{S.q(m['country'])},{S.q(m['genres'])},'2D',1,{S.q(m['status'])},{S.q(m['poster'])},{S.q(m['url'])})")
            continue  # its shows are added by the next refresh
        mid, dur = movies[m["url"]]
        for d, s in m["official"]:
            c = slug.get(s["theater_id"]); h = c and halls.get(c["slug"] + "|Rạp " + s["room_name"])
            if not h: n["unknown_hall"] += 1; continue
            hh, mm = map(int, s["time"].split(":")); t = dt.datetime.combine(dt.datetime.strptime(d, "%d/%m/%Y").date(), dt.time(hh, mm), G.TZ)
            if t <= now: continue
            b, e = int(t.timestamp()), int(t.timestamp()) + dur * 60; lst = by.setdefault(h[0], [])
            if any(y[2] == mid and y[3] == b for y in lst): n["known"] += 1; continue
            hit = [y for y in lst if b < y[4] + 900 and e + 900 > y[3] and not (y[5] == "OFFICIAL" and (b >= y[4] or e <= y[3]))]
            if any(y[6] or y[5] != "PROJECTED" for y in hit): n["conflict"] += 1; continue
            for y in hit:
                n["remove"] += 1; lst.remove(y); stm += [f"DELETE FROM seed_meta.provenance WHERE entity='showtime' AND entity_id={y[0]}", f"DELETE FROM showtimes s WHERE id={y[0]} AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id=s.id)"]
            p = G.Gen.price(type("X", (), {"b": "cinestar"})(), dict(type=h[1], cinema=dict(tier=tier.get(c["city"], .6))), t); n["add"] += 1; lst.append([0, h[0], mid, b, e, "OFFICIAL", False])
            stm.append(f"WITH s AS (INSERT INTO showtimes(movie_id,hall_id,starts_at,ends_at) VALUES ({mid},{h[0]},to_timestamp({b}),to_timestamp({e})) RETURNING id), p AS (INSERT INTO ticket_prices(showtime_id,seat_type,price) SELECT s.id,v.t,v.p FROM s,(VALUES ('STANDARD',{p['STANDARD']}),('VIP',{p['VIP']}),('COUPLE',{p['COUPLE']})) v(t,p)) INSERT INTO seed_meta.provenance SELECT 'showtime',id,'OFFICIAL',{S.q(m['url'])},{S.q(at)},'VERIFIED' FROM s")
    print(json.dumps(n))
    if o.apply and stm: S.sql(db, "BEGIN;" + ";\n".join(stm) + ";COMMIT;"); print("APPLIED", len(stm), "statements")
    elif o.dry_run: print("DRY RUN: nothing written")


if __name__ == "__main__":
    main()
