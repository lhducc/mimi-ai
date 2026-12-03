"""Catalog-bound UI commands. No transaction, payment or arbitrary DOM access."""
import re
from typing import Annotated, Literal
from pydantic import Field
from .tools import Arguments, CATALOG
from .catalog_entities import resolve_entity
from .partner_cinema import live_cinemas, live_movies, parse_partner_id

TIME_RE = re.compile(r'^\d{2}:\d{2}$')


class UpdateUiArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']
    origin: str | None = None
    destination: str | None = None
    date: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')] | None = None
    count: Annotated[int, Field(ge=1, le=10)] | None = None
    theater: str | None = None
    movieId: str | None = None
    time: str | None = Field(default=None, description='A showtime the user explicitly selected, or asked you to choose. Availability such as after 20:00 only authorizes suggestions, not selecting a time.')
    tripId: str | None = None
    seats: Annotated[list[str], Field(max_length=10)] | None = None
    productId: str | None = None
    quantity: Annotated[int, Field(ge=0, le=10)] | None = None
    fulfillment: Literal['pickup', 'delivery'] | None = None
    step: Literal['search', 'trips', 'theaters', 'movies', 'times', 'seats', 'menu', 'review'] | None = Field(default=None, description="For bus, 'review' opens the pickup/drop-off step (after seats are chosen).")


UI_TOOL = {'type': 'function', 'function': {
    'name': 'update_ui',
    'description': 'Update the active Calling UI draft, select catalog items, search trips or open review. Partial fields preserve other choices. Wait for applied result before claiming success. Never creates an order or payment. Use show_service first when the service is not open. Date YYYY-MM-DD; IDs from catalog/UI context.',
    'parameters': UpdateUiArgs.model_json_schema(),
}}


def validate_action(raw, ui_context=None):
    args = UpdateUiArgs.model_validate_json(raw)
    patch = args.model_dump(exclude_none=True)
    service = patch.pop('service')
    allowed = {
        'bus': {'origin', 'destination', 'date', 'count', 'tripId', 'seats', 'step'},
        'cinema': {'theater', 'movieId', 'date', 'time', 'count', 'seats', 'step'},
        'highlands': {'productId', 'quantity', 'fulfillment', 'step'},
    }
    if not patch or set(patch) - allowed[service]: raise ValueError('INVALID_UI_FIELDS')
    steps = {'bus': {'search', 'trips', 'seats', 'review'},
             'cinema': {'theaters', 'movies', 'times', 'seats', 'review'},
             'highlands': {'menu', 'review'}}
    if 'step' in patch and patch['step'] not in steps[service]: raise ValueError('INVALID_UI_STEP')
    for field in ('origin', 'destination'):
        if field in patch: patch[field] = resolve_entity(patch[field], CATALOG['busCities'], field)
    live_branch_list = live_cinemas() if service == 'cinema' else []
    ui_state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'cinema' else {}
    if 'theater' in patch:
        theater_choices = list(dict.fromkeys([
            *[c['name'] for c in live_branch_list],
            *[b['name'] for b in ui_state.get('availableBranches', []) if isinstance(b, dict) and b.get('name')],
            *CATALOG['theaters'],
        ]))
        patch['theater'] = resolve_entity(patch['theater'], theater_choices, 'theater')
    if 'movieId' in patch:
        active_partner = None
        if 'theater' in patch:
            matched_c = next((c for c in live_branch_list if c['name'] == patch['theater']), None)
            active_partner = matched_c['partner'] if matched_c else None
        if not active_partner:
            parsed_branch = parse_partner_id(ui_state.get('branchId'))
            active_partner = parsed_branch[0] if parsed_branch else None
        live_movie_list = live_movies(active_partner) if live_branch_list else []
        movies = [*live_movie_list, *CATALOG['movies']]
        if patch['movieId'] not in {m['id'] for m in movies}:
            title = resolve_entity(patch['movieId'], [m['title'] for m in movies], 'movieId')
            patch['movieId'] = next(m['id'] for m in movies if m['title'] == title)
    if 'time' in patch:
        ui_times = {s.get('time') for s in ui_state.get('sessions', []) if isinstance(s, dict) and s.get('time')}
        if live_branch_list or ui_times:
            if not TIME_RE.match(patch['time']):
                raise ValueError('UNKNOWN_SHOWTIME')
        elif patch['time'] not in CATALOG['showtimes']:
            raise ValueError('UNKNOWN_SHOWTIME')
    if 'tripId' in patch:
        # The open bus screen lists its own trips; accept those ids as well as the fixture catalog.
        bus_state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'bus' else {}
        ui_trips = {t for t in bus_state.get('availableTripIds', []) if isinstance(t, str)}
        known = ui_trips if 'availableTripIds' in bus_state else {t['id'] for t in CATALOG['busTrips']}
        if patch['tripId'] not in known: raise ValueError('UNKNOWN_TRIP')
    if service == 'bus' and patch.get('count', 1) > 4: raise ValueError('INVALID_PASSENGER_COUNT')
    if 'productId' in patch:
        products = CATALOG['products']
        if patch['productId'] not in {p['id'] for p in products}:
            name = resolve_entity(patch['productId'], [p['title'] for p in products], 'productId')
            patch['productId'] = next(p['id'] for p in products if p['title'] == name)
    if ('quantity' in patch) != ('productId' in patch): raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    return service, patch
