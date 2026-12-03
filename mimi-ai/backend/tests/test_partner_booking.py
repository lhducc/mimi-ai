from datetime import datetime, timedelta, timezone
import json
import os
import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from mimi.business.api import install_business
from mimi.partner_booking import install_partner_bookings
from mimi.partner_services import PartnerServices, PartnerError

ORIGIN = 'http://127.0.0.1:5173'


def app_for(path, partners):
    app = FastAPI()
    install_business(app, path)
    install_partner_bookings(app, (ORIGIN,), partners)
    return app


class FakePartner:
    identifier = staticmethod(PartnerServices.identifier)
    checkout_url = staticmethod(lambda partner, url: url)

    def __init__(self):
        self.cart = {'id': 'cart1', 'ready_to_checkout': True, 'pricing': {'total': 78000}}
        self.post_count = 0
        self.timeout_booking = False
        self.total = 200000

    def request(self, partner, method, path, **kwargs):
        if path == '/api/v1/beverage/carts' or path == '/api/v1/beverage/carts/cart1':
            return self.cart
        if path.endswith('/items'):
            return self.cart
        if path.endswith('/hold'):
            return {'hold_token': 'secret-hold', 'seats': kwargs['json']['seats'],
                    'expires_at': (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()}
        if method == 'DELETE':
            return None
        if path == '/api/v1/bus/quote':
            return {'total': self.total, 'ready_to_checkout': True, 'issues': []}
        if path == '/api/v1/bookings' or path == '/api/v1/beverage/orders':
            self.post_count += 1
            if self.timeout_booking:
                raise PartnerError('PARTNER_UNAVAILABLE')
            return {'id': 'order1', 'code': 'TEST123', 'total': self.total, 'pricing': {'total': 78000},
                    'status': 'PENDING_PAYMENT', 'payment_status': 'PENDING',
                    'checkout_url': 'http://localhost:5174/thanh-toan/pay1'}
        if path.startswith('/api/v1/bookings/') or path.startswith('/api/v1/beverage/orders/'):
            return {'id': 'order1', 'code': 'TEST123', 'total': self.total, 'pricing': {'total': 78000},
                    'status': 'CONFIRMED', 'payment_status': 'PAID'}
        raise AssertionError((method, path))

    def trip(self, trip_id):
        return {'pickup_points': [{'station_id': 'pickup1'}], 'dropoff_points': [{'station_id': 'drop1'}]}


@pytest.fixture
def setup(tmp_path):
    partners = FakePartner()
    app = app_for(tmp_path / 'qa.sqlite3', partners)
    client = TestClient(app, headers={'Origin': ORIGIN})
    credentials = client.post('/api/v1/auth/register', json={'phone': '0901234567', 'password': 'test password'}).json()
    client.headers['Authorization'] = 'Bearer ' + credentials['accessToken']
    assert client.post('/api/v1/partners/session').status_code == 200
    return client, partners


def cart(client):
    return client.put('/api/v1/partners/highlands/cart', json={
        'revision': 0, 'storeId': 'store1', 'method': 'pickup',
        'lines': [{'productId': 'coffee', 'size': 'M', 'quantity': 2}]})


def bus_review(client):
    hold = {'tripId': 'trip1', 'seats': ['A01', 'A02'], 'count': 2}
    assert client.post('/api/v1/partners/futa/hold', json=hold).status_code == 200
    result = client.post('/api/v1/partners/futa/quote', json={**hold, 'pickup': 'pickup1', 'dropoff': 'drop1'})
    assert result.status_code == 200, result.text
    return result.json()['revision']


def confirmation(revision, total=200000, request_id='attempt-123', cart_id='cart1'):
    return {'requestId': request_id, 'revision': revision, 'expectedTotal': total,
            'contact': {'name': 'Test User', 'phone': '0901234567'}, 'confirmed': True, 'cartId': cart_id}


def test_csrf_and_unrelated_browser_cannot_read_orders(setup):
    client, partners = setup
    assert client.post('/api/v1/partners/session', headers={'Origin': 'https://evil.example'}).status_code == 403
    assert cart(client).status_code == 200
    body = confirmation(1, 78000)
    assert client.post('/api/v1/partners/highlands/orders', json=body).status_code == 200
    other = client.post('/api/v1/auth/register', json={'phone': '0912345678', 'password': 'test password'}).json()
    stranger = TestClient(client.app, headers={'Origin': ORIGIN, 'Authorization': 'Bearer ' + other['accessToken']})
    stranger.post('/api/v1/partners/session')
    assert stranger.get('/api/v1/partners/orders/attempt-123').status_code == 404
    assert 'phone' not in json.dumps(client.post('/api/v1/partners/session').json())
    assert client.delete('/api/v1/partners/session').status_code == 200
    assert client.get('/api/v1/partners/orders/attempt-123').status_code == 401


def test_cart_revision_and_customer_confirmation_bind_to_snapshot(setup):
    client, partners = setup
    assert cart(client).json()['revision'] == 1
    assert cart(client).status_code == 409
    body = confirmation(1, 78000)
    assert client.post('/api/v1/partners/highlands/orders', json={**body, 'confirmed': False}).status_code == 422
    assert client.post('/api/v1/partners/highlands/orders', json={**body, 'expectedTotal': 1}).status_code == 409
    assert partners.post_count == 0
    result = client.post('/api/v1/partners/highlands/orders', json=body)
    assert result.status_code == 200
    assert client.post('/api/v1/partners/highlands/orders', json=body).json() == result.json()
    assert partners.post_count == 1
    assert client.post('/api/v1/partners/highlands/orders', json={**body, 'expectedTotal': 2}).status_code == 409


def test_delivery_requires_real_coordinates(setup):
    client, _ = setup
    assert client.put('/api/v1/partners/highlands/cart', json={
        'revision': 0, 'storeId': 's', 'method': 'delivery', 'lines': []}).status_code == 422


def test_missing_remote_cart_is_cleared_and_can_be_recreated(setup, monkeypatch):
    client, partners = setup
    assert cart(client).status_code == 200
    original = partners.request

    def deleted_cart(partner, method, path, **kwargs):
        if method == 'GET' and path == '/api/v1/beverage/carts/cart1':
            raise PartnerError('CART_NOT_FOUND', 404)
        return original(partner, method, path, **kwargs)

    monkeypatch.setattr(partners, 'request', deleted_cart)
    result = client.get('/api/v1/partners/highlands/cart')
    assert result.status_code == 200
    assert result.json() == {'cart': None, 'revision': 2}
    assert client.get('/api/v1/partners/highlands/cart').json() == result.json()
    assert client.post('/api/v1/partners/highlands/orders', json=confirmation(2, 78000)).status_code == 409
    assert partners.post_count == 0
    assert client.put('/api/v1/partners/highlands/cart', json={
        'revision': 2, 'storeId': 'store1', 'method': 'pickup',
        'lines': [{'productId': 'coffee', 'size': 'M', 'quantity': 1}]}).json()['revision'] == 3


def test_canceled_cart_change_restores_snapshot_without_replaying_remote_writes(setup):
    client, partners = setup
    assert cart(client).status_code == 200
    partners.cart = {**partners.cart, 'id': 'cart2'}
    changed = client.put('/api/v1/partners/highlands/cart', json={
        'revision': 1, 'storeId': 'store1', 'method': 'pickup',
        'lines': [{'productId': 'coffee', 'size': 'L', 'quantity': 2}]})
    assert changed.json()['revision'] == 2
    restored = client.post('/api/v1/partners/highlands/cart/restore', json={'revision': 2})
    assert restored.status_code == 200
    assert restored.json()['cart']['id'] == 'cart1'
    assert restored.json()['revision'] == 3
    assert client.post('/api/v1/partners/highlands/cart/restore', json={'revision': 2}).status_code == 409
    assert partners.post_count == 0


def test_cart_restore_never_overwrites_a_later_tab_or_a_submitted_order(setup):
    client, _ = setup
    assert cart(client).status_code == 200
    assert client.post('/api/v1/partners/highlands/cart/restore', json={'revision': 1}).json() == {'cart': None, 'revision': 2}
    assert client.put('/api/v1/partners/highlands/cart', json={
        'revision': 2, 'storeId': 'store1', 'method': 'pickup',
        'lines': [{'productId': 'coffee', 'size': 'M', 'quantity': 2}]}).status_code == 200
    assert client.post('/api/v1/partners/highlands/cart/restore', json={'revision': 1}).status_code == 409
    assert client.post('/api/v1/partners/highlands/orders', json=confirmation(3, 78000)).status_code == 200
    assert client.post('/api/v1/partners/highlands/cart/restore', json={'revision': 3}).status_code == 409
    assert client.get('/api/v1/partners/highlands/cart').json()['cart'] is None


def test_same_price_does_not_authorize_a_different_cart_snapshot(setup):
    client, partners = setup
    assert cart(client).status_code == 200
    for wrong_id in ('cart-before-canceled-action', None):
        result = client.post('/api/v1/partners/highlands/orders', json=confirmation(1, 78000, cart_id=wrong_id))
        assert result.status_code == 409
        assert result.json()['detail'] == 'STALE_CART'
    assert partners.post_count == 0


def test_bus_hold_limits_and_quote_do_not_expose_hold_token(setup):
    client, _ = setup
    assert client.post('/api/v1/partners/futa/hold', json={'tripId': 't', 'seats': ['A1'] * 6, 'count': 6}).status_code == 422
    assert client.post('/api/v1/partners/futa/hold', json={'tripId': 't', 'seats': ['A1', 'A1'], 'count': 2}).status_code == 422
    revision = bus_review(client)
    assert 'secret-hold' not in client.post('/api/v1/partners/session').text
    body = confirmation(revision)
    assert client.post('/api/v1/partners/futa/orders', json=body).status_code == 200
    assert client.get('/api/v1/partners/orders/attempt-123').json()['paymentStatus'] == 'PAID'


def test_canceling_an_old_hold_revision_does_not_release_a_newer_hold(setup):
    client, _ = setup
    body = {'tripId': 'trip1', 'seats': ['A01', 'A02'], 'count': 2}
    first = client.post('/api/v1/partners/futa/hold', json=body).json()
    second = client.post('/api/v1/partners/futa/hold', json={**body, 'seats': ['A03', 'A04']}).json()
    assert client.delete('/api/v1/partners/futa/hold', params={'revision': first['revision']}).status_code == 409
    assert client.get('/api/v1/partners/futa/state').json()['hold']['seats'] == ['A03', 'A04']
    assert client.delete('/api/v1/partners/futa/hold', params={'revision': second['revision']}).status_code == 200
    assert client.get('/api/v1/partners/futa/state').json()['hold'] is None


def test_quote_completion_does_not_prevent_releasing_its_original_hold(setup):
    client, _ = setup
    body = {'tripId': 'trip1', 'seats': ['A01', 'A02'], 'count': 2}
    held = client.post('/api/v1/partners/futa/hold', json=body).json()
    assert client.post('/api/v1/partners/futa/quote', json={**body, 'pickup': 'pickup1', 'dropoff': 'drop1'}).status_code == 200
    assert client.delete('/api/v1/partners/futa/hold', params={'revision': held['revision']}).status_code == 200
    assert client.get('/api/v1/partners/futa/state').json()['hold'] is None


def test_bus_price_change_blocks_creation(setup):
    client, partners = setup
    revision = bus_review(client)
    partners.total += 1
    result = client.post('/api/v1/partners/futa/orders', json=confirmation(revision))
    assert result.json()['detail'] == 'PRICE_CHANGED'
    assert partners.post_count == 0


def test_released_hold_cannot_create_a_booking(setup):
    client, partners = setup
    revision = bus_review(client)
    assert client.delete('/api/v1/partners/futa/hold').status_code == 200
    assert client.post('/api/v1/partners/futa/orders', json=confirmation(revision)).status_code == 409
    assert partners.post_count == 0


def test_expired_hold_blocks_quote_and_confirmation_but_can_be_renewed(setup):
    import hashlib
    client, partners = setup
    revision = bus_review(client)
    service = client.app.state.partner_bookings
    key = hashlib.sha256(client.cookies.get('mimi_partner_session').encode()).hexdigest()
    with service.locked(key) as state:
        state['busHold']['expires_at'] = (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat()
        service.save(key, state)
    body = {'tripId': 'trip1', 'seats': ['A01', 'A02'], 'count': 2}
    expired = client.post('/api/v1/partners/futa/quote', json={**body, 'pickup': 'pickup1', 'dropoff': 'drop1'})
    assert expired.status_code == 409 and expired.json()['detail'] == 'HOLD_EXPIRED'
    assert client.post('/api/v1/partners/futa/orders', json=confirmation(revision)).status_code == 409
    assert partners.post_count == 0
    fresh_revision = bus_review(client)
    assert fresh_revision > revision
    assert client.post('/api/v1/partners/futa/orders', json=confirmation(fresh_revision)).status_code == 200
    assert partners.post_count == 1


def test_simultaneous_confirmations_create_only_one_remote_order(setup):
    client, partners = setup
    revision = bus_review(client)
    import hashlib
    from concurrent.futures import ThreadPoolExecutor
    from mimi.partner_booking import Confirmation
    key = hashlib.sha256(client.cookies.get('mimi_partner_session').encode()).hexdigest()
    service = client.app.state.partner_bookings
    body = Confirmation.model_validate(confirmation(revision))
    with ThreadPoolExecutor(max_workers=2) as workers:
        results = list(workers.map(lambda _: service.confirm(key, 'futa', body), range(2)))
    assert results[0] == results[1]
    assert partners.post_count == 1


def test_uncertain_bus_post_is_durable_and_never_replayed_even_under_new_id(setup):
    client, partners = setup
    revision = bus_review(client)
    partners.timeout_booking = True
    body = confirmation(revision)
    assert client.post('/api/v1/partners/futa/orders', json=body).status_code == 503
    # A new service instance simulates restart with the same persisted session/attempts.
    from mimi.partner_booking import PartnerBookings
    other = PartnerBookings(client.app.state.business_database, partners)
    from mimi.partner_booking import Confirmation
    import hashlib
    key = hashlib.sha256(client.cookies.get('mimi_partner_session').encode()).hexdigest()
    from fastapi import HTTPException
    for request_id in ('attempt-123', 'attempt-456'):
        with pytest.raises(HTTPException) as error:
            other.confirm(key, 'futa', Confirmation.model_validate({**body, 'requestId': request_id}))
        assert error.value.detail == 'BOOKING_STATUS_UNKNOWN'
    assert partners.post_count == 1


def test_read_adapter_handles_actual_cities_envelope_and_never_falls_back():
    def handler(request):
        if request.url.path.endswith('/cities'):
            return httpx.Response(200, json={'items': [{'city': 'Đà Lạt', 'station_count': 2}]})
        return httpx.Response(503, json={'code': 'MAINTENANCE'})
    partner = PartnerServices(httpx.MockTransport(handler))
    assert partner.cities() == ['Đà Lạt']
    with pytest.raises(PartnerError):
        partner.highlands_catalog()
    with pytest.raises(PartnerError):
        partner.checkout_url('highlands', 'https://evil.example/thanh-toan/123')
    partner.close()


@pytest.mark.parametrize('kind,payload', [
    ('cities', {'items': [None]}),
    ('cities', {'items': [{}]}),
    ('cities', {'items': [{'city': ''}]}),
    ('trips', {'outbound': None}),
    ('trips', {'outbound': []}),
])
def test_malformed_partner_catalog_returns_controlled_error(kind, payload):
    partner = PartnerServices(httpx.MockTransport(lambda _: httpx.Response(200, json=payload)))
    try:
        with pytest.raises(PartnerError) as error:
            partner.cities() if kind == 'cities' else partner.trips('A', 'B', '2026-12-04')
        assert error.value.code == 'INVALID_PARTNER_RESPONSE'
    finally:
        partner.close()


@pytest.mark.skipif(os.environ.get('MIMI_TEST_LIVE_PARTNERS') != '1', reason='Requires isolated running H2 sandboxes')
def test_live_sandbox_catalog_cart_and_guest_bus_order(tmp_path):
    partners = PartnerServices()
    client = TestClient(app_for(tmp_path / 'live.sqlite3', partners), headers={'Origin': ORIGIN})
    credentials = client.post('/api/v1/auth/register', json={'phone': '0901234567', 'password': 'test password'}).json()
    client.headers['Authorization'] = 'Bearer ' + credentials['accessToken']
    client.post('/api/v1/partners/session')
    catalog = client.get('/api/v1/partners/highlands/catalog')
    assert catalog.status_code == 200, catalog.text
    data = catalog.json()
    product = next(p for p in data['products'] if p['available'])
    store = next(s for s in data['stores'] if s['supports_pickup'])
    cart = client.put('/api/v1/partners/highlands/cart', json={'revision': 0, 'storeId': store['id'], 'method': 'pickup', 'lines': [{'productId': product['id'], 'size': product['sizes'][0]['code'], 'quantity': 2}]})
    assert cart.status_code == 200, cart.text
    priced = cart.json()
    assert priced['cart']['ready_to_checkout'], priced
    order_body = confirmation(priced['revision'], priced['cart']['pricing']['total'], 'highlands-live', priced['cart']['id'])
    created = client.post('/api/v1/partners/highlands/orders', json=order_body)
    assert created.status_code == 200, created.text
    assert client.post('/api/v1/partners/highlands/orders', json=order_body).json()['id'] == created.json()['id']
    payment = client.post('/api/v1/partners/orders/highlands-live/checkout')
    assert payment.status_code == 200, payment.text
    assert payment.json()['checkoutUrl'].startswith('http://localhost:5175/thanh-toan/')
    assert client.post('/api/v1/partners/orders/highlands-live/cancel', json={'confirmed': False}).status_code == 422
    cancelled = client.post('/api/v1/partners/orders/highlands-live/cancel', json={'confirmed': True})
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()['status'] == 'CANCELLED'
    cities = client.get('/api/v1/partners/futa/cities')
    assert cities.status_code == 200, cities.text
    travel_date = (datetime.now(timezone(timedelta(hours=7))) + timedelta(days=2)).date().isoformat()
    origin, destination = 'TP. Hồ Chí Minh', 'Đà Lạt'
    search = client.get('/api/v1/partners/futa/trips', params={'origin': origin, 'destination': destination, 'date': travel_date, 'count': 2})
    assert search.status_code == 200, search.text
    trips = search.json()['trips']
    assert trips
    reverse = client.get('/api/v1/partners/futa/trips', params={'origin': destination, 'destination': origin, 'date': travel_date, 'count': 2})
    assert reverse.status_code == 200 and reverse.json()['trips']
    trip = client.get('/api/v1/partners/futa/trips/' + trips[0]['id']).json()
    seats = [s['code'] for d in trip['decks'] for s in d['seats'] if s['status'] == 'AVAILABLE'][:2]
    hold = {'tripId': trip['id'], 'seats': seats, 'count': 2}
    held = client.post('/api/v1/partners/futa/hold', json=hold)
    assert held.status_code == 200, held.text
    competitor = TestClient(client.app, headers={'Origin': ORIGIN, 'Authorization': client.headers['Authorization']})
    competitor.post('/api/v1/partners/session')
    assert competitor.post('/api/v1/partners/futa/hold', json=hold).status_code == 409
    quoted = client.post('/api/v1/partners/futa/quote', json={**hold, 'pickup': trip['pickup_points'][0]['station_id'], 'dropoff': trip['dropoff_points'][0]['station_id']})
    assert quoted.status_code == 200, quoted.text
    quote = quoted.json()
    body = confirmation(quote['revision'], quote['pricing']['total'], 'futa-live-order')
    order = client.post('/api/v1/partners/futa/orders', json=body)
    assert order.status_code == 200, order.text
    assert client.post('/api/v1/partners/futa/orders', json=body).json()['id'] == order.json()['id']
    assert client.get('/api/v1/partners/orders/futa-live-order').status_code == 200
    partners.close()
