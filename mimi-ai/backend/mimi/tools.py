"""Read-only sandbox tools. No booking/payment endpoint is exposed to the LLM."""
from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field
from .business.sandbox import Sandbox
from .business.entities import BusinessError
from .catalog_entities import resolve_entity
from .seat_suggestions import suggest_seats
from .cinema_search import find_showtimes
from .bus_seats import lookup_seat
from .partner_cinema import live_cinema_summary, live_cinemas, live_movies, live_seats, live_showtimes, parse_partner_id, live_enabled
from .partner_services import PARTNERS, service_catalog, live_services_enabled, MAX_BUS_PASSENGERS

PARTNER = Sandbox()
# Catalog ownership stays with the partner adapter, also used by business quotes.
CATALOG = PARTNER.catalog
# MiMi service availability, separate from partner-owned menus/catalogs.
SERVICE_STATUS = {'jollibee': {'name': 'Jollibee', 'category': 'gà rán/đồ ăn',
                             'status': 'developing', 'canOrder': False}}


class Arguments(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class CatalogArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']


class HighlandsProductArgs(Arguments):
    productId: Annotated[str, Field(min_length=1, max_length=100)]


class SessionArgs(Arguments):
    movieId: str
    theater: str


class CinemaSearchArgs(Arguments):
    movie: str
    date: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')]
    excludeTheater: str | None = None


class BusSeatArgs(Arguments):
    label: Annotated[str, Field(min_length=1, max_length=20)]
    deck: str | None = None
    row: Annotated[int, Field(ge=1, le=100)] | None = None


class CalendarArgs(Arguments):
    movieId: str
    dates: Annotated[list[Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')]], Field(min_length=1, max_length=7)]


class SeatsArgs(SessionArgs):
    time: str
    count: Annotated[int, Field(ge=1, le=10)]


class BusArgs(Arguments):
    origin: str
    destination: str
    date: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')]
    count: Annotated[int, Field(ge=1, le=MAX_BUS_PASSENGERS)] = 1


class SurfaceArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']
    surface: Literal['theaters', 'movies', 'times', 'seats', 'search', 'trips', 'stops', 'receive', 'menu', 'review']


MODELS = {'cinema_find_showtimes': CinemaSearchArgs, 'bus_lookup_seat': BusSeatArgs, 'catalog': CatalogArgs, 'highlands_product': HighlandsProductArgs, 'cinema_sessions': SessionArgs, 'cinema_schedule': CalendarArgs,
          'cinema_adjacent_seats': SeatsArgs, 'bus_search': BusArgs, 'show_service': SurfaceArgs}
DESCRIPTIONS = {
    'cinema_find_showtimes': 'Search ALL partner cinemas for a movie title or movie ID on one exact Vietnam date, independent of the current branch/chain. Use for find a cinema showing this movie today and another cinema follow-ups; preserve movie/date. Returns only verified bookable sessions with correct cross-chain movie IDs. Does not select or reserve.',
    'bus_lookup_seat': 'Resolve a seat number/code using the currently selected trip inventory. deck is an exact label from seatDecks (e.g. Tầng dưới/Tầng trên), not an assumed A/B prefix. Use for seat number 2 / A2 / lower deck. Ambiguity must be clarified, not guessed. Read only; select returned exact IDs via update_ui after user requests.',
    'highlands_product': 'Read exact sizes and option_groups for a Highlands product ID. Call before customizing ice, sugar or toppings. Use only available option IDs; some products have no ice/sugar options.',
    'cinema_schedule': 'Read date-specific showtimes from the current cinema UI calendar for the selected branch. Query all candidate dates together (up to 7); filter returned times by the user preference. Does not select a date/time or reserve seats. Prefer this over cinema_sessions when dates matter.',
    'catalog': 'Read the demo catalog. For what movies are available/now showing, list cinema movies first; no movie or theater is needed. Only these IDs and prices exist; no real transactions.',
    'cinema_sessions': 'Read showtimes for one known movie and theater, not the list of available movies. Use catalog for movie discovery. Fixture-only, without local order claims. Recheck availability before booking.',
    'cinema_adjacent_seats': 'Suggest adjacent seats from partner fixtures only, without local order claims. Does not reserve or buy them.',
    'bus_search': 'Read FUTA sandbox trips for the exact route/date and passenger count (1–5). Does not select a trip, hold seats, create a booking or pay. Use IDs and prices returned by the partner or current UI only.',
    'show_service': 'Suggest a supported service UI surface; does not confirm any transaction.',
}
TOOL_SCHEMAS = [{'type': 'function', 'function': {
    'name': name, 'description': DESCRIPTIONS[name], 'parameters': model.model_json_schema(),
}} for name, model in MODELS.items()]


def _find_live_cinema_and_movie(movie_id: str, theater: str):
    cinemas = live_cinemas()
    if not cinemas:
        return None, None
    cinema = next((c for c in cinemas if c['id'] == theater or c['name'] == theater), None)
    if cinema is None:
        try:
            matched_name = resolve_entity(theater, [c['name'] for c in cinemas], 'theater')
            cinema = next((c for c in cinemas if c['name'] == matched_name), None)
        except Exception:
            cinema = None
    if cinema is None:
        return None, None
    movies = live_movies(cinema['partner'])
    parsed_movie = parse_partner_id(movie_id)
    movie = None
    if parsed_movie and parsed_movie[0] == cinema['partner']:
        movie = next((m for m in movies if m['rawId'] == parsed_movie[1]), None)
    if movie is None:
        movie = next((m for m in movies if m['id'] == movie_id), None)
    if movie is None and movies:
        try:
            title = resolve_entity(movie_id, [m['title'] for m in movies], 'movieId')
            movie = next((m for m in movies if m['title'] == title), None)
        except Exception:
            movie = None
    return cinema, movie


def sessions(movie_id, theater):
    live_cinema, live_movie = _find_live_cinema_and_movie(movie_id, theater)
    if live_cinema and live_movie:
        items = live_showtimes(live_cinema['partner'], live_cinema['rawId'], live_movie['rawId'])
        return [
            {
                'id': st['id'],
                'rawId': st['rawId'],
                'partner': st['partner'],
                'date': st['date'],
                'time': st['time'],
                'format': st['format'],
                'room': st['room'],
                'available': st['available'],
                'soldOut': st['soldOut'],
                'minPrice': st['minPrice'],
            }
            for st in items[:25]
        ]
    theater = resolve_entity(theater, CATALOG['theaters'], 'theater')
    if movie_id not in {m['id'] for m in CATALOG['movies']} or theater not in CATALOG['theaters']:
        raise ValueError('Unknown movie or theater')
    result = []
    for time in CATALOG['showtimes']:
        try:
            _, reserved = PARTNER.cinema_session(movie_id, theater, time)
        except BusinessError as exc:
            if exc.code == 'UNKNOWN_SESSION':
                continue
            raise
        result.append({'time': time, 'reserved': sorted(reserved),
                       'available': len(CATALOG['seatRows']) * 10 - len(reserved)})
    return result


def cinema_catalog(ui_context=None):
    """One authoritative cinema catalog for prompts and tools; no live-to-fixture fallback."""
    if not live_enabled():
        return PARTNER.read('cinema')
    state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'cinema' else {}
    parsed = parse_partner_id(state.get('branchId'))
    live = live_cinema_summary(parsed[0] if parsed else None)
    visible = [m for m in state.get('availableMovies', [])
               if isinstance(m, dict) and parse_partner_id(m.get('id')) and m.get('status', 'NOW_SHOWING') == 'NOW_SHOWING']
    if visible:
        live = {**(live or {}), 'movies': visible, 'totalMovies': len(visible)}
    if live is None:
        return {'movies': [], 'theaters': [], 'livePartnerCatalog': True,
                'error': 'PARTNER_UNAVAILABLE', 'availabilityScope': 'partner-sandbox',
                'instruction': 'Cinema sandbox is unavailable. Do not substitute legacy titles or invent movies; ask the user to retry.'}
    return {**live, 'livePartnerCatalog': True, 'availabilityScope': 'partner-sandbox'}


def execute_tool(name: str, raw: str, ui_context=None):
    if name not in MODELS:
        raise ValueError('Unknown tool')
    if len(raw) > 16000:
        raise ValueError('Tool arguments too large')
    args = MODELS[name].model_validate_json(raw)
    result, ui = {}, None
    if isinstance(args, CatalogArgs):
        result = cinema_catalog(ui_context) if args.service == 'cinema' else service_catalog(args.service, ui_context) if live_services_enabled() else PARTNER.read(args.service)
    elif isinstance(args, CinemaSearchArgs):
        result = find_showtimes(args.movie, args.date, args.excludeTheater)
    elif isinstance(args, BusSeatArgs):
        result = lookup_seat(ui_context or {}, args.label, args.deck, args.row)
    elif isinstance(args, HighlandsProductArgs):
        if not live_services_enabled():
            raise ValueError('LIVE_PARTNER_REQUIRED')
        result = PARTNERS.request('highlands', 'GET', '/api/v1/beverage/products/' + PARTNERS.identifier(args.productId))
    elif isinstance(args, CalendarArgs):
        for date in args.dates:
            datetime.strptime(date, '%Y-%m-%d')
        state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'cinema' else {}
        calendar = next((movie for movie in state.get('showtimeCalendar', [])
                         if movie.get('movieId') == args.movieId), None)
        if not state.get('branchId') or calendar is None:
            result = {'error': 'CINEMA_CALENDAR_REQUIRED', 'instruction': 'Open cinema and select the requested branch/movie before querying its calendar. Do not invent dates or times.'}
        else:
            days = {day['date']: day['times'] for day in calendar['days']}
            result = {'theater': state.get('theater'), 'movieId': args.movieId,
                      'days': [{'date': date, 'times': days[date]} for date in dict.fromkeys(args.dates) if date in days],
                      'unknownDates': [date for date in dict.fromkeys(args.dates) if date not in days],
                      'availabilityScope': 'current-ui-calendar', 'reservationChecked': False}
    elif isinstance(args, SeatsArgs):
        state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'cinema' else {}
        if state.get('branchId') and not state.get('seatInventory'):
            return {'error': 'SELECT_SHOWTIME_FIRST', 'instruction': 'Use update_ui to select the showtime explicitly requested by the user, then query the active UI seat inventory. Do not suggest seats from the legacy catalog.'}, None
        if state.get('seatInventory'):
            if (state.get('movieId'), state.get('theater'), state.get('time')) != (args.movieId, args.theater, args.time):
                raise ValueError('ACTIVE_SESSION_MISMATCH')
            seats = suggest_seats(state['seatInventory'], args.count)
            return {'demo': True, 'catalogVersion': CATALOG['version'], 'seats': seats,
                    'reason': 'Ghế liền nhau, ưu tiên vùng giữa phòng và giữa hàng.',
                    'availabilityScope': 'current-ui-inventory', 'reserved': False,
                    'reservationChecked': False}, None
        session = next((s for s in sessions(args.movieId, args.theater) if s['time'] == args.time), None)
        if session is None:
            raise ValueError('Unknown showtime')
        if session.get('partner') and session.get('rawId'):
            all_seats = live_seats(session['partner'], session['rawId'])
            by_row: dict[str, list[dict]] = {}
            for s in all_seats:
                by_row.setdefault(s['row'], []).append(s)
            candidates = []
            rows_sorted = sorted(by_row.keys())
            mid_row = len(rows_sorted) / 2
            for r_idx, row in enumerate(rows_sorted):
                row_seats = sorted(by_row[row], key=lambda x: x['number'])
                for i in range(0, len(row_seats) - args.count + 1):
                    chunk = row_seats[i:i + args.count]
                    if all(not x['occupied'] for x in chunk) and all(
                        chunk[j + 1]['number'] == chunk[j]['number'] + 1 for j in range(len(chunk) - 1)
                    ):
                        score = abs(r_idx - mid_row) * 2 + abs(chunk[0]['number'] - 5)
                        candidates.append((score, [x['id'] for x in chunk], chunk[0]['price']))
            candidates.sort(key=lambda c: c[0])
            result = {
                'seats': candidates[0][1] if candidates else [],
                'reserved': False,
                'unitPrice': candidates[0][2] if candidates else session.get('minPrice', 75000),
            }
        else:
            reserved = set(session['reserved'])
            candidates = []
            for index, row in enumerate(CATALOG['seatRows']):
                for start in range(1, 12 - args.count):
                    seats = [f'{row}{n}' for n in range(start, start + args.count)]
                    if not reserved.intersection(seats):
                        score = abs(index - 3) * 2 + abs(start + (args.count - 1) / 2 - 5.5)
                        candidates.append((score, seats))
            candidates.sort(key=lambda c: c[0])
            result = {'seats': candidates[0][1] if candidates else [], 'reserved': False,
                      'unitPrice': CATALOG['seatPrice']}
    elif isinstance(args, SessionArgs):
        state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'cinema' else {}
        if state.get('movieId') == args.movieId and state.get('theater') == args.theater and 'sessions' in state:
            return {'demo': True, 'catalogVersion': CATALOG['version'], 'sessions': state['sessions'],
                    'date': state.get('date'), 'availabilityScope': 'current-ui-calendar', 'reservationChecked': False}, None
        result = {'sessions': sessions(args.movieId, args.theater)}
    elif isinstance(args, BusArgs):
        if live_services_enabled():
            cities = PARTNERS.cities()
            args.origin = resolve_entity(args.origin, cities, 'origin')
            args.destination = resolve_entity(args.destination, cities, 'destination')
            datetime.strptime(args.date, '%Y-%m-%d')
            state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'bus' else {}
            if (state.get('origin'), state.get('destination'), state.get('date'), state.get('count')) == (args.origin, args.destination, args.date, args.count) and state.get('source') == 'partner-sandbox' and state.get('tripsLoaded'):
                trips = state.get('availableTrips', [])
            else:
                trips = [{'id': t['id'], 'time': t['depart_local'], 'arrival': t['arrive_local'],
                          'duration': t['duration_minutes'] / 60, 'type': t['bus_type']['name'],
                          'price': t['price'], 'available': t['seats_available']} for t in PARTNERS.trips(args.origin, args.destination, args.date, args.count)]
            return {'demo': True, 'catalogVersion': CATALOG['version'], 'trips': trips, 'date': args.date,
                    'count': args.count, 'availabilityScope': 'partner-sandbox', 'reservationChecked': False}, None
        args.origin = resolve_entity(args.origin, CATALOG['busCities'], 'origin')
        args.destination = resolve_entity(args.destination, CATALOG['busCities'], 'destination')
        datetime.strptime(args.date, '%Y-%m-%d')
        if args.origin not in CATALOG['busCities'] or args.destination not in CATALOG['busCities'] or args.origin == args.destination:
            raise ValueError('Invalid route')
        state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'bus' else {}
        if (state.get('origin'), state.get('destination'), state.get('date')) == (args.origin, args.destination, args.date) and 'availableTrips' in state:
            return {'demo': True, 'catalogVersion': CATALOG['version'], 'trips': state['availableTrips'],
                    'date': args.date, 'availabilityScope': 'current-ui', 'reservationChecked': False}, None
        trips = []
        bus_state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'bus' else {}
        if bus_state.get('availableTrips') and (bus_state.get('origin'), bus_state.get('destination'), bus_state.get('date')) == (args.origin, args.destination, args.date):
            # The open bus screen already lists this search; answer from what the user sees.
            trips = [{k: t[k] for k in ('id', 'time', 'type', 'price') if k in t} for t in bus_state['availableTrips']]
        elif args.origin == CATALOG['busCities'][0] and args.destination in ('Đà Lạt', 'Vũng Tàu'):
            for trip in CATALOG['busTrips']:
                trips.append(PARTNER.bus_trip(args.origin, args.destination, trip['id']))
        result = {'trips': trips, 'date': args.date}
    elif isinstance(args, SurfaceArgs):
        allowed = {'cinema': ('theaters', 'movies', 'times', 'seats', 'review'), 'bus': ('search', 'trips', 'seats', 'stops', 'review'), 'highlands': ('receive', 'menu', 'review')}
        if args.surface not in allowed[args.service]:
            raise ValueError('Unsupported surface')
        ui = {'catalogVersion': CATALOG['version'], 'service': args.service, 'surface': args.surface}
        result = {'proposed': ui}
    if isinstance(args, (SessionArgs, BusArgs)):
        result['availabilityScope'] = 'partner-sandbox' if any(item.get('partner') for item in result.get('sessions', [])) else 'fixture-only'
        result['reservationChecked'] = False
    return {'demo': True, 'catalogVersion': CATALOG['version'], **result}, ui
