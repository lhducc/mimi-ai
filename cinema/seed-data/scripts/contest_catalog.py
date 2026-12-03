"""Prepare the contest catalog for an existing PostgreSQL sandbox.

Default output is a reviewable SQL transaction. Applying it is a separate action.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'generators'))
from generate import norm_cinestar


BRANCHES = {
    'cinestar': ('cinestar-hiep-phu', 'cinestar-quoc-thanh', 'cinestar-sinh-vien', 'cinestar-satra-quan-6'),
    'cgv': ('cgv-vincom-thu-duc', 'cgv-crescent-mall', 'cgv-vincom-go-vap', 'cgv-aeon-binh-tan'),
    'lotte': ('lotte-thu-duc', 'lotte-go-vap', 'lotte-nam-sai-gon', 'lotte-moonlight'),
}
DATABASES = {'cinestar': 'cinema', 'cgv': 'lumio', 'lotte': 'lotte'}
TITLES = (
    'TRẠI GIAM HẠNH PHÚC (T16)', 'HEXE: THẾ GIỚI PHÉP THUẬT LT (P)',
    'NGÀY CON CÒN MẸ (T16)', 'MẸ MÌN: GIAO KÈO VỚI QUỶ (T18)',
    'GẶP GỠ THÔNG GIA: DÂU MỚI TRÌNH LÀNG (T13)', 'KIẾN LÉ PHIÊU LƯU KÉ LT (P)',
)


def sql_text(value):
    return 'NULL' if value is None else "'" + str(value).replace("'", "''") + "'"


def build_sql(brand):
    _, movies, _ = norm_cinestar()
    by_title = {m['title']: m for m in movies if m['status'] == 'NOW_SHOWING'}
    fields = ('title', 'dur', 'release', 'end', 'rating', 'lang', 'country', 'genres', 'poster', 'url')
    source = ',\n'.join(
        '(' + ','.join(sql_text(by_title[title][field]) for field in fields) + f',{rank})'
        for rank, title in enumerate(TITLES)
    )
    branches = ','.join(sql_text(slug) for slug in BRANCHES[brand])
    db = DATABASES[brand]
    base = {'cinestar': 75000, 'cgv': 95000, 'lotte': 90000}[brand]
    return f"""BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL TIME ZONE 'Asia/Ho_Chi_Minh';
LOCK TABLE cinemas, halls, movies, showtimes, ticket_prices, bookings, booking_seats IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE contest_movies (
    title text, minutes int, release_day date, end_day date, rating text, language text,
    country text, genres text, poster text, source text, priority int
) ON COMMIT DROP;
INSERT INTO contest_movies VALUES
{source};

CREATE TEMP TABLE contest_branches ON COMMIT DROP AS
SELECT DISTINCT ON (replace(slug, 'cinestar-cinestar-', 'cinestar-')) id
FROM cinemas WHERE replace(slug, 'cinestar-cinestar-', 'cinestar-') IN ({branches})
  AND location_verified AND latitude IS NOT NULL AND longitude IS NOT NULL
ORDER BY replace(slug, 'cinestar-cinestar-', 'cinestar-'), active DESC, id;

DO $$
BEGIN
    IF current_database() NOT IN ('{db}', '{brand}_demo') THEN
        RAISE EXCEPTION 'Wrong database for {brand} contest data';
    END IF;
    IF current_date > date '2026-12-12' THEN
        RAISE EXCEPTION 'Contest schedule has expired';
    END IF;
    IF (SELECT count(*) FROM contest_branches) <> {len(BRANCHES[brand])} THEN
        RAISE EXCEPTION 'Expected {len(BRANCHES[brand])} branches with verified coordinates';
    END IF;
END $$;

-- Reuse one existing ID per title, favoring a match that already has showtimes.
CREATE TEMP TABLE contest_match ON COMMIT DROP AS
SELECT p.priority, matched.id
FROM contest_movies p
JOIN LATERAL (
    SELECT m.id FROM movies m WHERE
        lower(regexp_replace(m.title, ' *[(](P|K|T13|T16|T18)[)] *$', '', 'i')) =
        lower(regexp_replace(p.title, ' *[(](P|K|T13|T16|T18)[)] *$', '', 'i'))
    ORDER BY (SELECT count(*) FROM showtimes s WHERE s.movie_id = m.id) DESC, m.id
    LIMIT 1
) matched ON true;

INSERT INTO movies(title, duration_minutes, release_date, age_rating, language, country, genres,
                   poster_url, source_url, status)
SELECT title, minutes, release_day, rating, language, country, genres, poster, source, 'NOW_SHOWING'
FROM contest_movies p WHERE NOT EXISTS (SELECT 1 FROM contest_match m WHERE m.priority = p.priority);

INSERT INTO contest_match
SELECT p.priority, m.id FROM contest_movies p JOIN movies m ON m.source_url = p.source AND m.title = p.title
WHERE NOT EXISTS (SELECT 1 FROM contest_match x WHERE x.priority = p.priority);

DO $$
BEGIN
    IF (SELECT count(*) FROM contest_match) <> {len(TITLES)} OR
       (SELECT count(DISTINCT id) FROM contest_match) <> {len(TITLES)} THEN
        RAISE EXCEPTION 'Ambiguous contest movie catalog';
    END IF;
END $$;

UPDATE cinemas SET active = EXISTS (SELECT 1 FROM contest_branches b WHERE b.id = cinemas.id)
WHERE active IS DISTINCT FROM EXISTS (SELECT 1 FROM contest_branches b WHERE b.id = cinemas.id);
UPDATE movies SET status = 'ARCHIVED'
WHERE status <> 'ARCHIVED' AND id NOT IN (SELECT id FROM contest_match);
UPDATE movies SET status = 'NOW_SHOWING'
WHERE status <> 'NOW_SHOWING' AND id IN (SELECT id FROM contest_match);
UPDATE showtimes s SET published = false
WHERE s.published AND s.starts_at > now() AND s.starts_at < timestamp '2026-12-13'
  AND s.movie_id NOT IN (SELECT id FROM contest_match)
  AND EXISTS (SELECT 1 FROM halls h JOIN contest_branches b ON b.id = h.cinema_id WHERE h.id = s.hall_id)
  AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = s.id);

-- Only add to active halls with a seat map. Existing published shows, and any show
-- with a booking, still occupy their original room and time.
DO $$
DECLARE
    slot record;
    film record;
    show_id bigint;
    base_price int;
BEGIN
    FOR slot IN
        SELECT h.id AS hall_id, h.hall_type, d::date AS day,
               d::date + time '08:30' + slot_n * interval '15 minutes'
               + (h.id % 5) * interval '5 minutes' AS starts
        FROM halls h JOIN contest_branches b ON b.id = h.cinema_id
        CROSS JOIN generate_series(timestamp '2026-12-03', timestamp '2026-12-12', interval '1 day') d
        CROSS JOIN generate_series(0, 59) slot_n
        WHERE h.active AND EXISTS (SELECT 1 FROM seats seat WHERE seat.hall_id = h.id AND seat.active)
          AND (slot_n >= 4 OR extract(isodow FROM d) >= 6)
        ORDER BY starts, h.id
    LOOP
        IF slot.starts <= localtimestamp THEN CONTINUE; END IF;
        SELECT x.id, m.duration_minutes AS minutes INTO film
        FROM contest_movies p JOIN contest_match x USING (priority) JOIN movies m ON m.id = x.id
        WHERE slot.day BETWEEN p.release_day AND p.end_day
          AND NOT EXISTS (
              SELECT 1 FROM showtimes s WHERE s.hall_id = slot.hall_id
                AND (s.published OR EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = s.id))
                AND s.starts_at < slot.starts + make_interval(mins => m.duration_minutes + 15)
                AND s.ends_at + interval '15 min' > slot.starts
          )
        ORDER BY
            (SELECT count(*) FROM showtimes s WHERE s.movie_id = x.id
                   AND s.hall_id = slot.hall_id AND s.starts_at::date = slot.day),
            CASE WHEN extract(hour FROM slot.starts) < 13 AND p.rating = 'P' THEN 0
                 WHEN extract(hour FROM slot.starts) >= 18 AND p.rating <> 'P' THEN 0 ELSE 1 END,
            (p.priority + slot.hall_id + extract(doy FROM slot.day)::int
             + extract(hour FROM slot.starts)::int) % {len(TITLES)}
        LIMIT 1;
        IF NOT FOUND THEN CONTINUE; END IF;

        INSERT INTO showtimes(movie_id, hall_id, starts_at, ends_at)
        VALUES (film.id, slot.hall_id, slot.starts, slot.starts + make_interval(mins => film.minutes))
        RETURNING id INTO show_id;
        base_price := {base}
            + CASE WHEN extract(isodow FROM slot.day) >= 5 THEN 10000 ELSE 0 END
            + CASE WHEN extract(hour FROM slot.starts) < 12 THEN -10000 ELSE 0 END
            + CASE WHEN slot.hall_type IN ('PREMIUM', 'IMAX') THEN 25000 ELSE 0 END;
        INSERT INTO ticket_prices(showtime_id, seat_type, price)
        VALUES (show_id, 'STANDARD', base_price), (show_id, 'VIP', base_price + 10000),
               (show_id, 'COUPLE', base_price * 2 + 10000);
    END LOOP;
END $$;

-- Stable random occupancy per show. Preserve existing booked/held seats and leave
-- at least six places free when the hall has room. No simulated payment is issued.
INSERT INTO users(email, password_hash, full_name, role)
VALUES ('contest-cinema-occupancy@example.invalid', '!', 'Dữ liệu ghế mô phỏng', 'CUSTOMER')
ON CONFLICT (email) DO NOTHING;

WITH seats_by_show AS (
    SELECT s.id AS show_id, seat.id AS seat_id, seat.seat_type, s.starts_at,
           claim.id IS NOT NULL AS taken, coalesce(tp.price, standard.price, 0) AS price
    FROM showtimes s JOIN contest_match m ON m.id = s.movie_id
    JOIN halls h ON h.id = s.hall_id AND h.active JOIN contest_branches b ON b.id = h.cinema_id
    JOIN seats seat ON seat.hall_id = h.id AND seat.active
    LEFT JOIN booking_seats claim ON claim.showtime_id = s.id AND claim.seat_id = seat.id AND claim.active
    LEFT JOIN ticket_prices tp ON tp.showtime_id = s.id AND tp.seat_type = seat.seat_type
    LEFT JOIN ticket_prices standard ON standard.showtime_id = s.id AND standard.seat_type = 'STANDARD'
    WHERE s.published AND s.starts_at > now()
      AND s.starts_at >= timestamp '2026-12-03' AND s.starts_at < timestamp '2026-12-13'
), inventory AS (
    SELECT show_id, count(*) AS capacity, count(*) FILTER (WHERE taken) AS taken,
           0.15 + strpos('0123456789abcdef', substr(md5(show_id::text), 1, 1)) * 0.012
                + CASE WHEN extract(isodow FROM min(starts_at)) >= 5 THEN 0.07 ELSE 0 END AS demand
    FROM seats_by_show GROUP BY show_id
), ranked AS (
    SELECT *, row_number() OVER (PARTITION BY show_id ORDER BY md5(show_id || ':' || seat_id), seat_id) AS priority
    FROM seats_by_show WHERE NOT taken
), simulated AS (
    SELECT r.show_id, r.seat_id, r.seat_type, r.price
    FROM ranked r JOIN inventory i USING (show_id)
    WHERE r.priority <= least(i.capacity - 6, greatest(1, floor(i.capacity * i.demand))) - i.taken
), demo_bookings AS (
    INSERT INTO bookings(reference, user_id, showtime_id, status, seats_total, total, hold_expires_at, confirmed_at)
    SELECT 'D26' || to_hex(show_id), u.id, show_id, 'CONFIRMED', sum(price), sum(price), now(), now()
    FROM simulated CROSS JOIN users u
    WHERE u.email = 'contest-cinema-occupancy@example.invalid'
    GROUP BY show_id, u.id
    ON CONFLICT (reference) DO NOTHING
    RETURNING id, showtime_id
)
INSERT INTO booking_seats(booking_id, showtime_id, seat_id, seat_type, price)
SELECT b.id, s.show_id, s.seat_id, s.seat_type, s.price
FROM demo_bookings b JOIN simulated s ON s.show_id = b.showtime_id;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM contest_branches b
        CROSS JOIN generate_series(GREATEST(date '2026-12-03', current_date + 1)::timestamp,
                                   timestamp '2026-12-12', interval '1 day') d
        WHERE NOT EXISTS (
            SELECT 1 FROM halls h JOIN showtimes s ON s.hall_id = h.id
            JOIN contest_match m ON m.id = s.movie_id
            WHERE h.active AND h.cinema_id = b.id AND s.published AND s.starts_at::date = d::date
        )
    ) THEN RAISE EXCEPTION 'Incomplete branch/date coverage'; END IF;
END $$;
COMMIT;
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--brand', required=True, choices=BRANCHES)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.write_text(build_sql(args.brand), encoding='utf-8')


if __name__ == '__main__':
    main()
