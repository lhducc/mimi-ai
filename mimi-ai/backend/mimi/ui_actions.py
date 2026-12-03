"""Catalog-bound UI commands. No transaction, payment or arbitrary DOM access."""
import re
from typing import Annotated, Literal
from pydantic import Field
from .tools import Arguments, CATALOG
from .catalog_entities import resolve_entity
from .partner_cinema import live_cinemas, live_movies, parse_partner_id
from .partner_services import service_catalog, live_services_enabled, MAX_BUS_PASSENGERS


class UpdateUiArgs(Arguments):
    comparisonScope: Literal['day', 'week'] | None = Field(default=None, description='Cinema comparison range: week compares all seven available calendar days and highlights ALL tied best dates/showtimes. Use for trong tuần/cả tuần; omit focusDate/focusTime for week. day uses focusDate. Never changes selected booking.')
    service: Literal['cinema', 'bus', 'highlands']
    contextView: Literal['schedule', 'price', 'availability', 'adjacent', 'endTime', 'seats', 'clear'] | None = Field(default=None, description='Cinema presentation only: highlight matching dates/showtimes and expose trusted inline facts. Does not select a date/time/seat. seats creates up to three numbered adjacent-seat options from active inventory. clear removes presentation.')
    afterTime: Annotated[str, Field(pattern=r'^(?:[01]\d|2[0-3]):[0-5]\d$')] | None = None
    endBefore: Annotated[str, Field(pattern=r'^(?:[01]\d|2[0-3]):[0-5]\d$')] | None = Field(default=None, description='Movie must END by this time on the same day. Not arrival home; travel time is unknown.')
    focusDate: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$')] | None = Field(default=None, description='Highlight/restrict comparison to this day without changing the selected date. Use for tomorrow availability questions.')
    focusTime: Annotated[str, Field(pattern=r'^(?:[01]\d|2[0-3]):[0-5]\d$')] | None = Field(default=None, description='Visually refer to this currently visible showtime without selecting it.')
    partySize: Annotated[int, Field(ge=1, le=8)] | None = None
    seatPreference: Literal['couple', 'adjacent'] | None = Field(default=None, description='For seat suggestions only. Prefer an actual two-capacity couple seat when the user is going with a romantic partner; adjacent requests individual seats.')
    seatKind: Literal['vip', 'standard', 'any'] | None = Field(default=None, description='Filter seat suggestions by the requested real inventory kind. Do not silently substitute a different kind.')
    seatSide: Literal['left', 'right', 'center', 'any'] | None = Field(default=None, description='Requested side of the displayed seat map facing the screen. Left/right filters out the opposite half, not merely a ranking hint.')
    optionIndex: Annotated[int, Field(ge=1, le=3)] | None = Field(default=None, description='Select one of the current cinemaContext.options only after the user explicitly chooses that numbered option. Never infer selection from a recommendation question.')
    partnerView: Literal['price', 'duration', 'arrival', 'seats', 'sizes', 'cart', 'clear'] | None = Field(default=None, description='Read-only Highlands/FUTA presentation. Compare/highlight only; never combines with booking selections. For bus seats, compute numbered suggestions from active inventory without selecting/holding.')
    departAfter: Annotated[str, Field(pattern=r'^(?:[01]\d|2[0-3]):[0-5]\d$')] | None = None
    arriveBefore: Annotated[str, Field(pattern=r'^(?:[01]\d|2[0-3]):[0-5]\d$')] | None = None
    maxPrice: Annotated[int, Field(ge=0, le=100000000)] | None = None
    referenceIndex: Annotated[int, Field(ge=1, le=100)] | None = Field(default=None, description='Explicitly select a numbered bus trip from current visibleTrips. Not authorization to choose seats.')
    seatOptionIndex: Annotated[int, Field(ge=1, le=3)] | None = Field(default=None, description='Accept a current numbered bus seat suggestion only after explicit user selection; never reserves or creates a booking.')
    lineIndex: Annotated[int, Field(ge=1, le=20)] | None = Field(default=None, description='Target one current numbered Highlands cart line. Preserve other lines and quantity unless explicitly changed.')
    unitIndex: Annotated[int, Field(ge=1, le=400)] | None = Field(default=None, description='Target ONE numbered cup (ly), using firstUnit/lastUnit of the current cart lines. Split a multi-quantity line; preserve other cups. Use lineIndex for an entire row. Do not send both. Quantity may be omitted, 1, or 0 to remove only that cup.')
    focusProductId: Annotated[str, Field(max_length=100)] | None = None
    origin: str | None = None
    destination: str | None = None
    pickup: Annotated[str, Field(max_length=100)] | None = None
    dropoff: Annotated[str, Field(max_length=100)] | None = None
    date: Annotated[str, Field(pattern=r'^\d{4}-\d{2}-\d{2}$', description='The date explicitly requested, including relative dates resolved using current Vietnam date. Include it when user specifies a day; do not preserve default UI today for a tomorrow request.')] | None = None
    count: Annotated[int, Field(ge=1, le=10)] | None = None
    theater: str | None = None
    movieId: str | None = None
    time: str | None = Field(default=None, description='A showtime the user explicitly selected, or asked you to choose. Availability such as after 20:00 only authorizes suggestions, not selecting a time.')
    tripId: str | None = None
    seats: Annotated[list[str], Field(max_length=10)] | None = None
    suggestedSeats: Annotated[list[str], Field(min_length=1, max_length=10)] | None = None
    suggestionReason: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    productId: str | None = None
    quantity: Annotated[int, Field(ge=0, le=20)] | None = None
    fulfillment: Literal['pickup', 'delivery'] | None = None
    storeId: str | None = None
    size: Annotated[str, Field(min_length=1, max_length=8)] | None = None
    ice: Annotated[str, Field(max_length=64)] | None = None
    sugar: Annotated[str, Field(max_length=64)] | None = None
    options: Annotated[list[Annotated[str, Field(min_length=1, max_length=100)]], Field(max_length=10)] | None = Field(default=None, description='Highlands option IDs from the selected product option groups; never invent options. Replaces options for that item.')
    step: Literal['search', 'trips', 'stops', 'receive', 'theaters', 'movies', 'times', 'seats', 'menu', 'review'] | None = Field(default=None, description='For bus results use trips. Highlands receive chooses store/fulfillment. Never skip prerequisites; review is not transaction confirmation.')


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
        'bus': {'origin', 'destination', 'date', 'count', 'tripId', 'seats', 'pickup', 'dropoff', 'step', 'partnerView', 'departAfter', 'arriveBefore', 'maxPrice', 'referenceIndex', 'seatOptionIndex'},
        'cinema': {'theater', 'movieId', 'date', 'time', 'count', 'seats', 'suggestedSeats', 'suggestionReason', 'step', 'contextView', 'comparisonScope', 'afterTime', 'endBefore', 'focusDate', 'focusTime', 'partySize', 'seatPreference', 'seatKind', 'seatSide', 'optionIndex'},
        'highlands': {'productId', 'quantity', 'fulfillment', 'storeId', 'size', 'ice', 'sugar', 'options', 'step', 'partnerView', 'focusProductId', 'lineIndex', 'unitIndex'},
    }
    if not patch or set(patch) - allowed[service]: raise ValueError('INVALID_UI_FIELDS')
    if any(key in patch for key in ('seatKind', 'seatSide')) and patch.get('contextView') != 'seats':
        raise ValueError('SEAT_CONSTRAINTS_REQUIRE_SEAT_OPTIONS')
    if 'seatPreference' in patch and (patch.get('contextView') != 'seats' or patch.get('partySize') != 2):
        raise ValueError('SEAT_PREFERENCE_REQUIRES_TWO_PERSON_OPTIONS')
    if any(key in patch for key in ('comparisonScope', 'afterTime', 'endBefore', 'focusDate', 'focusTime', 'partySize')) and 'contextView' not in patch:
        raise ValueError('CONTEXT_VIEW_REQUIRED')
    if 'optionIndex' in patch and any(key in patch for key in ('seats', 'suggestedSeats', 'contextView', 'theater', 'movieId', 'date', 'time')):
        raise ValueError('OPTION_SELECTION_ONLY')
    steps = {'bus': {'search', 'trips', 'seats', 'stops', 'review'},
             'cinema': {'theaters', 'movies', 'times', 'seats', 'review'},
             'highlands': {'receive', 'menu', 'review'}}
    if 'step' in patch and patch['step'] not in steps[service]: raise ValueError('INVALID_UI_STEP')
    for field in ('origin', 'destination'):
        if field in patch:
            cities = service_catalog('bus').get('busCities', []) if live_services_enabled() else CATALOG['busCities']
            patch[field] = resolve_entity(patch[field], cities, field)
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
        movies = [*live_movie_list, *ui_state.get('availableMovies', []), *CATALOG['movies']]
        if patch['movieId'] not in {m['id'] for m in movies}:
            title = resolve_entity(patch['movieId'], [m['title'] for m in movies], 'movieId')
            patch['movieId'] = next(m['id'] for m in movies if m['title'] == title)
    if 'time' in patch:
        ui_times = {s.get('time') for s in ui_state.get('sessions', []) if isinstance(s, dict) and s.get('time')}
        if live_branch_list or ui_times:
            if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', patch['time']):
                raise ValueError('UNKNOWN_SHOWTIME')
        elif patch['time'] not in CATALOG['showtimes']:
            raise ValueError('UNKNOWN_SHOWTIME')
    state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == service else {}
    trip_ids = (set() if live_services_enabled() else {t['id'] for t in CATALOG['busTrips']}) | set(state.get('availableTripIds', []))
    if 'tripId' in patch and patch['tripId'] not in trip_ids: raise ValueError('UNKNOWN_TRIP')
    if service == 'bus' and patch.get('count', 1) > MAX_BUS_PASSENGERS: raise ValueError('INVALID_PASSENGER_COUNT')
    if 'productId' in patch:
        products = service_catalog('highlands', ui_context).get('products', []) if live_services_enabled() else CATALOG['products']
        if patch['productId'] not in {p['id'] for p in products}:
            name = resolve_entity(patch['productId'], [p['title'] for p in products], 'productId')
            patch['productId'] = next(p['id'] for p in products if p['title'] == name)
    if service == 'highlands':
        target = 'productId' in patch or 'lineIndex' in patch or 'unitIndex' in patch
        if ('quantity' in patch and not target) or ('productId' in patch and 'quantity' not in patch and 'lineIndex' not in patch and 'unitIndex' not in patch):
            raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    if ('suggestedSeats' in patch) != ('suggestionReason' in patch): raise ValueError('SUGGESTION_REASON_REQUIRED')
    if any(key in patch for key in ('size', 'ice', 'sugar', 'options')) and 'productId' not in patch and 'lineIndex' not in patch and 'unitIndex' not in patch:
        raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    if 'storeId' in patch:
        stores = service_catalog('highlands', ui_context).get('stores', []) if live_services_enabled() else state.get('availableStores', [])
        if patch['storeId'] not in {s.get('id') for s in stores}:
            raise ValueError('UNKNOWN_STORE')
    if any(k in patch for k in ('departAfter', 'arriveBefore', 'maxPrice', 'focusProductId')) and 'partnerView' not in patch:
        raise ValueError('PARTNER_VIEW_REQUIRED')
    if 'partnerView' in patch:
        valid = {'bus': {'price', 'duration', 'arrival', 'seats', 'clear'}, 'highlands': {'sizes', 'cart', 'clear'}}
        if patch['partnerView'] not in valid.get(service, set()): raise ValueError('INVALID_PARTNER_VIEW')
        if set(patch) - {'partnerView', 'departAfter', 'arriveBefore', 'maxPrice', 'focusProductId', 'lineIndex'}:
            raise ValueError('PRESENTATION_ONLY')
    if 'unitIndex' in patch and ('lineIndex' in patch or patch.get('quantity', 1) not in (0, 1)):
        raise ValueError('INVALID_UNIT_QUANTITY')
    if 'referenceIndex' in patch and any(k in patch for k in ('tripId','origin','destination','date','count','seats','seatOptionIndex')):
        raise ValueError('REFERENCE_SELECTION_ONLY')
    if 'seatOptionIndex' in patch and set(patch) != {'seatOptionIndex'}:
        raise ValueError('SEAT_OPTION_SELECTION_ONLY')
    return service, patch
