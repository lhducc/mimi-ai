"""Read-only integrity checks and data-quality numbers for a seeded *_demo database. Every check must return 0."""
import io, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from seed import G, sql

CHECKS = {
    # different movies (ignoring LT/PĐ/SUB/age/Rerun versions) must not share one poster image; joint key art is listed in generate.JOINT_POSTERS
    "poster shared by different movies": "SELECT count(*) FROM (SELECT poster_url FROM movies WHERE poster_url IS NOT NULL AND status<>'ARCHIVED' AND poster_url NOT IN ({joint}) "
                                          r"GROUP BY poster_url HAVING count(DISTINCT lower(trim(regexp_replace(title, '\((P|K|T13|T16|T18|HANIFF|Rerun|Chiếu Lại)\)|\m(LT|PĐ|SUB|2D|3D|IMAX)\M', '', 'gi'))))>1) x",
    "seat sold twice": "SELECT count(*) FROM (SELECT 1 FROM booking_seats WHERE active GROUP BY showtime_id,seat_id HAVING count(*)>1) x",
    "same seat twice in a booking": "SELECT count(*) FROM (SELECT 1 FROM booking_seats GROUP BY booking_id,seat_id HAVING count(*)>1) x",
    "shows overlap in a hall": "SELECT count(*) FROM showtimes a JOIN showtimes b ON a.hall_id=b.hall_id AND a.id<b.id AND a.starts_at<b.ends_at AND b.starts_at<a.ends_at",
    "turnaround < 15 min (not official)": "SELECT count(*) FROM showtimes a JOIN showtimes b ON a.hall_id=b.hall_id AND a.id<>b.id AND b.starts_at>=a.ends_at AND b.starts_at<a.ends_at+interval '15 min' JOIN seed_meta.provenance p ON p.entity='showtime' AND p.entity_id=a.id JOIN seed_meta.provenance p2 ON p2.entity='showtime' AND p2.entity_id=b.id WHERE NOT (p.source_type='OFFICIAL' AND p2.source_type='OFFICIAL')",
    "before release (not official)": "SELECT count(*) FROM showtimes s JOIN movies m ON m.id=s.movie_id JOIN seed_meta.provenance p ON p.entity='showtime' AND p.entity_id=s.id WHERE (s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date<m.release_date AND p.source_type<>'OFFICIAL'",
    "show length <> runtime": "SELECT count(*) FROM showtimes s JOIN movies m ON m.id=s.movie_id WHERE s.ends_at-s.starts_at<>make_interval(mins=>m.duration_minutes)",
    "show outside the period": "SELECT count(*) FROM showtimes WHERE (starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date NOT BETWEEN '2026-11-30' AND '2026-12-12'",
    "missing seat price": "SELECT count(*) FROM (SELECT s.id FROM showtimes s JOIN ticket_prices t ON t.showtime_id=s.id GROUP BY s.id HAVING count(*)<>3) x",
    "seat not in the show's hall": "SELECT count(*) FROM booking_seats bs JOIN seats se ON se.id=bs.seat_id JOIN showtimes s ON s.id=bs.showtime_id WHERE se.hall_id<>s.hall_id",
    "inactive seat sold": "SELECT count(*) FROM booking_seats bs JOIN seats se ON se.id=bs.seat_id WHERE bs.active AND NOT se.active",
    "seat row of another show": "SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id=bs.booking_id WHERE b.showtime_id<>bs.showtime_id",
    "confirmed: tickets <> seats": "SELECT count(*) FROM bookings b LEFT JOIN (SELECT booking_id,count(*) n FROM tickets GROUP BY 1) t ON t.booking_id=b.id LEFT JOIN (SELECT booking_id,count(*) n FROM booking_seats WHERE active GROUP BY 1) s ON s.booking_id=b.id WHERE b.status='CONFIRMED' AND (t.n IS DISTINCT FROM s.n)",
    "confirmed without one SUCCESS payment of its total": "SELECT count(*) FROM bookings b LEFT JOIN (SELECT booking_id,count(*) n,max(amount) a FROM payments WHERE outcome='SUCCESS' GROUP BY 1) p ON p.booking_id=b.id WHERE b.status IN ('CONFIRMED','REFUNDED') AND (p.n IS DISTINCT FROM 1 OR p.a<>b.total)",
    "unpaid booking with SUCCESS payment": "SELECT count(*) FROM bookings b JOIN payments p ON p.booking_id=b.id AND p.outcome='SUCCESS' WHERE b.status IN ('EXPIRED','CANCELLED','PENDING_PAYMENT')",
    "dead booking still holding seats": "SELECT count(*) FROM booking_seats bs JOIN bookings b ON b.id=bs.booking_id WHERE bs.active AND b.status IN ('EXPIRED','CANCELLED','REFUNDED')",
    "refunded booking with live ticket": "SELECT count(*) FROM tickets t JOIN bookings b ON b.id=t.booking_id WHERE b.status='REFUNDED' AND t.status<>'CANCELLED'",
    "seats_total <> sum of seats": "SELECT count(*) FROM bookings b JOIN (SELECT booking_id,sum(price) s FROM booking_seats GROUP BY 1) x ON x.booking_id=b.id WHERE x.s<>b.seats_total",
    "concessions_total <> sum of items": "SELECT count(*) FROM bookings b LEFT JOIN (SELECT booking_id,sum(quantity*unit_price) s FROM booking_concessions GROUP BY 1) x ON x.booking_id=b.id WHERE coalesce(x.s,0)<>b.concessions_total",
    "total wrong": "SELECT count(*) FROM bookings WHERE total<>seats_total+concessions_total-{disc} OR total<0",
    "seat price <> price list": "SELECT count(*) FROM booking_seats bs JOIN ticket_prices t ON t.showtime_id=bs.showtime_id AND t.seat_type=bs.seat_type WHERE {base}<>t.price",
    "ticket used before its show could start": "SELECT count(*) FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN showtimes s ON s.id=b.showtime_id WHERE t.status='USED' AND s.starts_at>t.redeemed_at+interval '20 min'",
    "future timestamps": "SELECT (SELECT count(*) FROM bookings WHERE created_at>now() OR confirmed_at>now() OR refunded_at>now())+(SELECT count(*) FROM payments WHERE created_at>now())+(SELECT count(*) FROM tickets WHERE redeemed_at>now())",
    "booked after the show started": "SELECT count(*) FROM bookings b JOIN showtimes s ON s.id=b.showtime_id WHERE b.created_at>=s.starts_at",
    "customer registered after booking": "SELECT count(*) FROM bookings b JOIN users u ON u.id=b.user_id WHERE u.created_at>b.created_at AND u.email LIKE 'sim.%'",
    "hold expired more than 2 min ago": "SELECT count(*) FROM bookings WHERE status='PENDING_PAYMENT' AND hold_expires_at<now()-interval '2 min'",
    "show without provenance": "SELECT count(*) FROM showtimes s LEFT JOIN seed_meta.provenance p ON p.entity='showtime' AND p.entity_id=s.id WHERE p.entity_id IS NULL",
    "active cinema without official source": "SELECT count(*) FROM cinemas c LEFT JOIN seed_meta.provenance p ON p.entity='cinema' AND p.entity_id=c.id AND p.source_type='OFFICIAL' WHERE c.active AND p.entity_id IS NULL",
    "other brand leaked": "SELECT (SELECT count(*) FROM cinemas WHERE active AND name !~* '^{brand}')+(SELECT count(*) FROM movies WHERE source_url IS NOT NULL AND source_url !~ '{host}')+(SELECT count(*) FROM users WHERE email LIKE 'sim.%' AND email NOT LIKE 'sim.{b}.%')",
}
EXTRA = {
    "cgv": {"voucher counter": "SELECT count(*) FROM vouchers v WHERE code='SIMCGV15' AND used_count<>(SELECT count(*) FROM voucher_redemptions r WHERE r.voucher_id=v.id AND r.status='USED')",
            "voucher used twice by one customer": "SELECT count(*) FROM (SELECT 1 FROM voucher_redemptions WHERE status='USED' GROUP BY voucher_id,user_id HAVING count(*)>1) x",
            "points <> ledger": "SELECT count(*) FROM users u LEFT JOIN (SELECT user_id,sum(points) s FROM loyalty_transactions GROUP BY 1) l ON l.user_id=u.id WHERE u.email LIKE 'sim.%' AND u.points<>coalesce(l.s,0)",
            "voucher below minimum order": "SELECT count(*) FROM bookings b JOIN vouchers v ON v.id=b.voucher_id WHERE b.seats_total+b.concessions_total<v.min_order"},
    "lotte": {"points <> paid bookings": "SELECT count(*) FROM memberships m JOIN users u ON u.id=m.user_id AND u.email LIKE 'sim.%' LEFT JOIN (SELECT user_id,sum(total/1000) s FROM bookings WHERE status='CONFIRMED' GROUP BY 1) b ON b.user_id=m.user_id WHERE m.points<>coalesce(b.s,0)",
              "voucher below minimum order": "SELECT count(*) FROM bookings b JOIN vouchers v ON v.id=b.voucher_id WHERE b.seats_total+b.concessions_total<v.min_total"},
    "cinestar": {"seats <> published capacity (9815)": "SELECT abs(9815-count(*)) FROM seats s JOIN halls h ON h.id=s.hall_id WHERE h.active"},
}
STATS = """SELECT json_build_object('movies',(SELECT count(*) FROM movies WHERE status<>'ARCHIVED'),'now_showing',(SELECT count(*) FROM movies WHERE status='NOW_SHOWING'),'coming_soon',(SELECT count(*) FROM movies WHERE status='COMING_SOON'),
'cinemas',(SELECT count(*) FROM cinemas WHERE active),'cities',(SELECT count(DISTINCT city) FROM cinemas WHERE active),'halls',(SELECT count(*) FROM halls WHERE active),'seats',(SELECT count(*) FROM seats s JOIN halls h ON h.id=s.hall_id WHERE h.active),
'shows',(SELECT json_object_agg(source_type,n) FROM (SELECT source_type,count(*) n FROM seed_meta.provenance WHERE entity='showtime' GROUP BY 1) x),'bookings',(SELECT json_object_agg(status,n) FROM (SELECT status,count(*) n FROM bookings GROUP BY 1) x),
'tickets',(SELECT json_object_agg(status,n) FROM (SELECT status,count(*) n FROM tickets GROUP BY 1) x),'payments',(SELECT json_object_agg(outcome,n) FROM (SELECT outcome,count(*) n FROM payments GROUP BY 1) x),
'customers',(SELECT count(*) FROM users WHERE email LIKE 'sim.%'),'concessions',(SELECT count(*) FROM concessions),'revenue',(SELECT sum(total) FROM bookings WHERE status='CONFIRMED'),'db',pg_size_pretty(pg_database_size(current_database())),
'occupancy_by_day',(SELECT json_object_agg(d,o ORDER BY d) FROM (SELECT (s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date d, round(100.0*sum(coalesce(x.n,0))/sum(c.n),1) o FROM showtimes s JOIN (SELECT hall_id,count(*) n FROM seats WHERE active GROUP BY 1) c ON c.hall_id=s.hall_id LEFT JOIN (SELECT showtime_id,count(*) n FROM booking_seats WHERE active GROUP BY 1) x ON x.showtime_id=s.id GROUP BY 1) z),
'show_fill',(SELECT json_object_agg(k,n) FROM (SELECT CASE WHEN f>=1 THEN 'sold_out' WHEN f>=.85 THEN '85-99' WHEN f>=.5 THEN '50-85' WHEN f>=.25 THEN '25-50' WHEN f>0 THEN '1-25' ELSE 'empty' END k,count(*) n FROM (SELECT coalesce(x.n,0)::float/c.n f FROM showtimes s JOIN (SELECT hall_id,count(*) n FROM seats WHERE active GROUP BY 1) c ON c.hall_id=s.hall_id LEFT JOIN (SELECT showtime_id,count(*) n FROM booking_seats WHERE active GROUP BY 1) x ON x.showtime_id=s.id) y GROUP BY 1) z))"""


def main(b):
    db = G.BRANDS[b]["db"]; bad = 0; res = {}
    f = dict(disc={"cgv": "discount_total-points_used*1000", "lotte": "discount", "cinestar": "0"}[b], base="bs.base_price" if b == "cgv" else "bs.price", brand=b, b=b,
             host={"cgv": "cgv[.]vn", "lotte": "lottecinemavn[.]com", "cinestar": "cinestar[.]com[.]vn"}[b],
             joint=",".join("'" + u + "'" for u in sorted(G.JOINT_POSTERS)) or "''")
    for n, q in {**CHECKS, **EXTRA[b]}.items():
        for k, v in f.items(): q = q.replace("{%s}" % k, v)
        r = int(sql(db, q)); res[n] = r; bad += r > 0
        if r: print("FAIL", n, r)
    st = json.loads(sql(db, STATS)); print(b, "checks", len(res), "failed", bad); print(json.dumps(st, ensure_ascii=False))
    with io.open(f"{G.ROOT}/reports/{b}-integrity.json", "w", encoding="utf-8") as h: json.dump(dict(checks=res, stats=st), h, ensure_ascii=False, indent=1)
    return bad


if __name__ == "__main__":
    sys.exit(min(1, sum(main(b) for b in (sys.argv[1:] or G.BRANDS))))
