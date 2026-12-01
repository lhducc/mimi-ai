"""Catalog-bound UI commands. No transaction, payment or arbitrary DOM access."""
from typing import Annotated, Literal
from pydantic import Field
from .tools import Arguments, CATALOG
from .catalog_entities import resolve_entity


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
    step: Literal['search', 'trips', 'theaters', 'movies', 'times', 'seats', 'menu', 'review'] | None = None


UI_TOOL = {'type': 'function', 'function': {
    'name': 'update_ui',
    'description': 'Update the active Calling UI draft, select catalog items, search trips or open review. Partial fields preserve other choices. Wait for applied result before claiming success. Never creates an order or payment. Use show_service first when the service is not open. Date YYYY-MM-DD; IDs from catalog/UI context.',
    'parameters': UpdateUiArgs.model_json_schema(),
}}


def validate_action(raw):
    args = UpdateUiArgs.model_validate_json(raw)
    patch = args.model_dump(exclude_none=True)
    service = patch.pop('service')
    allowed = {
        'bus': {'origin', 'destination', 'date', 'count', 'tripId', 'seats', 'step'},
        'cinema': {'theater', 'movieId', 'time', 'count', 'seats', 'step'},
        'highlands': {'productId', 'quantity', 'fulfillment', 'step'},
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
    if 'tripId' in patch and patch['tripId'] not in {t['id'] for t in CATALOG['busTrips']}: raise ValueError('UNKNOWN_TRIP')
    if service == 'bus' and patch.get('count', 1) > 4: raise ValueError('INVALID_PASSENGER_COUNT')
    if 'productId' in patch:
        products = CATALOG['products']
        if patch['productId'] not in {p['id'] for p in products}:
            name = resolve_entity(patch['productId'], [p['title'] for p in products], 'productId')
            patch['productId'] = next(p['id'] for p in products if p['title'] == name)
    if ('quantity' in patch) != ('productId' in patch): raise ValueError('PRODUCT_QUANTITY_REQUIRED')
    return service, patch
