"""Seed one brand's DEMO database.

  python seed-data/scripts/seed.py --brand cgv --dry-run
  python seed-data/scripts/seed.py --brand cgv --apply

Safety: only localhost, only databases whose name ends in _demo, one transaction, no TRUNCATE / DELETE, refuses to run twice.
The password comes from PGPASSWORD. Options: --start --end --city --scale small|medium|large
"""
import argparse, datetime as dt, io, json, os, subprocess, sys, tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "generators"))
import generate as G

PSQL = os.environ.get("PSQL", "C:/Program Files/PostgreSQL/17/bin/psql.exe")


def sql(db, q):
    r = subprocess.run([PSQL, "-h", "localhost", "-U", "postgres", "-w", "-d", db, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=q, capture_output=True, encoding="utf-8", env={**os.environ, "PGCLIENTENCODING": "UTF8"})
    if r.returncode: sys.exit(r.stderr)
    return r.stdout.strip()


def q(s):
    return "NULL" if s is None or s == "" else "'" + str(s).replace("'", "''") + "'"


def existing(db):
    j = lambda s: json.loads(sql(db, s) or "{}")
    ids = {t: int(sql(db, f"SELECT coalesce(max(id),0) FROM {t}")) for t in "users cinemas halls seats movies showtimes bookings booking_seats tickets".split()}
    return dict(max_ids=ids, cinemas=j("SELECT coalesce(json_object_agg(slug,id),'{}') FROM cinemas"), movies=j("SELECT coalesce(json_object_agg(source_url,id),'{}') FROM movies WHERE source_url IS NOT NULL"),
                concessions=[(c["id"], c["price"], c["category"]) for c in j("SELECT coalesce(json_agg(json_build_object('id',id,'price',price,'category',category) ORDER BY id),'[]') FROM concessions WHERE available")])


PRE = {
    "cgv": ["INSERT INTO vouchers(code,title,description,kind,value,min_order,usage_limit,per_user_limit,starts_at,ends_at) VALUES ('SIMCGV15','[Mô phỏng] Giảm 15.000đ','Voucher mô phỏng, không phải chương trình của CGV','FIXED',15000,120000,20000,1,'2026-10-01','2026-12-31') ON CONFLICT DO NOTHING"],
    "lotte": ["INSERT INTO vouchers(code,description,discount_type,discount_value,min_total,max_redemptions,valid_until) VALUES ('SIMLOTTE20','[Mô phỏng] Giảm 20.000đ, không phải chương trình của LOTTE','AMOUNT',20000,150000,20000,'2026-12-31') ON CONFLICT DO NOTHING",
              "INSERT INTO promotions(slug,title,summary,body,hue,starts_on,ends_on) VALUES ('cuoi-tuan-105k','Cuối tuần 105.000đ / vé 2D','Thứ 6 đến Chủ nhật, theo thông tin công bố trên trang tin MoMo.','Nguồn tham khảo: momo.vn (ENRICHED, chưa đối chiếu với LOTTE).',0,'2026-01-01','2026-12-31') ON CONFLICT DO NOTHING"],
    "cinestar": [],
}
MENU = {
    "cgv": [("Combo một người (mô phỏng)", "COMBO", 95000), ("Combo cặp đôi (mô phỏng)", "COMBO", 129000), ("Combo nhóm 4 (mô phỏng)", "COMBO", 239000), ("Bắp hai vị (mô phỏng)", "POPCORN", 75000)],
    "lotte": [("Combo đơn (mô phỏng)", "COMBO", 79000), ("Combo đôi (mô phỏng)", "COMBO", 119000), ("Combo gia đình (mô phỏng)", "COMBO", 185000)],
    "cinestar": [("Combo C1 (mô phỏng)", "COMBO", 69000), ("Combo C2 (mô phỏng)", "COMBO", 99000), ("Combo nhóm (mô phỏng)", "COMBO", 179000)],
}


def load_sql(b, g, out, now):
    L = ["\\set ON_ERROR_STOP on", "BEGIN;"]
    cols = lambda t: {"halls": "id,cinema_id,name,hall_type,active", "seats": "id,hall_id,row_label,seat_number,seat_type,active", "showtimes": "id,movie_id,hall_id,starts_at,ends_at,published",
                      "ticket_prices": "showtime_id,seat_type,price", "users": "id,email,password_hash,full_name,phone,role,created_at"}[t]
    cp = lambda t, c: L.append(f"\\copy {t}({c}) FROM '{out}/{t}.csv' WITH (FORMAT csv, ENCODING 'UTF8')")
    for m in g.movies:
        hue = sum(map(ord, m["title"])) % 360
        if m["new"]:
            extra = {"cgv": (",data_origin,source_note,verified_at", f",'REFERENCE',{q(('Public listing ' + m['url'])[:300])},{q(g.at)}"),
                     "lotte": (",slug,source_provider,last_verified_at,data_status", f",{q(G.slugify(m['title'])+'-'+str(m['id']))},'LOTTE Cinema Vietnam (public site)',{q(g.at)},'VERIFIED'"), "cinestar": ("", "")}[b]
            dc = ",director,cast_list" if b != "cinestar" else ""; dv = f",{q(m['director'])},{q(m['cast'])}" if b != "cinestar" else ""
            L.append(f"INSERT INTO movies(id,title,duration_minutes,release_date,age_rating,language,country,genres,format,poster_hue,trailer_url,status,poster_url,source_url{dc}{extra[0]}) VALUES "
                     f"({m['id']},{q(m['title'])},{m['dur'] or 'NULL'},{q(m['release'])},{q(m['rating'])},{q(m['lang'])},{q(m['country'])},{q(m['genres'])},'2D',{hue},{q(m['trailer'])},{q(m['status'])},{q(m['poster'])},{q(m['url'])}{dv}{extra[1]});")
        else:
            L.append(f"UPDATE movies SET status={q(m['status'])}, duration_minutes=coalesce({m['dur'] or 'NULL'},duration_minutes), poster_url=coalesce({q(m['poster'])},poster_url), release_date={q(m['release'])} WHERE id={m['id']};")
    if G.DROPPED_POSTERS:  # coalesce() above would otherwise keep a shared banner already stored on a movie
        L.append(f"UPDATE movies SET poster_url=NULL WHERE poster_url IN ({','.join(q(u) for u in sorted(G.DROPPED_POSTERS))});")
    if b == "cgv" or b == "cinestar": L.append("UPDATE movies SET status='ARCHIVED' WHERE source_url IS NULL;")
    if b == "lotte": L.append("UPDATE movies SET status='ARCHIVED' WHERE source_url IS NULL;")
    ids = ",".join(str(c["id"]) for c in g.cinemas)
    for c in g.cinemas:
        if c["new"]:
            ll = c["lat"] is not None
            L.append(f"INSERT INTO cinemas(id,slug,name,address,city,hotline,ward,latitude,longitude,location_verified,location_source) VALUES ({c['id']},{q(c['slug'])},{q(c['name'])},{q(c['address'])},{q(c['city'])},"
                     f"{q(c['hotline'])},{q(c.get('ward'))},{c['lat'] if ll else 'NULL'},{c['lng'] if ll else 'NULL'},{'true' if ll else 'false'},{q(c['url'] if ll else None)});")
            if b == "lotte": L.append(f"UPDATE cinemas SET province={q(c['city'])}, district={q(c.get('district'))}, source_url={q(c['url'])}, data_status='VERIFIED' WHERE id={c['id']};")
    L.append(f"UPDATE cinemas SET active = (id IN ({ids}));")
    L.append("UPDATE halls SET active=false;")  # placeholder halls of the migrations; the seeded halls follow
    for t in ("halls", "seats", "showtimes", "ticket_prices", "users"): cp(t, cols(t))
    L.append("SELECT setval(pg_get_serial_sequence('users','id'), (SELECT max(id) FROM users));")
    for who, role, name in (("admin", "ADMIN", "Quản trị viên (test)"), ("staff", "STAFF", "Nhân viên soát vé (test)"), ("customer", "CUSTOMER", "Khách hàng (test)")):
        L.append(f"INSERT INTO users(email,password_hash,full_name,role) VALUES ('{who}@{G.BRANDS[b]['domain']}', seed_meta.crypt('Demo@12345', seed_meta.gen_salt('bf',10)), '{name}', '{role}') ON CONFLICT (email) DO NOTHING;")
    bk = "id,reference,user_id,showtime_id,status,seats_total,concessions_total,total,hold_expires_at,created_at,confirmed_at,cancelled_at,refunded_at,refund_amount"
    L.append("CREATE TEMP TABLE b(" + ",".join(f"c{i} text" for i in range(17)) + ");")
    L.append(f"\\copy b FROM '{out}/bookings.csv' WITH (FORMAT csv, ENCODING 'UTF8')")
    sel = "c0::bigint,c1,c2::bigint,c3::bigint,c4,c5::int,c6::int,c7::int,c8::timestamptz,c9::timestamptz,c10::timestamptz,c11::timestamptz,c12::timestamptz,c13::int"
    ex = {"cgv": (",voucher_id,discount_total,points_earned", ",c14::bigint,c15::int,coalesce(c16::int,0)"), "lotte": (",voucher_id,discount", ",c14::bigint,c15::int"), "cinestar": ("", "")}[b]
    L.append(f"INSERT INTO bookings({bk}{ex[0]}) SELECT {sel}{ex[1]} FROM b;")
    L.append("CREATE TEMP TABLE bs(id bigint,b bigint,s bigint,seat bigint,t text,p int,a boolean,tt text,bp int);")
    L.append(f"\\copy bs FROM '{out}/booking_seats.csv' WITH (FORMAT csv)")
    L.append("INSERT INTO booking_seats(id,booking_id,showtime_id,seat_id,seat_type,price,active" + (",ticket_type,base_price" if b == "cgv" else "") + ") SELECT id,b,s,seat,t,p,a" + (",tt,bp" if b == "cgv" else "") + " FROM bs;")
    L.append("CREATE TEMP TABLE tk(id bigint,b bigint,bs bigint,c text,st text,r timestamptz,ca timestamptz);")
    L.append(f"\\copy tk FROM '{out}/tickets.csv' WITH (FORMAT csv)")
    L.append(f"INSERT INTO tickets(id,booking_id,booking_seat_id,code,status,redeemed_at,redeemed_by,created_at) SELECT id,b,bs,c,st,r,CASE WHEN r IS NOT NULL THEN (SELECT id FROM users WHERE email='staff@{G.BRANDS[b]['domain']}') END,ca FROM tk;")
    L.append(f"\\copy booking_concessions(booking_id,concession_id,quantity,unit_price) FROM '{out}/booking_concessions.csv' WITH (FORMAT csv)")
    L.append(f"\\copy payments(booking_id,idempotency_key,outcome,amount,created_at) FROM '{out}/payments.csv' WITH (FORMAT csv)")
    if b != "cinestar":
        L.append("CREATE TEMP TABLE vr(v bigint,b bigint,u bigint,d int,st text,ca timestamptz);"); L.append(f"\\copy vr FROM '{out}/voucher_redemptions.csv' WITH (FORMAT csv)")
        L.append("INSERT INTO voucher_redemptions(voucher_id,booking_id,user_id," + ("discount,status" if b == "cgv" else "amount") + ",created_at) SELECT v,b,u,d," + ("st," if b == "cgv" else "") + "ca FROM vr;")
        L.append("CREATE TEMP TABLE bal(u bigint,p int,s bigint);"); L.append(f"\\copy bal FROM '{out}/balances.csv' WITH (FORMAT csv)")
    if b == "cgv":
        L.append(f"\\copy loyalty_transactions(user_id,booking_id,kind,points,note,created_at) FROM '{out}/loyalty_transactions.csv' WITH (FORMAT csv, ENCODING 'UTF8')")
        L.append("UPDATE users u SET points=p, annual_spend=s, tier_code=(SELECT t.code FROM membership_tiers t WHERE t.min_annual_spend<=s ORDER BY t.rank DESC LIMIT 1) FROM bal WHERE bal.u=u.id;")
        L.append("UPDATE vouchers v SET used_count=(SELECT count(*) FROM voucher_redemptions r WHERE r.voucher_id=v.id AND r.status='USED') WHERE code='SIMCGV15';")
    if b == "lotte":
        L.append("INSERT INTO memberships(user_id,points,tier) SELECT u,p,CASE WHEN p>=4000 THEN 'VVIP' WHEN p>=1500 THEN 'VIP' ELSE 'MEMBER' END FROM bal;")
    L.append("CREATE TEMP TABLE h(u bigint,s bigint,seat bigint,t text,p int);"); L.append(f"\\copy h FROM '{out}/holds.csv' WITH (FORMAT csv)")
    L.append("\\copy seed_meta.provenance(entity,entity_id,source_type,source_url,collected_at,verification) FROM '" + out + "/provenance.csv' WITH (FORMAT csv, ENCODING 'UTF8')")
    for t in "users cinemas halls seats movies showtimes bookings booking_seats tickets".split(): L.append(f"SELECT setval(pg_get_serial_sequence('{t}','id'), (SELECT max(id) FROM {t}));")
    L.append("WITH n AS (INSERT INTO bookings(reference,user_id,showtime_id,status,seats_total,total,hold_expires_at,created_at) "
             f"SELECT 'H{G.BRANDS[b]['ref']}'||lpad((row_number() over ())::text,6,'0'),u,s,'PENDING_PAYMENT',p,p,clock_timestamp()+interval '5 min',clock_timestamp() FROM h RETURNING id,user_id,showtime_id) "
             "INSERT INTO booking_seats(booking_id,showtime_id,seat_id,seat_type,price" + (",base_price" if b == "cgv" else "") + ") SELECT n.id,h.s,h.seat,h.t,h.p" + (",h.p" if b == "cgv" else "") + " FROM n JOIN h ON h.u=n.user_id AND h.s=n.showtime_id;")
    L.append(f"INSERT INTO seed_meta.run(brand,seeded_at,period_start,period_end,random_seed) VALUES ('{b}',now(),'{g.start}','{g.end}','{b}-20261130');")
    L += ["COMMIT;", "ANALYZE;"]
    return "\n".join(L) + "\n"


def main():
    a = argparse.ArgumentParser(); a.add_argument("--brand", required=True, choices=G.BRANDS); a.add_argument("--start", default="2026-11-30"); a.add_argument("--end", default="2026-12-12")
    a.add_argument("--city"); a.add_argument("--scale", default="medium", choices=G.SCALE); a.add_argument("--db"); x = a.add_mutually_exclusive_group(required=True)
    x.add_argument("--dry-run", action="store_true"); x.add_argument("--apply", action="store_true"); o = a.parse_args()
    b = o.brand; db = o.db or G.BRANDS[b]["db"]
    if not db.endswith("_demo"): sys.exit("REFUSED: only databases named *_demo may be seeded")
    print("target", sql(db, "SELECT current_database()||' on '||coalesce(host(inet_server_addr()),'local')||' size '||pg_size_pretty(pg_database_size(current_database()))"))
    if sql(db, "SELECT to_regclass('seed_meta.run') IS NOT NULL") == "t" and sql(db, "SELECT count(*) FROM seed_meta.run") != "0":
        print("already seeded: nothing to do"); return
    if sql(db, "SELECT count(*) FROM showtimes WHERE starts_at >= '%s'" % o.start) != "0" or sql(db, "SELECT count(*) FROM bookings") != "0":
        sys.exit("REFUSED: the database already has showtimes or bookings that this tool did not create")
    if o.apply:
        sql(db, "CREATE SCHEMA IF NOT EXISTS seed_meta")
        sql(db, "CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA seed_meta")
        sql(db, "CREATE TABLE IF NOT EXISTS seed_meta.run(id serial primary key, brand text, seeded_at timestamptz, period_start date, period_end date, random_seed text)")
        sql(db, "CREATE TABLE IF NOT EXISTS seed_meta.provenance(entity text, entity_id bigint, source_type text CHECK (source_type IN ('OFFICIAL','ENRICHED','PROJECTED','SIMULATED')), source_url text, collected_at timestamptz, verification text, PRIMARY KEY(entity, entity_id))")
        for s in PRE[b]: sql(db, s)
        for n, c, p in MENU[b]: sql(db, f"INSERT INTO concessions(name,category,description,price) SELECT {q(n)},'{c}','Sản phẩm mô phỏng',{p} WHERE NOT EXISTS (SELECT 1 FROM concessions WHERE name={q(n)})")
    ex = existing(db)
    if b != "cinestar":
        v = sql(db, f"SELECT id FROM vouchers WHERE code='{'SIMCGV15' if b == 'cgv' else 'SIMLOTTE20'}'")
        ex["voucher"] = dict(id=int(v or 0), value=15000 if b == "cgv" else 20000, min=120000 if b == "cgv" else 150000, limit=20000)
    now = dt.datetime.now(G.TZ).replace(microsecond=0)
    with tempfile.TemporaryDirectory() as t:
        out = t.replace("\\", "/"); g = G.Gen(b, dt.date.fromisoformat(o.start), dt.date.fromisoformat(o.end), o.scale, now, ex, o.city, out); rep = g.run()
        print(json.dumps(rep, ensure_ascii=False, indent=1))
        if o.dry_run: print("DRY RUN: nothing written"); return
        f = out + "/load.sql"
        with io.open(f, "w", encoding="utf-8", newline="\n") as h: h.write(load_sql(b, g, out, now))
        r = subprocess.run([PSQL, "-h", "localhost", "-U", "postgres", "-w", "-d", db, "-q", "-f", f], capture_output=True, encoding="utf-8", errors="replace", env={**os.environ, "PGCLIENTENCODING": "UTF8"})
        if r.returncode: sys.exit("ROLLED BACK\n" + r.stderr[-1500:])
    d = os.path.join(G.ROOT, "reports"); os.makedirs(d, exist_ok=True); rep["seeded_at"] = now.isoformat()
    with io.open(f"{d}/{b}-seed.json", "w", encoding="utf-8") as h: json.dump(rep, h, ensure_ascii=False, indent=1)
    print("SEEDED", db)


if __name__ == "__main__":
    main()
