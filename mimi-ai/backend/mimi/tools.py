"""Read-only sandbox tools. No booking/payment endpoint is exposed to the LLM."""
from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field
from .business.sandbox import Sandbox
from .business.entities import BusinessError

PARTNER = Sandbox()
# Catalog ownership stays with the partner adapter, also used by business quotes.
CATALOG = PARTNER.catalog


class Arguments(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class CatalogArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']


class SessionArgs(Arguments):
    movieId: str
    theater: str


class SeatsArgs(SessionArgs):
    time: str
    count: Annotated[int, Field(ge=1, le=10)]


class BusArgs(Arguments):
    origin: str
    destination: str
    date: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')]


class SurfaceArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']
    surface: Literal['theaters', 'movies', 'times', 'seats', 'search', 'menu']


MODELS = {'catalog': CatalogArgs, 'cinema_sessions': SessionArgs,
          'cinema_adjacent_seats': SeatsArgs, 'bus_search': BusArgs, 'show_service': SurfaceArgs}
DESCRIPTIONS = {
    'catalog': 'Read the demo catalog. Only these IDs and prices exist; no real transactions.',
    'cinema_sessions': 'Read fixture-only showtimes/seats, without local order claims. Recheck order availability before booking.',
    'cinema_adjacent_seats': 'Suggest adjacent seats from partner fixtures only, without local order claims. Does not reserve or buy them.',
    'bus_search': 'Read demo bus trips for the given date/route. Fixture-only; does not check local order claims or reserve seats.',
    'show_service': 'Suggest a supported service UI surface; does not confirm any transaction.',
}
TOOL_SCHEMAS = [{'type': 'function', 'function': {
    'name': name, 'description': DESCRIPTIONS[name], 'parameters': model.model_json_schema(),
}} for name, model in MODELS.items()]


def sessions(movie_id, theater):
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


def execute_tool(name: str, raw: str):
    if name not in MODELS:
        raise ValueError('Unknown tool')
    if len(raw) > 16000:
        raise ValueError('Tool arguments too large')
    args = MODELS[name].model_validate_json(raw)
    result, ui = {}, None
    if isinstance(args, CatalogArgs):
        result = PARTNER.read(args.service)
    elif isinstance(args, SeatsArgs):
        session = next((s for s in sessions(args.movieId, args.theater) if s['time'] == args.time), None)
        if session is None:
            raise ValueError('Unknown showtime')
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
        result = {'sessions': sessions(args.movieId, args.theater)}
    elif isinstance(args, BusArgs):
        datetime.strptime(args.date, '%Y-%m-%d')
        if args.origin not in CATALOG['busCities'] or args.destination not in CATALOG['busCities'] or args.origin == args.destination:
            raise ValueError('Invalid route')
        trips = []
        if args.origin == CATALOG['busCities'][0] and args.destination in ('Đà Lạt', 'Vũng Tàu'):
            for trip in CATALOG['busTrips']:
                trips.append(PARTNER.bus_trip(args.origin, args.destination, trip['id']))
        result = {'trips': trips, 'date': args.date}
    elif isinstance(args, SurfaceArgs):
        allowed = {'cinema': ('theaters', 'movies', 'times', 'seats'), 'bus': ('search',), 'highlands': ('menu',)}
        if args.surface not in allowed[args.service]:
            raise ValueError('Unsupported surface')
        ui = {'catalogVersion': CATALOG['version'], 'service': args.service, 'surface': args.surface}
        result = {'proposed': ui}
    if isinstance(args, (SessionArgs, BusArgs)):
        result['availabilityScope'] = 'fixture-only'
        result['reservationChecked'] = False
    return {'demo': True, 'catalogVersion': CATALOG['version'], **result}, ui
