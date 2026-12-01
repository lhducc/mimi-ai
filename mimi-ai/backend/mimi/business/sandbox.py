"""Read-only partner fixtures + local quotes. No real booking or payment.

Replace this adapter with partner API clients later; MiMi does not own catalog CRUD.
The local seat ledger is accessed through Orders, not through voice tools.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
from .dto import CinemaOrder, BusOrder
from .entities import BusinessError, now

VIETNAM = timezone(timedelta(hours=7))


@dataclass(frozen=True)
class Quote:
    amount: int
    snapshot: dict
    scheduled_at: str | None = None
    resource: str | None = None
    seats: tuple[str, ...] = ()


class Sandbox:
    def __init__(self):
        self.catalog = json.loads((Path(__file__).resolve().parents[3] / 'fixtures/services.json').read_text(encoding='utf-8'))

    def read(self, service):
        keys = {'cinema': ('movies', 'theaters', 'showtimes', 'seatRows', 'seatPrice'),
                'bus': ('busCities', 'busTrips'), 'highlands': ('products',)}[service]
        return {'demo': True, 'catalogVersion': self.catalog['version'], **{k: self.catalog[k] for k in keys}}

    def cinema_session(self, movie_id, theater, time):
        c = self.catalog
        movie = next((m for m in c['movies'] if m['id'] == movie_id), None)
        if not movie or theater not in c['theaters'] or time not in c['showtimes']:
            raise BusinessError('UNKNOWN_SESSION', 'Suất chiếu không tồn tại.', 404)
        if movie_id == 'deadpool' and theater == c['theaters'][2]:
            raise BusinessError('UNKNOWN_SESSION', 'Suất chiếu không tồn tại.', 404)
        index = c['showtimes'].index(time)
        full_rows = c['seatRows'] if index == 0 else ['A', 'B', 'C'] if index == 1 else ['A'] if index == 3 else []
        reserved = set(c['reservedSeats']) | {f'{row}{n}' for row in full_rows for n in range(1, 11)}
        return movie, reserved

    @staticmethod
    def departure(day, time):
        scheduled = datetime.combine(day, datetime.strptime(time, '%H:%M').time(), VIETNAM)
        if scheduled <= now() or scheduled > now() + timedelta(days=90):
            raise BusinessError('INVALID_DEPARTURE', 'Chỉ đặt lịch tương lai trong vòng 90 ngày.', 422)
        return scheduled.astimezone(timezone.utc).isoformat()

    @staticmethod
    def resource(*parts):
        # JSON avoids delimiter collisions in externally provided identifiers.
        return json.dumps(parts, ensure_ascii=False, separators=(',', ':'))

    def bus_trip(self, origin, destination, trip_id):
        c = self.catalog
        if origin != c['busCities'][0] or destination not in ('Đà Lạt', 'Vũng Tàu'):
            raise BusinessError('UNKNOWN_ROUTE', 'Tuyến chưa có chuyến trong sandbox.', 404)
        trip = next((t for t in c['busTrips'] if t['id'] == trip_id), None)
        if not trip:
            raise BusinessError('UNKNOWN_TRIP', 'Chuyến xe không tồn tại.', 404)
        trip = dict(trip)
        if destination == 'Vũng Tàu':
            trip['arrival'] = {'morning': '10:30', 'night': '00:30 (+1 ngày)', 'full': '20:30'}[trip_id]
        return trip

    def quote(self, request, address=None):
        c = self.catalog
        snapshot = {'catalogVersion': c['version'], 'contact': request.contact.model_dump()}
        if isinstance(request, CinemaOrder):
            movie, reserved = self.cinema_session(request.movieId, request.theater, request.time)
            departure = self.departure(request.date, request.time)
            resource = self.resource('cinema', request.movieId, request.theater, str(request.date), request.time)
            snapshot |= {'movie': movie, 'theater': request.theater, 'date': str(request.date),
                         'time': request.time, 'seats': request.seats, 'unitPrice': c['seatPrice']}
            amount = len(request.seats) * c['seatPrice']
        elif isinstance(request, BusOrder):
            trip = self.bus_trip(request.origin, request.destination, request.tripId)
            if len(request.seats) != request.passengers:
                raise BusinessError('PASSENGER_COUNT', 'Số chỗ phải bằng số hành khách.', 422)
            reserved = set(trip['reserved'])
            departure = self.departure(request.date, trip['time'])
            resource = self.resource('bus', request.origin, request.destination, str(request.date), request.tripId)
            snapshot |= {'trip': trip, 'origin': request.origin, 'destination': request.destination,
                         'date': str(request.date), 'seats': request.seats, 'passengers': request.passengers}
            amount = len(request.seats) * trip['price']
        else:
            products = {p['id']: p for p in c['products']}
            ids = [item.productId for item in request.items]
            if len(ids) != len(set(ids)) or any(i not in products for i in ids):
                raise BusinessError('INVALID_ITEMS', 'Món không tồn tại hoặc bị lặp.', 422)
            if request.fulfillment == 'delivery' and address is None:
                raise BusinessError('ADDRESS_REQUIRED', 'Chọn địa chỉ giao hàng của bạn.', 422)
            if request.fulfillment == 'pickup' and request.addressId is not None:
                raise BusinessError('UNEXPECTED_ADDRESS', 'Nhận tại quầy không cần địa chỉ.', 422)
            items = [{'product': products[item.productId], 'quantity': item.quantity} for item in request.items]
            fee = 15000 if request.fulfillment == 'delivery' else 0
            snapshot |= {'items': items, 'note': request.note, 'fulfillment': request.fulfillment,
                         'deliveryFee': fee, 'address': address,
                         'store': 'Highlands MiMi · Quầy nhận mẫu'}
            return Quote(sum(i['product']['price'] * i['quantity'] for i in items) + fee, snapshot)
        if len(set(request.seats)) != len(request.seats):
            raise BusinessError('DUPLICATE_SEATS', 'Không chọn lặp chỗ.', 422)
        if reserved.intersection(request.seats):
            raise BusinessError('SEAT_UNAVAILABLE', 'Chỗ đã có người chọn.')
        return Quote(amount, snapshot, departure, resource, tuple(request.seats))
