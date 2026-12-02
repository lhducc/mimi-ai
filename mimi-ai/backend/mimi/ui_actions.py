"""Catalog-bound UI commands. No transaction, payment or arbitrary DOM access."""
from typing import Annotated, Literal
from pydantic import Field
from .tools import Arguments, CATALOG
from .catalog_entities import resolve_entity


class UpdateUiArgs(Arguments):
    service: Literal['cinema', 'bus', 'highlands']
    origin: str | None = None
    destination: str | None = None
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
    quantity: Annotated[int, Field(ge=0, le=10)] | None = None
    fulfillment: Literal['pickup', 'delivery'] | None = None
    storeId: str | None = None
    size: Literal['S', 'M', 'L'] | None = None
    ice: Literal['Bình thường', 'Ít đá'] | None = None
    sugar: Literal['Bình thường', 'Ít ngọt'] | None = None
    step: Literal['search', 'trips', 'theaters', 'movies', 'times', 'seats', 'menu', 'review'] | None = Field(default=None, description='For bus search results or recommendations use trips, not search. search is only the route/date entry form. For known cinema session use seats. For a prepared drink use menu or review.')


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
        'cinema': {'theater', 'movieId', 'date', 'time', 'count', 'seats', 'suggestedSeats', 'suggestionReason', 'step'},
        'highlands': {'productId', 'quantity', 'fulfillment', 'storeId', 'size', 'ice', 'sugar', 'step'},
    }
    if not patch or set(patch) - allowed[service]: raise ValueError('INVALID_UI_FIELDS')
    steps = {'bus': {'search', 'trips', 'seats', 'review'},
             'cinema': {'theaters', 'movies', 'times', 'seats', 'review'},
             'highlands': {'menu', 'review'}}
    if 'step' in patch and patch['step'] not in steps[service]: raise ValueError('INVALID_UI_STEP')
    for field in ('origin', 'destination'):
        if field in patch: patch[field] = resolve_entity(patch[field], CATALOG['busCities'], field)
    if 'theater' in patch: patch['theater'] = resolve_entity(patch['theater'], CATALOG['theaters'], 'theater')
    if 'movieId' in patch:
        movies = CATALOG['movies']
        if patch['movieId'] not in {m['id'] for m in movies}:
            title = resolve_entity(patch['movieId'], [m['title'] for m in movies], 'movieId')
            patch['movieId'] = next(m['id'] for m in movies if m['title'] == title)
    if 'time' in patch and patch['time'] not in CATALOG['showtimes']: raise ValueError('UNKNOWN_SHOWTIME')
    state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == service else {}
    trip_ids = {t['id'] for t in CATALOG['busTrips']} | set(state.get('availableTripIds', []))
    if 'tripId' in patch and patch['tripId'] not in trip_ids: raise ValueError('UNKNOWN_TRIP')
    if service == 'bus' and patch.get('count', 1) > 4: raise ValueError('INVALID_PASSENGER_COUNT')
    if 'productId' in patch:
        products = CATALOG['products']
        if patch['productId'] not in {p['id'] for p in products}:
            name = resolve_entity(patch['productId'], [p['title'] for p in products], 'productId')
            patch['productId'] = next(p['id'] for p in products if p['title'] == name)
    if ('quantity' in patch) != ('productId' in patch): raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    if ('suggestedSeats' in patch) != ('suggestionReason' in patch): raise ValueError('SUGGESTION_REASON_REQUIRED')
    if any(key in patch for key in ('size', 'ice', 'sugar')) and 'productId' not in patch:
        raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    if 'storeId' in patch and patch['storeId'] not in {s.get('id') for s in state.get('availableStores', [])}:
        raise ValueError('UNKNOWN_STORE')
    return service, patch
