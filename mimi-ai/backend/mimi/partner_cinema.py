"""Live read-only adapter to local partner cinema backends (Cinestar, CGV, Lotte).

Falls back cleanly when partner backends are offline or when running under pytest.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
import json
import math
import os
import re
import time
import unicodedata
import urllib.request

VIETNAM = timezone(timedelta(hours=7))
PARTNER_PORTS = {
    'cinestar': ('Cinestar', 8088),
    'cgv': ('CGV', 8089),
    'lotte': ('Lotte Cinema', 8091),
}
PARTNER_ID_RE = re.compile(r'^(cinestar|cgv|lotte):(\d+)$')

_CACHE: dict[str, tuple[float, object]] = {}
_TTL_SECONDS = 60.0


def live_enabled() -> bool:
    if os.environ.get('MIMI_LIVE_PARTNER_CINEMA') == '0':
        return False
    if os.environ.get('PYTEST_CURRENT_TEST') and os.environ.get('MIMI_LIVE_PARTNER_CINEMA') != '1':
        return False
    return True


def parse_partner_id(value: str | None) -> tuple[str, int] | None:
    if not value:
        return None
    m = PARTNER_ID_RE.match(value.strip())
    if not m:
        return None
    return m.group(1), int(m.group(2))


def _fetch_json(key: str, url: str, ttl: float = _TTL_SECONDS):
    if not live_enabled():
        return None
    now = time.monotonic()
    cached = _CACHE.get(key)
    if cached and cached[0] > now:
        return cached[1]
    try:
        req = urllib.request.Request(url, headers={'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=1.5) as resp:
            if resp.status != 200:
                return None
            data = json.loads(resp.read().decode('utf-8'))
            _CACHE[key] = (now + ttl, data)
            return data
    except Exception:
        _CACHE[key] = (now + 10.0, None)
        return None


def _vn_date_time(iso: str) -> tuple[str, str]:
    try:
        dt = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(VIETNAM)
        return dt.date().isoformat(), dt.strftime('%H:%M')
    except Exception:
        return '', ''


def live_cinemas(partner: str | None = None) -> list[dict]:
    slugs = [partner] if partner in PARTNER_PORTS else list(PARTNER_PORTS)
    items: list[dict] = []
    for slug in slugs:
        chain, port = PARTNER_PORTS[slug]
        raw = _fetch_json(f'cinemas:{slug}', f'http://127.0.0.1:{port}/api/cinemas')
        if not isinstance(raw, list):
            continue
        for c in raw:
            if c.get('active') is False:
                continue
            items.append({
                'id': f'{slug}:{c["id"]}',
                'rawId': c['id'],
                'partner': slug,
                'chain': chain,
                'name': c.get('name', '').strip(),
                'city': (c.get('city') or 'TP. Hồ Chí Minh').strip(),
                'address': (c.get('address') or '').strip(),
                'latitude': c.get('latitude'),
                'longitude': c.get('longitude'),
                'locationVerified': c.get('locationVerified') is True,
            })
    return items


def live_movies(partner: str | None = None) -> list[dict]:
    slugs = [partner] if partner in PARTNER_PORTS else list(PARTNER_PORTS)
    items: list[dict] = []
    for slug in slugs:
        chain, port = PARTNER_PORTS[slug]
        raw = _fetch_json(f'movies:{slug}', f'http://127.0.0.1:{port}/api/movies')
        if not isinstance(raw, list):
            continue
        for m in raw:
            status = m.get('status') or 'NOW_SHOWING'
            if status == 'ARCHIVED':
                continue
            items.append({
                'id': f'{slug}:{m["id"]}',
                'rawId': m['id'],
                'partner': slug,
                'chain': chain,
                'title': m.get('title', '').strip(),
                'age': m.get('ageRating') or 'P',
                'duration': m.get('durationMinutes') or 110,
                'genre': m.get('genres') or 'Điện ảnh',
                'status': status,
            })
    return items


def live_showtimes(partner: str, cinema_raw_id: int, movie_raw_id: int | None = None) -> list[dict]:
    if partner not in PARTNER_PORTS:
        return []
    _, port = PARTNER_PORTS[partner]
    raw = _fetch_json(
        f'showtimes:{partner}:{cinema_raw_id}',
        f'http://127.0.0.1:{port}/api/showtimes?cinemaId={cinema_raw_id}',
        ttl=30.0,
    )
    if not isinstance(raw, list):
        return []
    now_utc = datetime.now(timezone.utc)
    result: list[dict] = []
    for st in raw:
        if movie_raw_id is not None and st.get('movieId') != movie_raw_id:
            continue
        starts_at = st.get('startsAt') or ''
        date_str, time_str = _vn_date_time(starts_at)
        if not date_str or not time_str:
            continue
        try:
            started = datetime.fromisoformat(starts_at.replace('Z', '+00:00')) <= now_utc
        except Exception:
            started = False
        cap = int(st.get('capacity') or 0)
        taken = int(st.get('booked') or 0) + int(st.get('held') or 0)
        sold_out = (st.get('published') is False) or started or (cap > 0 and taken >= cap)
        result.append({
            'id': f'{partner}:{st["id"]}',
            'rawId': st['id'],
            'partner': partner,
            'movieId': f'{partner}:{st.get("movieId")}',
            'movieRawId': st.get('movieId'),
            'date': date_str,
            'time': time_str,
            'format': st.get('hallType') or '2D',
            'room': st.get('hallName') or 'Phòng chiếu',
            'available': max(0, cap - taken),
            'soldOut': sold_out,
            'minPrice': st.get('minPrice') or 75000,
        })
    result.sort(key=lambda s: (s['date'], s['time']))
    return result


def live_seats(partner: str, showtime_raw_id: int) -> list[dict]:
    if partner not in PARTNER_PORTS:
        return []
    _, port = PARTNER_PORTS[partner]
    raw = _fetch_json(
        f'seats:{partner}:{showtime_raw_id}',
        f'http://127.0.0.1:{port}/api/showtimes/{showtime_raw_id}/seats',
        ttl=10.0,
    )
    if not isinstance(raw, dict) or not isinstance(raw.get('seats'), list):
        return []
    seats: list[dict] = []
    for s in raw['seats']:
        seats.append({
            'id': f'{s["row"]}{s["number"]}',
            'row': s['row'],
            'number': int(s['number']),
            'kind': (s.get('type') or 'STANDARD').lower(),
            'occupied': (s.get('state') or 'AVAILABLE').upper() != 'AVAILABLE',
            'price': int(s.get('price') or 75000),
        })
    return seats


def live_cinema_summary(active_partner: str | None = None) -> dict | None:
    cinemas = live_cinemas(active_partner)
    movies = [m for m in live_movies(active_partner) if m['status'] == 'NOW_SHOWING']
    if not cinemas and not movies:
        return None
    # A directory is not a proximity ranking. Keep every branch and its address.
    selected_cinemas = sorted(cinemas, key=lambda cinema: cinema['name'].casefold())
    return {
        'chains': ['Cinestar', 'CGV', 'Lotte Cinema'],
        'theaters': [c['name'] for c in selected_cinemas],
        'totalTheaters': len(cinemas),
        'cinemas': selected_cinemas,
        'theaterOrder': 'alphabetical, not distance or recommendation',
        'movies': [{'id': m['id'], 'title': m['title'], 'chain': m['chain']} for m in movies[:40]],
        'totalMovies': len(movies),
    }


def cinemas_by_distance(cinemas, location):
    candidates = []
    for cinema in cinemas:
        lat, lng = cinema.get('latitude'), cinema.get('longitude')
        if not cinema.get('locationVerified') or not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
            continue
        a = math.sin(math.radians(lat - location.latitude) / 2) ** 2 + (
            math.cos(math.radians(lat)) * math.cos(math.radians(location.latitude))
            * math.sin(math.radians(lng - location.longitude) / 2) ** 2
        )
        distance = 12742 * math.asin(math.sqrt(min(1, a)))
        if distance <= 40:
            candidates.append((distance, cinema))
    candidates.sort(key=lambda item: item[0])
    return [
        {'id': cinema['id'], 'name': cinema['name'], 'address': cinema['address'],
         'partner': cinema['partner'], 'rawId': cinema['rawId'], 'distanceKm': round(distance, 1)}
        for distance, cinema in candidates
    ]


def nearby_showtimes(query, raw_text, candidates, movie_search=None):
    from .request_policy import relative_booking_day

    today = datetime.now(VIETNAM).date()
    relative = relative_booking_day(query)
    day = movie_search['date'] if movie_search else (today + timedelta(days=relative or 0)).isoformat()
    after = None
    try:
        explicit = re.search(r'\b(\d{4}-\d{2}-\d{2})\b', raw_text)
        short = re.search(r'\b(\d{1,2})/(\d{1,2})(?:/(\d{4}))?\b', raw_text)
        if explicit:
            day = date.fromisoformat(explicit[1]).isoformat()
        elif short:
            day = date(int(short[3] or today.year), int(short[2]), int(short[1])).isoformat()
        hours = {'mot': 1, 'hai': 2, 'ba': 3, 'bon': 4, 'nam': 5, 'sau': 6,
                 'bay': 7, 'tam': 8, 'chin': 9, 'muoi': 10, 'muoi mot': 11, 'muoi hai': 12}
        clock_text = ''.join(char for char in unicodedata.normalize('NFD', raw_text.lower())
                             if unicodedata.category(char) != 'Mn')
        time_match = re.search(r'\bsau\s+(\d{1,2}|[a-z]+(?: [a-z]+)?)\s*(?:gio\s*(\d{2})?|:\s*(\d{2})|h\s*(\d{2})?)\b', clock_text)
        if time_match:
            hour = int(time_match[1]) if time_match[1].isdigit() else hours.get(time_match[1])
            if hour is None:
                return None
            minutes = int(next((v for v in time_match.groups()[1:] if v), 0))
            if hour > 23 or minutes > 59:
                return None
            if 1 <= hour <= 11 and re.search(r'\b(toi nay|toi mai|buoi toi|gio toi|gio dem|dem nay)\b', query):
                hour += 12
            after = f'{hour:02}:{minutes:02}'
    except ValueError:
        return None

    movies = {m['id']: m['title'] for m in live_movies() if m['status'] == 'NOW_SHOWING'}

    def read(cinema):
        shows = (s for s in movie_search['matches'] if s['branchId'] == cinema['id']) if movie_search else (
            live_showtimes(cinema['partner'], cinema['rawId'])
        )
        sessions = [
            {'time': s['time'], 'title': movies[s['movieId']], 'available': s['available']}
            for s in shows if s['date'] == day and not s['soldOut'] and s['available'] > 0
            and s['movieId'] in movies and (after is None or s['time'] > after)
        ][:3]
        return {**cinema, 'showtimes': sessions} if sessions else None

    results = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        for i in range(0, len(candidates), 6):
            results.extend(result for result in pool.map(read, candidates[i:i + 6]) if result)
            if len(results) >= 3:
                break
    return {
        'source': 'device location and live partner showtimes', 'date': day, 'after': after,
        'distanceKnown': True, 'kind': 'showtime', 'candidates': results[:3],
        'instruction': 'Suggest these branches in order with their listed showtimes and straight-line distances only. '
                       'If empty, say no matching show was verified nearby and offer a different time or area. '
                       'Do not infer travel time, street address of the user, or modify their selection.',
    }


NEARBY_RE = re.compile(r'\b(?:gan|quanh)(?:\s+voi)?(?:\s+(?:cho|noi|khu vuc))?\s+(?:day|toi|minh|vi tri|nhat)\b')
CINEMA_RE = re.compile(r'\b(rap|xem phim|suat chieu|ve phim)\b')
FIND_CINEMA_RE = re.compile(r'^tim(?: giup)?(?: toi| minh)? rap(?: chieu phim| phim)?(?: nao)?(?: voi| nhe)?$')


def normalize_area(value):
    value = ''.join(c for c in unicodedata.normalize('NFD', value.lower())
                    if unicodedata.category(c) != 'Mn').replace('đ', 'd')
    return re.sub(r'[^a-z0-9]+', ' ', value).strip()


def nearby_cinema_request(text):
    query = normalize_area(text)
    return bool(FIND_CINEMA_RE.fullmatch(query) or (CINEMA_RE.search(query) and NEARBY_RE.search(query)))


def repair_cinema_transcript(text, cinema_context=False):
    query = normalize_area(text)
    if not NEARBY_RE.search(query):
        return text
    if re.search(r'\btim(?: giup)?(?: cho)?(?: minh| toi)? gap phim\b', query):
        return re.sub(r'\bgặp(?=\s+phim\b)', 'rạp', text, count=1, flags=re.I)
    if cinema_context and re.fullmatch(r'tim(?: giup)?(?: cho)?(?: minh| toi)? gap gan nhat(?: truoc)?', query):
        return re.sub(r'\bgặp\b', 'rạp', text, count=1, flags=re.I)
    return text


def location_query_context(text, location=None, movie_search=None):
    """Use a fresh device fix for nearby searches and catalog addresses for explicit areas."""
    query = normalize_area(text)
    nearby = nearby_cinema_request(text)
    if not nearby and (not CINEMA_RE.search(query) or not re.search(r'\b(gan|quanh|khu vuc|minh o|toi o|dia chi)\b', query)):
        return None
    cinemas = live_cinemas()
    ignored = set('minh toi ban dang o thi rap nao gan nhat quanh khu vuc cho giup xem phim co la cac voi va cua den muon tim mot nay ho chi minh thanh pho tp hcm sai gon'.split())
    words = [word for word in query.split() if word not in ignored]
    phrases = [' '.join(words[i:i + size]) for size in (3, 2) for i in range(len(words) - size + 1)]
    matches = []
    for cinema in cinemas:
        address = normalize_area(cinema['name'] + ' ' + cinema['address'] + ' ' + cinema['city'])
        matched = [phrase for phrase in phrases if re.search(r'\b' + re.escape(phrase) + r'\b', address)]
        if matched:
            matches.append({**cinema, 'matchedArea': max(matched, key=len)})
    explicit_area = bool(matches)
    wants_showtimes = movie_search or (not FIND_CINEMA_RE.fullmatch(query) and re.search(
        r'\b(suat|chieu|xem phim|hom nay|toi nay|ngay mai|gio|lich)\b', query,
    )) or re.search(r'\b(?:\d{1,2}(?::\d{2}|h\d{0,2}|/\d{1,2})|\d{4}-\d{2}-\d{2})\b', text)
    if nearby and location and location.accuracy <= 2000 and not explicit_area:
        ranked = cinemas_by_distance(cinemas, location)
        if wants_showtimes:
            result = nearby_showtimes(query, text, ranked, movie_search)
            if result is not None:
                return result
        else:
            return {'source': 'device location and live cinema directory', 'distanceKnown': True,
                    'kind': 'branch', 'candidates': ranked[:3]}
    if nearby and not matches and (location is None or location.accuracy > 2000):
        return {'distanceKnown': False, 'kind': 'location-unavailable'}
    return {'source': 'live partner cinema addresses', 'allChainsChecked': list(PARTNER_PORTS),
            'candidates': sorted(matches, key=lambda item: item['name'].casefold()),
            'kind': 'area' if explicit_area and not wants_showtimes else 'area-context',
            'distanceKnown': False, 'ordering': 'alphabetical, not nearest first',
            'instruction': 'Use only these verified catalog names and addresses for area suggestions. '
                'Never favor a chain or treat catalog order as distance. The stated district is not a precise origin. '
                'Do not claim closest, kilometers, travel time, or that no other cinema exists. '
                'Ask for a ward, street or landmark to narrow the origin. If no address matches, ask for more location detail. '
                'Do not change the selected chain, branch or booking from this question.'}


def nearby_reply(context):
    if context['kind'] == 'area':
        names = [candidate['name'] for candidate in context['candidates'][:3]]
        return 'Trong khu vực bạn nói có ' + ', '.join(names) + '. Bạn muốn xem suất ở rạp nào?'
    if context['kind'] == 'location-unavailable':
        return ('MiMi chưa lấy được vị trí đủ chính xác. Bạn thử bật quyền Vị trí cho mimi-ai.online '
                'rồi hỏi lại, hoặc cho mình tên phường hay đường gần bạn nhé.')
    if context['kind'] == 'branch':
        if not context['candidates']:
            return 'Mình chưa tìm thấy rạp gần vị trí hiện tại trong danh mục. Bạn muốn tìm ở khu vực nào khác?'
        closest = context['candidates'][0]
        address = f' tại {closest["address"]}' if closest['address'] else ''
        return (f'Rạp gần bạn nhất trong danh mục mình kiểm tra là {closest["name"]}{address}, '
                f'cách khoảng {closest["distanceKm"]:.1f} km theo đường chim bay. Bạn muốn xem suất ở rạp này không?')
    options = [
        f'{candidate["name"]}, cách khoảng {candidate["distanceKm"]:.1f} km, '
        f'có {candidate["showtimes"][0]["title"]} lúc {candidate["showtimes"][0]["time"]}'
        for candidate in context['candidates']
    ]
    if not options:
        return 'Mình chưa xác minh được suất phù hợp gần vị trí hiện tại. Bạn muốn thử giờ khác hay khu vực khác?'
    return ('Mình tìm được các suất gần vị trí hiện tại, tính theo đường chim bay. '
            + '. '.join(options) + '. Bạn muốn chọn rạp nào?')
