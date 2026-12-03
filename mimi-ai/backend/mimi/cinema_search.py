"""Read-only movie/date search across cinemas, independent of the active UI branch."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import re
from . import partner_cinema as partner
from .catalog_entities import normalized, resolve_entity


def find_showtimes(movie, day, exclude_theater=None):
    date.fromisoformat(day)
    cinemas = partner.live_cinemas()
    movies = partner.live_movies()
    if not cinemas or not movies:
        return {'error': 'PARTNER_UNAVAILABLE', 'date': day, 'matches': [], 'complete': False}
    title = next((m['title'] for m in movies if m['id'] == movie), movie)
    canonical = {normalized(m['title']): m['title'] for m in movies}
    title = resolve_entity(title, sorted(canonical.values()), 'movie')
    # Identical titles across partners have different IDs. Never reuse a chain's ID in another.
    movie_ids = {(m['partner'], m['rawId']): m['id'] for m in movies if normalized(m['title']) == normalized(title)}
    excluded = normalized(exclude_theater or '')
    candidates = [c for c in cinemas if not excluded or excluded not in (normalized(c['id']), normalized(c['name']))]

    def read(cinema):
        slug = cinema['partner']; raw_id = cinema['rawId']
        _, port = partner.PARTNER_PORTS[slug]
        raw = partner._fetch_json(f'showtimes:{slug}:{raw_id}',
            f'http://127.0.0.1:{port}/api/showtimes?cinemaId={raw_id}', ttl=30.0)
        if not isinstance(raw, list):
            return cinema['id'], None
        shows = partner.live_showtimes(slug, raw_id)
        matches = [{**s, 'theater': cinema['name'], 'branchId': cinema['id'], 'movieId': movie_ids[(slug, s['movieRawId'])]}
                   for s in shows if s['date'] == day and not s['soldOut'] and (slug, s['movieRawId']) in movie_ids]
        return cinema['id'], matches

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(read, candidates))
    unavailable = [key for key, shows in results if shows is None]
    matches = sorted([show for _, shows in results if shows for show in shows], key=lambda s: (s['time'], s['theater']))
    return {'movie': title, 'date': day, 'excludedTheater': exclude_theater, 'matches': matches,
            'complete': not unavailable, 'unavailableTheaters': unavailable,
            'checkedTheaters': len(results), 'scope': 'all-partner-cinemas-except-explicit-exclusion',
            'instruction': 'Only these branches have verified remaining showtimes for this movie on this date. '
                'Do not change the requested date or choose a branch with no match. '
                'When complete=false, empty results are not proof no cinema has a showtime. '
                'Suggest these results without changing UI; apply branch/movie/date/time only after user selection.'}


def search_request(text, previous, context, now_day):
    """Keep movie/date stable for 'another cinema' follow-ups; never reuse the current branch as search scope."""
    value = normalized(text)
    if not re.search(r'\b(?:tim|rap khac|rap nao|co chieu|co rap)\b', value):
        return None
    state = context.get('state', {}) if context.get('service') == 'cinema' else {}
    other = bool(re.search(r'\brap khac\b', value))
    # Match a title fragment in the user's text against the full cross-partner directory.
    matches = []
    for movie in partner.live_movies():
        title = normalized(movie['title'])
        stem = re.split(r'[:–-]', movie['title'])[0]
        stem = normalized(stem)
        if title in value or len(stem.split()) >= 2 and re.search(r'\b' + re.escape(stem) + r'\b', value):
            matches.append(movie['title'])
    titles = {normalized(title): title for title in matches}
    if len(titles) > 1:
        return None
    from .request_policy import relative_booking_day
    from datetime import timedelta
    # "Chưa chọn rạp/ghế" withholds mutation, not the date constraint of a read-only search.
    date_text = re.sub(r'\b(?:chua|khong)\s+(?:tu\s+)?chon\s+(?:rap|ghe)\b', '', value)
    relative = relative_booking_day(date_text)
    target = (now_day + timedelta(days=relative)).isoformat() if relative is not None else (previous or {}).get('date')
    explicit = re.search(r'\b(\d{4}-\d{2}-\d{2})\b', text)
    short = re.search(r'\b(\d{1,2})/(\d{1,2})(?:/(\d{4}))?\b', text)
    try:
        if explicit: target = date.fromisoformat(explicit[1]).isoformat()
        elif short: target = date(int(short[3] or now_day.year), int(short[2]), int(short[1])).isoformat()
    except ValueError:
        return None
    movie = next(iter(titles.values())) if titles else (previous or {}).get('movie') if other else None
    if not movie and other and state.get('movieId'):
        movie = next((m['title'] for m in partner.live_movies() if m['id'] == state['movieId']), None)
        target = target or state.get('date')
    if not target or not movie:
        return None
    return {'movie': movie, 'date': target,
            'excludeTheater': (state.get('theater') or state.get('branchId')) if other else None}


def response_errors(text, result):
    day = date.fromisoformat(result['date'])
    errors = []
    for match in re.finditer(r'\b(\d{1,2})/(\d{1,2})(?:/(\d{4}))?\b', text):
        if (int(match[1]), int(match[2]), int(match[3] or day.year)) != (day.day, day.month, day.year):
            errors.append('SEARCH_DATE_MUST_BE_PRESERVED')
    times = {show['time'] for show in result.get('matches', [])}
    if any(time.zfill(5) not in times for time in re.findall(r'\b(?:[01]?\d|2[0-3]):[0-5]\d\b', text)):
        errors.append('SHOWTIME_NOT_IN_CROSS_CINEMA_RESULTS')
    return list(dict.fromkeys(errors))
