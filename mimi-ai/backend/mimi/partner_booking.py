"""Session-owned sandbox carts/holds/orders, distinct from MiMi's local demo orders.

No partner mutation is exposed as an LLM tool. A browser confirmation creates an
attempt tied to a server snapshot. FUTA attempts with an uncertain outcome are
never replayed: that partner does not implement creation idempotency.
"""
from .business.access import require_account
from contextlib import contextmanager
from datetime import date, datetime, timezone
import hashlib
import json
import re
import secrets
from threading import Lock, RLock
import time
import httpx
from typing import Annotated, Literal
from urllib.parse import quote
from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, model_validator
from .partner_services import PARTNERS, PartnerError, MAX_BUS_PASSENGERS

COOKIE = 'mimi_partner_session'
ID = Annotated[str, Field(min_length=1, max_length=100, pattern=r'^[a-zA-Z0-9_-]+$')]
MAX_SESSION_AGE = 24 * 3600


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class CartLine(Input):
    productId: ID
    size: Annotated[str, Field(min_length=1, max_length=8)]
    options: Annotated[list[ID], Field(max_length=10)] = []
    quantity: Annotated[int, Field(ge=1, le=20)]
    note: Annotated[str, Field(max_length=200)] = ''


class Address(Input):
    address_line: Annotated[str, Field(min_length=8, max_length=500)]
    latitude: Annotated[float, Field(ge=-90, le=90)]
    longitude: Annotated[float, Field(ge=-180, le=180)]
    note: Annotated[str, Field(max_length=300)] = ''


class CartInput(Input):
    revision: Annotated[int, Field(ge=0)]
    storeId: ID
    method: Literal['pickup', 'delivery']
    lines: Annotated[list[CartLine], Field(max_length=20)]
    address: Address | None = None

    @model_validator(mode='after')
    def delivery(self):
        if self.method == 'delivery' and self.address is None:
            raise ValueError('DELIVERY_ADDRESS_REQUIRED')
        return self


class HoldInput(Input):
    tripId: ID
    seats: Annotated[list[ID], Field(min_length=1, max_length=MAX_BUS_PASSENGERS)]
    count: Annotated[int, Field(ge=1, le=MAX_BUS_PASSENGERS)]

    @model_validator(mode='after')
    def distinct(self):
        if len(set(self.seats)) != len(self.seats) or len(self.seats) != self.count:
            raise ValueError('PASSENGER_SEAT_COUNT_MISMATCH')
        return self


class QuoteInput(HoldInput):
    pickup: ID
    dropoff: ID


class Contact(Input):
    name: Annotated[str, Field(min_length=1, max_length=100)]
    phone: Annotated[str, Field(pattern=r'^0[0-9]{9}$')]
    email: Annotated[str, Field(max_length=200)] = ''


class Confirmation(Input):
    requestId: Annotated[str, Field(pattern=r'^[a-zA-Z0-9_-]{8,64}$')]
    revision: Annotated[int, Field(ge=1)]
    expectedTotal: Annotated[int, Field(ge=0)]
    contact: Contact
    confirmed: Literal[True]
    cartId: ID | None = None


class CartRestore(Input):
    revision: Annotated[int, Field(ge=1)]


class Cancellation(Input):
    confirmed: Literal[True]


class PartnerBookings:
    def __init__(self, database, partners=PARTNERS):
        self.database, self.partners = database, partners
        self.locks, self.guard = {}, Lock()

    def load(self, key):
        with self.database.transaction() as db:
            row = db.execute('SELECT state FROM partner_sessions WHERE token_hash=? AND expires_at>?', (key, time.time())).fetchone()
        if not row:
            raise HTTPException(401, detail='PARTNER_SESSION_EXPIRED')
        return json.loads(row['state'])

    def save(self, key, state):
        with self.database.transaction(write=True) as db:
            changed = db.execute('UPDATE partner_sessions SET state=? WHERE token_hash=? AND expires_at>?',
                                 (json.dumps(state), key, time.time())).rowcount
            if not changed:
                raise HTTPException(401, detail='PARTNER_SESSION_EXPIRED')

    def session(self, request, response, create=False):
        token = request.cookies.get(COOKIE, '')
        key = hashlib.sha256(token.encode()).hexdigest()
        try:
            self.load(key)
            return key
        except HTTPException:
            if not create:
                raise
        token = secrets.token_urlsafe(32)
        key = hashlib.sha256(token.encode()).hexdigest()
        with self.database.transaction(write=True) as db:
            db.execute('DELETE FROM partner_sessions WHERE expires_at<?', (time.time(),))
            if db.execute('SELECT count(*) FROM partner_sessions').fetchone()[0] >= 128:
                raise HTTPException(503, detail='PARTNER_SESSION_LIMIT')
            db.execute('INSERT INTO partner_sessions VALUES (?,?,?)', (key, '{}', time.time() + MAX_SESSION_AGE))
        response.set_cookie(COOKIE, token, httponly=True, samesite='strict',
                            secure=request.url.scheme == 'https', max_age=MAX_SESSION_AGE)
        return key

    @contextmanager
    def locked(self, key):
        with self.guard:
            # Drop locks for expired sessions when creating new ones; bounded by active sessions.
            if key not in self.locks and len(self.locks) >= 256:
                with self.database.transaction() as db:
                    active = {row[0] for row in db.execute('SELECT token_hash FROM partner_sessions WHERE expires_at>?', (time.time(),))}
                self.locks = {token: lock for token, lock in self.locks.items() if token in active}
            lock = self.locks.setdefault(key, RLock())
        with lock:
            yield self.load(key)

    def release(self, state):
        hold = state.get('busHold')
        if hold:
            self.partners.request('futa', 'DELETE', '/api/v1/bus/trips/' + quote(hold['tripId'], safe='') + '/hold/' + quote(hold['hold_token'], safe=''))
        state.pop('busHold', None)
        state.pop('busQuote', None)

    def cart(self, key, body):
        with self.locked(key) as state:
            if body.revision != state.get('highlandsRevision', 0):
                raise HTTPException(409, detail='STALE_REVISION')
            # Rebuild a new draft cart, so retries never double-add quantities.
            # Failed/uncertain draft creation cannot create an order or charge.
            cart = self.partners.request('highlands', 'POST', '/api/v1/beverage/carts', json={
                'store_id': body.storeId, 'fulfillment_type': body.method.upper(), 'session_id': key[:32]})
            base = '/api/v1/beverage/carts/' + self.partners.identifier(cart['id'])
            if body.method == 'delivery':
                cart = self.partners.request('highlands', 'PATCH', base, json={'delivery_address': body.address.model_dump()})
            for line in body.lines:
                cart = self.partners.request('highlands', 'POST', base + '/items', json={
                    'product_id': line.productId, 'size': line.size, 'options': line.options,
                    'quantity': line.quantity, 'note': line.note})
            previous = state.get('highlandsCart')
            state['highlandsPreviousCart'] = previous if previous and previous.get('status') != 'CHECKED_OUT' else None
            state['highlandsCart'] = cart
            state['highlandsRevision'] = body.revision + 1
            self.save(key, state)
            return {'cart': cart, 'revision': state['highlandsRevision']}

    def restore_cart(self, key, body):
        with self.locked(key) as state:
            if body.revision != state.get('highlandsRevision') or 'highlandsPreviousCart' not in state:
                raise HTTPException(409, detail='STALE_REVISION')
            current = state.get('highlandsCart', {})
            if any(order['partner'] == 'highlands' and order.get('cartId') == current.get('id')
                   for order in state.get('orders', {}).values()):
                raise HTTPException(409, detail='CART_NOT_EDITABLE')
            state['highlandsCart'] = state.pop('highlandsPreviousCart')
            state['highlandsRevision'] += 1
            self.save(key, state)
            return {'cart': state['highlandsCart'], 'revision': state['highlandsRevision']}

    def hold(self, key, body):
        with self.locked(key) as state:
            old = state.get('busHold', {})
            if old and old['tripId'] != body.tripId:
                self.release(state)
                self.save(key, state)
                old = {}
            hold = self.partners.request('futa', 'POST', '/api/v1/bus/trips/' + self.partners.identifier(body.tripId) + '/hold',
                                         json={'seats': body.seats, 'hold_token': old.get('hold_token')})
            state['busHold'] = {**hold, 'tripId': body.tripId, 'count': body.count}
            state.pop('busQuote', None)
            state['busRevision'] = state.get('busRevision', 0) + 1
            state['busHold']['revision'] = state['busRevision']
            self.save(key, state)
            return {'expiresAt': hold['expires_at'], 'seats': hold['seats'], 'revision': state['busRevision']}

    def bus_quote(self, key, body):
        with self.locked(key) as state:
            hold = state.get('busHold', {})
            if (hold.get('tripId'), sorted(hold.get('seats', []))) != (body.tripId, sorted(body.seats)):
                raise HTTPException(409, detail='HOLD_REQUIRED')
            if datetime.fromisoformat(hold['expires_at'].replace('Z', '+00:00')) <= datetime.now(timezone.utc):
                raise HTTPException(409, detail='HOLD_EXPIRED')
            payload = {'trip_id': body.tripId, 'seats': body.seats, 'hold_token': hold['hold_token'],
                       'pickup_station_id': body.pickup, 'dropoff_station_id': body.dropoff}
            detail = self.partners.trip(body.tripId)
            if body.pickup not in {p['station_id'] for p in detail['pickup_points']} or body.dropoff not in {p['station_id'] for p in detail['dropoff_points']}:
                raise HTTPException(422, detail='INVALID_STOP')
            priced = self.partners.request('futa', 'POST', '/api/v1/bus/quote', json=payload)
            state['busQuote'] = {'payload': payload, 'pricing': priced}
            state['busRevision'] = state.get('busRevision', 0) + 1
            self.save(key, state)
            return {'pricing': priced, 'revision': state['busRevision'], 'expiresAt': hold['expires_at']}

    def confirm(self, key, partner, body):
        with self.locked(key) as state:
            with self.database.transaction() as db:
                attempt = db.execute('SELECT * FROM partner_attempts WHERE session_hash=? AND request_id=?', (key, body.requestId)).fetchone()
            fingerprint = hashlib.sha256(json.dumps({'partner': partner, **body.model_dump()}, sort_keys=True).encode()).hexdigest()
            if attempt:
                if attempt['fingerprint'] != fingerprint or attempt['partner'] != partner:
                    raise HTTPException(409, detail='IDEMPOTENCY_CONFLICT')
                if attempt['status'] == 'complete':
                    result = json.loads(attempt['result'])
                    state.setdefault('orders', {}).setdefault(body.requestId, {
                        'partner': partner, 'id': result['id'], 'code': result['code'],
                        'phone': body.contact.phone, 'result': result})
                    self.save(key, state)
                    return result
                if partner == 'futa':
                    raise HTTPException(409, detail='BOOKING_STATUS_UNKNOWN')
            if partner == 'futa':
                with self.database.transaction() as db:
                    uncertain = db.execute("SELECT 1 FROM partner_attempts WHERE session_hash=? AND partner='futa' AND status='pending'", (key,)).fetchone()
                if uncertain:
                    raise HTTPException(409, detail='BOOKING_STATUS_UNKNOWN')
            service = 'highlands' if partner == 'highlands' else 'bus'
            if body.revision != state.get(service + 'Revision'):
                raise HTTPException(409, detail='STALE_REVISION')
            if partner == 'highlands':
                cart = state.get('highlandsCart')
                if not cart:
                    raise HTTPException(409, detail='CART_REQUIRED')
                if body.cartId != cart['id']:
                    raise HTTPException(409, detail='STALE_CART')
                cart = self.partners.request(partner, 'GET', '/api/v1/beverage/carts/' + self.partners.identifier(cart['id']))
                if not cart.get('ready_to_checkout') and not attempt:
                    raise HTTPException(409, detail='CART_NOT_READY')
                total = cart['pricing']['total']
                payload = {'cart_id': cart['id'], 'customer': {'name': body.contact.name, 'phone': body.contact.phone}, 'expected_total': body.expectedTotal}
                path = '/api/v1/beverage/orders'
            else:
                stored = state.get('busQuote')
                hold = state.get('busHold', {})
                if not stored or not hold or datetime.fromisoformat(hold['expires_at'].replace('Z', '+00:00')) <= datetime.now(timezone.utc):
                    raise HTTPException(409, detail='HOLD_EXPIRED')
                priced = self.partners.request(partner, 'POST', '/api/v1/bus/quote', json=stored['payload'])
                if not priced.get('ready_to_checkout'):
                    raise HTTPException(409, detail='QUOTE_NOT_READY')
                total = priced['total']
                payload = {**stored['payload'], 'contact': body.contact.model_dump(), 'expected_total': body.expectedTotal}
                path = '/api/v1/bookings'
            if total != body.expectedTotal:
                raise HTTPException(409, detail='PRICE_CHANGED')
            if not attempt:
                with self.database.transaction(write=True) as db:
                    db.execute('INSERT INTO partner_attempts VALUES (?,?,?,?,?,NULL)', (key, body.requestId, partner, fingerprint, 'pending'))
            # Mark pending durably before the external POST. No automatic POST retries.
            try:
                remote = self.partners.request(partner, 'POST', path, json=payload,
                                               headers={'Idempotency-Key': 'mimi-' + key[:16] + '-' + body.requestId})
            except PartnerError as error:
                if error.status < 500:
                    with self.database.transaction(write=True) as db:
                        db.execute('DELETE FROM partner_attempts WHERE session_hash=? AND request_id=?', (key, body.requestId))
                raise
            result = self.public_order(partner, remote)
            state.setdefault('orders', {})[body.requestId] = {'partner': partner, 'id': remote['id'],
                'code': remote.get('code'), 'phone': body.contact.phone, 'result': result,
                'cartId': body.cartId}
            if partner == 'futa':
                state.pop('busHold', None)
                state.pop('busQuote', None)
            else:
                state['highlandsCart']['status'] = 'CHECKED_OUT'
                state.pop('highlandsPreviousCart', None)
            # Commit the recovered response and its ownership link atomically.
            with self.database.transaction(write=True) as db:
                db.execute('UPDATE partner_attempts SET status=?, result=? WHERE session_hash=? AND request_id=?',
                           ('complete', json.dumps(result), key, body.requestId))
                db.execute('UPDATE partner_sessions SET state=? WHERE token_hash=?', (json.dumps(state), key))
            return result

    def public_order(self, partner, raw):
        return {'partner': partner, 'id': raw['id'], 'code': raw.get('code', raw['id']),
                'status': raw['status'], 'paymentStatus': raw.get('payment_status', 'UNPAID'),
                'total': raw['pricing']['total'] if partner == 'highlands' else raw['total'],
                'canCancel': partner == 'highlands' and 'CANCEL' in raw.get('allowed_actions', []),
                'checkoutUrl': self.partners.checkout_url(partner, raw.get('checkout_url'))}

    def order(self, key, request_id, payment=False, cancel=False):
        with self.locked(key) as state:
            order = state.get('orders', {}).get(request_id)
            if not order:
                raise HTTPException(404, detail='ORDER_NOT_FOUND')
            partner = order['partner']
            if partner == 'highlands':
                raw = self.partners.request(partner, 'GET', '/api/v1/beverage/orders/' + self.partners.identifier(order['id']))
            else:
                raw = self.partners.request(partner, 'GET', '/api/v1/bookings/' + self.partners.identifier(order['code']), params={'phone': order['phone']})
            if cancel:
                if partner != 'highlands' or 'CANCEL' not in raw.get('allowed_actions', []):
                    raise HTTPException(409, detail='CANCELLATION_NOT_ALLOWED')
                raw = self.partners.request(partner, 'POST', '/api/v1/beverage/orders/' + self.partners.identifier(order['id']) + '/cancel', json={'reason': 'Khách xác nhận hủy từ MiMi'})
            result = self.public_order(partner, raw)
            if payment and partner == 'highlands':
                if 'PAY' not in raw.get('allowed_actions', []):
                    raise HTTPException(409, detail='PAYMENT_NOT_ALLOWED')
                pay = self.partners.request(partner, 'POST', '/api/v1/payments', json={
                    'reference_type': 'BEVERAGE_ORDER', 'reference_id': order['id']},
                    headers={'Idempotency-Key': 'mimi-pay-' + key[:16] + '-' + request_id})
                result['checkoutUrl'] = self.partners.checkout_url(partner, pay.get('checkout_url'))
            order['result'] = result
            self.save(key, state)
            return result


def install_partner_bookings(app, origins, partners=PARTNERS):
    service = PartnerBookings(app.state.business_database, partners)
    app.state.partner_bookings = service
    router = APIRouter(prefix='/api/v1/partners')

    @app.exception_handler(PartnerError)
    async def partner_error(request, error):
        return JSONResponse({'detail': error.code}, error.status)

    def key(request, response):
        if not (request.method == 'DELETE' and request.url.path.endswith('/session')):
            require_account(request)
        if request.method not in ('GET', 'HEAD') and request.headers.get('origin') not in origins:
            raise HTTPException(403, detail='UNTRUSTED_ORIGIN')
        return service.session(request, response, create=request.method == 'POST' and request.url.path.endswith('/session'))

    @router.post('/session')
    def session(request: Request, response: Response):
        session_key = key(request, response)
        with service.locked(session_key) as state:
            return {'scope': session_key[:16], 'highlandsRevision': state.get('highlandsRevision', 0),
                    'orders': [{'requestId': rid, **o['result']} for rid, o in state.get('orders', {}).items()]}

    @router.delete('/session')
    def end_session(request: Request, response: Response):
        session_key = key(request, response)
        with service.locked(session_key) as state:
            try:
                service.release(state)
            except PartnerError:
                pass  # Remote holds still expire. Always revoke local access on logout.
            with service.database.transaction(write=True) as db:
                db.execute('DELETE FROM partner_sessions WHERE token_hash=?', (session_key,))
        response.delete_cookie(COOKIE)
        return {'ended': True}

    @router.get('/highlands/catalog')
    def highlands_catalog():
        return partners.highlands_catalog()

    @router.get('/highlands/products/{product_id}')
    def product(product_id: str):
        return partners.request('highlands', 'GET', '/api/v1/beverage/products/' + partners.identifier(product_id))

    @router.put('/highlands/cart')
    def cart(body: CartInput, request: Request, response: Response):
        return service.cart(key(request, response), body)

    @router.get('/highlands/cart')
    def current_cart(request: Request, response: Response):
        with service.locked(key(request, response)) as state:
            cart = state.get('highlandsCart')
            if cart and cart.get('status') == 'CHECKED_OUT':
                cart = None
            if cart:
                try:
                    cart = partners.request('highlands', 'GET', '/api/v1/beverage/carts/' + partners.identifier(cart['id']))
                except PartnerError as error:
                    if error.status != 404:
                        raise
                    state.pop('highlandsCart', None)
                    state['highlandsRevision'] = state.get('highlandsRevision', 0) + 1
                    service.save(key(request, response), state)
                    cart = None
                if cart and cart.get('status') == 'CHECKED_OUT':
                    cart = None
            return {'cart': cart, 'revision': state.get('highlandsRevision', 0)}

    @router.post('/highlands/cart/restore')
    def restore_cart(body: CartRestore, request: Request, response: Response):
        return service.restore_cart(key(request, response), body)

    @router.get('/futa/state')
    def bus_state(request: Request, response: Response):
        with service.locked(key(request, response)) as state:
            hold = state.get('busHold')
            return {'hold': {field: hold[field] for field in ('tripId', 'seats', 'count', 'expires_at')} if hold else None}

    @router.get('/futa/cities')
    def cities():
        return {'cities': partners.cities(), 'maxPassengers': MAX_BUS_PASSENGERS}

    @router.get('/futa/trips')
    def trips(origin: str, destination: str, date: date, count: Annotated[int, Query(ge=1, le=MAX_BUS_PASSENGERS)] = 1):
        return {'trips': partners.trips(origin, destination, date.isoformat(), count), 'source': 'partner-sandbox'}

    @router.get('/futa/trips/{trip_id}')
    def trip(trip_id: str):
        return partners.trip(trip_id)

    @router.post('/futa/hold')
    def hold(body: HoldInput, request: Request, response: Response):
        return service.hold(key(request, response), body)

    @router.delete('/futa/hold')
    def release(request: Request, response: Response, revision: Annotated[int | None, Query(ge=1)] = None):
        session_key = key(request, response)
        with service.locked(session_key) as state:
            if revision is not None and revision != state.get('busHold', {}).get('revision'):
                raise HTTPException(409, detail='STALE_REVISION')
            service.release(state)
            service.save(session_key, state)
        return {'released': True}

    @router.post('/futa/quote')
    def bus_quote(body: QuoteInput, request: Request, response: Response):
        return service.bus_quote(key(request, response), body)

    @router.post('/{partner}/orders')
    def confirm(partner: Literal['highlands', 'futa'], body: Confirmation, request: Request, response: Response):
        return service.confirm(key(request, response), partner, body)

    @router.get('/orders/{request_id}')
    def order(request_id: str, request: Request, response: Response):
        return service.order(key(request, response), request_id)

    @router.post('/orders/{request_id}/checkout')
    def checkout(request_id: str, request: Request, response: Response):
        return service.order(key(request, response), request_id, payment=True)

    @router.post('/orders/{request_id}/cancel')
    def cancel(request_id: str, body: Cancellation, request: Request, response: Response):
        return service.order(key(request, response), request_id, cancel=body.confirmed)

    @router.get('/images/{partner}/{image_path:path}')
    def image(partner: Literal['highlands', 'futa'], image_path: str):
        if not re.fullmatch(r'[a-zA-Z0-9_/-]+\.(?:png|jpg|jpeg|webp)', image_path) or '..' in image_path:
            raise HTTPException(404)
        try:
            with partners.client.stream('GET', partners.bases[partner].rstrip('/') + '/images/' + image_path) as reply:
                if reply.status_code != 200:
                    raise HTTPException(404)
                content = bytearray()
                for chunk in reply.iter_bytes():
                    content.extend(chunk)
                    if len(content) > 5_000_000:
                        raise HTTPException(502)
                mime = reply.headers.get('content-type', '').split(';')[0]
                if mime not in ('image/png', 'image/jpeg', 'image/webp'):
                    raise HTTPException(502)
                return Response(bytes(content), media_type=mime, headers={'X-Content-Type-Options': 'nosniff'})
        except httpx.HTTPError:
            raise HTTPException(503, detail='PARTNER_UNAVAILABLE') from None

    app.include_router(router)
    return service
