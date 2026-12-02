"""Business behavior through real FastAPI routes and a fresh SQLite per test."""
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
import json
from pathlib import Path
import sqlite3
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pytest
from fastapi.testclient import TestClient
from mimi.app import create_app
from mimi.config import Settings
from mimi.business.entities import now
from mimi.business.security import token_hash
from mimi.business.sandbox import VIETNAM


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(settings=Settings(), database_path=tmp_path / 'business.sqlite3')) as client:
        yield client


def register(client, phone='0901234567', password='test password'):
    response = client.post('/api/v1/auth/register', json={'phone': phone, 'password': password})
    assert response.status_code == 201, response.text
    return response.json()


def auth(result):
    return {'Authorization': 'Bearer ' + result['accessToken']}


def address_body(label='Nhà'):
    return {'label': label, 'detail': '123 Đường mẫu', 'area': 'TP. Hồ Chí Minh'}


def onboard(client, phone='0901234567'):
    result = register(client, phone)
    headers = auth(result)
    assert client.put('/api/v1/me/profile', headers=headers,
                      json={'name': 'An', 'email': 'an@example.com'}).status_code == 200
    address = client.post('/api/v1/me/addresses', headers=headers, json=address_body()).json()
    response = client.post('/api/v1/me/consent', headers=headers, json={'version': '2026-11-23', 'accepted': True})
    assert response.status_code == 200 and response.json()['ready']
    return headers, address


def tomorrow():
    return str((now().astimezone(VIETNAM) + timedelta(days=1)).date())


def cinema_body():
    return {'kind': 'cinema', 'movieId': 'dune', 'theater': 'Cinestar Quốc Thanh',
            'date': tomorrow(), 'time': '20:30', 'seats': ['D5', 'D6'],
            'contact': {'name': 'An', 'phone': '+84901234567', 'email': 'an@example.com'}}


def book(client, headers, body=None, key='booking-key-001'):
    return client.post('/api/v1/me/orders', headers=headers | {'Idempotency-Key': key}, json=body or cinema_body())


def test_auth_normalization_hashes_logout_and_persistence(client):
    result = register(client, '+84 901 234 567', ' password ')
    headers = auth(result)
    assert result['profile']['phone'] == '0901234567'
    assert result['profile']['ready'] is False
    assert 'password' not in json.dumps(result['profile'])
    assert client.get('/api/v1/me').status_code == 401
    assert client.get('/api/v1/me', headers={'Authorization': 'Bearer invalid'}).status_code == 401
    path = client.app.state.business_database.path
    with sqlite3.connect(path) as db:
        encoded = db.execute('SELECT password_hash FROM accounts').fetchone()[0]
        assert encoded.startswith('scrypt-v1$') and ' password ' not in encoded
        assert db.execute('SELECT token_hash FROM sessions').fetchone()[0] == token_hash(result['accessToken'])
    # A new app process sees committed data and existing sessions.
    with TestClient(create_app(settings=Settings(), database_path=path)) as second:
        assert second.get('/api/v1/me', headers=headers).status_code == 200
    assert client.post('/api/v1/auth/login', json={'phone': '0901234567', 'password': 'password'}).status_code == 401
    login = client.post('/api/v1/auth/login', json={'phone': '0901234567', 'password': ' password '})
    assert login.status_code == 200
    assert client.post('/api/v1/auth/logout', headers=headers).status_code == 204
    assert client.get('/api/v1/me', headers=headers).status_code == 401
    assert client.get('/api/v1/me', headers=auth(login.json())).status_code == 200


def test_auth_throttle_and_expiry(client):
    result = register(client)
    headers = auth(result)
    with client.app.state.business_database.transaction(write=True) as db:
        db.execute('UPDATE sessions SET expires_at=?', ((now() - timedelta(seconds=1)).isoformat(),))
    assert client.get('/api/v1/me', headers=headers).status_code == 401
    for _ in range(9):
        assert client.post('/api/v1/auth/login', json={'phone': '0901234567', 'password': 'wrong-password'}).status_code == 401
    limited = client.post('/api/v1/auth/login', json={'phone': '0901234567', 'password': 'test password'})
    assert limited.status_code == 429 and limited.headers['retry-after'] == '900'


def test_profile_consent_address_rules_and_ownership(client):
    first = register(client)
    headers = auth(first)
    assert client.post('/api/v1/me/consent', headers=headers,
                       json={'version': '2026-11-23', 'accepted': True}).status_code == 422
    assert book(client, headers).status_code == 403
    assert client.put('/api/v1/me/profile', headers=headers,
                      json={'name': 'An', 'email': 'broken'}).status_code == 422
    client.put('/api/v1/me/profile', headers=headers, json={'name': 'An', 'email': 'an@example.com'})
    home = client.post('/api/v1/me/addresses', headers=headers, json=address_body()).json()
    assert client.delete('/api/v1/me/addresses/' + home['id'], headers=headers).status_code == 409
    work = client.post('/api/v1/me/addresses', headers=headers, json=address_body('Công ty')).json()
    update = address_body('Mới') | {'location': {'latitude': 10.0, 'longitude': 106.0, 'accuracy': 15.0}}
    assert client.put('/api/v1/me/addresses/' + work['id'], headers=headers, json=update).json()['label'] == 'Mới'
    profile = client.post('/api/v1/me/addresses/' + work['id'] + '/default', headers=headers).json()
    assert profile['defaultAddressId'] == work['id']
    assert client.get('/api/v1/me/addresses/' + work['id'], headers=headers).json()['location']['accuracy'] == 15
    stranger = auth(register(client, '0912345678'))
    for method, suffix, payload in [('get', '', None), ('put', '', update), ('delete', '', None), ('post', '/default', None)]:
        response = client.request(method, '/api/v1/me/addresses/' + work['id'] + suffix, headers=stranger, json=payload)
        assert response.status_code == 404
    assert client.delete('/api/v1/me/addresses/' + work['id'], headers=headers).status_code == 204
    assert client.get('/api/v1/me', headers=headers).json()['defaultAddressId'] == home['id']
    assert client.post('/api/v1/me/consent', headers=headers, json={'version': '2026-11-23', 'accepted': False}).status_code == 422
    assert client.post('/api/v1/me/consent', headers=headers, json={'version': '2026-11-23', 'accepted': 1}).status_code == 422
    consent = client.post('/api/v1/me/consent', headers=headers, json={'version': '2026-11-23', 'accepted': True}).json()
    assert consent['ready'] and consent['consent']['acceptedAt']
    assert client.post('/api/v1/me/consent', headers=headers,
                       json={'version': '2026-11-23', 'accepted': True}).json()['consent'] == consent['consent']


def test_address_limit_and_strict_validation(client):
    headers = auth(register(client))
    for i in range(20):
        assert client.post('/api/v1/me/addresses', headers=headers, json=address_body(str(i))).status_code == 201
    assert client.post('/api/v1/me/addresses', headers=headers, json=address_body()).status_code == 409
    invalid = address_body() | {'location': {'latitude': 91.0, 'longitude': 106.0, 'accuracy': 10.0}}
    assert client.post('/api/v1/me/addresses', headers=headers, json=invalid).status_code == 422
    response = client.post('/api/v1/auth/register', json={'phone': 'bad', 'password': 'SECRET', 'role': 'admin'})
    assert response.status_code == 422 and 'SECRET' not in response.text
    assert client.post('/api/v1/auth/register', content=b'x' * 32769,
                       headers={'Content-Type': 'application/json'}).status_code == 413


def test_reminder_crud_isolation_and_overdue_completion(client):
    headers, _ = onboard(client)
    stranger, _ = onboard(client, '0912345678')
    payload = {'text': 'Mua đồ', 'at': (now() + timedelta(days=1)).isoformat()}
    created = client.post('/api/v1/me/reminders', headers=headers, json=payload)
    assert created.status_code == 201
    item = created.json()
    url = '/api/v1/me/reminders/' + item['id']
    assert client.get(url, headers=headers).json() == item
    assert client.get('/api/v1/me/reminders?limit=1&offset=0', headers=headers).json() == [item]
    assert client.get('/api/v1/me/reminders', headers=stranger).json() == []
    for method in ('get', 'put', 'delete'):
        assert client.request(method, url, headers=stranger, json=payload | {'done': True} if method == 'put' else None).status_code == 404
    updated = client.put(url, headers=headers, json=payload | {'text': 'Mua nước', 'done': True})
    assert updated.status_code == 200 and updated.json()['done']
    past = (now() - timedelta(days=1)).isoformat()
    assert client.post('/api/v1/me/reminders', headers=headers, json=payload | {'at': past}).status_code == 422
    assert client.post('/api/v1/me/reminders', headers=headers, json=payload | {'at': '2026-12-01T10:00:00'}).status_code == 422
    with client.app.state.business_database.transaction(write=True) as db:
        db.execute('UPDATE reminders SET at=? WHERE id=?', (past, item['id']))
    assert client.put(url, headers=headers, json=payload | {'at': past, 'done': True}).status_code == 200
    assert client.delete(url, headers=headers).status_code == 204
    assert client.get(url, headers=headers).status_code == 404


def test_orders_price_idempotency_permissions_and_cancellation(client):
    headers, _ = onboard(client)
    stranger, _ = onboard(client, '0912345678')
    body = cinema_body()
    assert book(client, headers, body | {'amount': 1}).status_code == 422
    assert book(client, headers, body | {'seats': ['D5', 'D5']}).status_code == 422
    assert book(client, headers, body | {'seats': ['B4']}).status_code == 409
    assert book(client, headers, body | {'time': '18:00'}).status_code == 409
    created = book(client, headers)
    assert created.status_code == 201, created.text
    item = created.json()
    assert item['amount'] == 130000 and item['status'] == 'saved' and item['paymentStatus'] == 'not_started'
    assert item['snapshot']['contact']['phone'] == '0901234567'
    assert book(client, headers).json() == item
    assert book(client, headers, body | {'seats': ['D7']}).status_code == 409
    assert book(client, stranger).status_code == 409
    availability = client.get('/api/v1/availability/cinema', params={
        'movieId': body['movieId'], 'theater': body['theater'], 'date': body['date'], 'time': body['time']}).json()
    assert 'D5' in availability['reserved']
    url = '/api/v1/me/orders/' + item['id']
    assert client.get(url, headers=stranger).status_code == 404
    assert client.post(url + '/cancel', headers=stranger).status_code == 404
    for method in ('put', 'patch', 'delete'):
        assert client.request(method, url, headers=headers, json={'status': 'completed'}).status_code == 405
    assert client.get('/api/v1/me/orders?kind=bus', headers=headers).json() == []
    assert len(client.get('/api/v1/me/orders?kind=cinema', headers=headers).json()) == 1
    cancelled = client.post(url + '/cancel', headers=headers)
    assert cancelled.status_code == 200 and cancelled.json()['status'] == 'cancelled'
    assert client.post(url + '/cancel', headers=headers).json()['status'] == 'cancelled'
    assert book(client, stranger).status_code == 201


def test_food_snapshot_and_bus_validation(client):
    headers, address = onboard(client)
    contact = cinema_body()['contact']
    food = {'kind': 'food', 'items': [{'productId': 'coffee', 'quantity': 2}], 'fulfillment': 'delivery',
            'addressId': address['id'], 'contact': contact, 'note': 'Ít đá'}
    item = book(client, headers, food).json()
    assert item['amount'] == 93000 and item['snapshot']['address']['detail'] == address['detail']
    client.put('/api/v1/me/addresses/' + address['id'], headers=headers,
               json=address_body() | {'detail': 'Địa chỉ mới'})
    assert client.get('/api/v1/me/orders/' + item['id'], headers=headers).json()['snapshot']['address']['detail'] == address['detail']
    assert book(client, headers, food | {'addressId': None}, 'other-key-01').status_code == 422
    assert book(client, headers, food | {'items': [{'productId': 'unknown', 'quantity': 1}]}, 'other-key-01').status_code == 422
    stranger, other_address = onboard(client, '0912345678')
    assert book(client, headers, food | {'addressId': other_address['id']}, 'other-key-01').status_code == 404
    bus = {'kind': 'bus', 'origin': 'TP. Hồ Chí Minh', 'destination': 'Vũng Tàu', 'date': tomorrow(),
           'tripId': 'morning', 'passengers': 2, 'seats': ['A1', 'B2'], 'contact': contact}
    assert book(client, headers, bus | {'passengers': 1}, 'bus-key-001').status_code == 422
    response = book(client, headers, bus, 'bus-key-001')
    assert response.status_code == 201, response.text
    assert response.json()['amount'] == 560000 and response.json()['snapshot']['trip']['arrival'] == '10:30'
    assert book(client, stranger, bus, 'bus-key-001').status_code == 409
    trips = client.get('/api/v1/availability/bus', params={k: bus[k] for k in ('origin', 'destination', 'date')}).json()['trips']
    assert 'A1' in trips[0]['reserved']
    assert book(client, headers, bus | {'date': '2000-01-01'}, 'bus-key-002').status_code == 422
    assert client.post('/api/v1/catalog/cinema', headers=headers, json={}).status_code == 405


def test_two_concurrent_bookings_only_one_wins(client):
    first, _ = onboard(client)
    second, _ = onboard(client, '0912345678')
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda h: book(client, h), [first, second]))
    assert sorted(r.status_code for r in results) == [201, 409]
    with client.app.state.business_database.transaction() as db:
        assert db.execute('SELECT COUNT(*) FROM orders').fetchone()[0] == 1
        assert db.execute('SELECT COUNT(*) FROM sandbox_seat_claims').fetchone()[0] == 2


def test_past_order_cannot_cancel_and_account_deletion_cascades(client):
    headers, _ = onboard(client)
    stranger, _ = onboard(client, '0912345678')
    item = book(client, headers).json()
    with client.app.state.business_database.transaction(write=True) as db:
        db.execute('UPDATE orders SET scheduled_at=? WHERE id=?', ((now() - timedelta(hours=1)).isoformat(), item['id']))
    assert client.post('/api/v1/me/orders/' + item['id'] + '/cancel', headers=headers).status_code == 409
    assert client.request('DELETE', '/api/v1/me', headers=headers, json={'password': 'wrong-password'}).status_code == 401
    assert client.request('DELETE', '/api/v1/me', headers=headers, json={'password': 'test password'}).status_code == 204
    assert client.get('/api/v1/me', headers=headers).status_code == 401
    assert client.get('/api/v1/me', headers=stranger).status_code == 200
    with client.app.state.business_database.transaction() as db:
        assert db.execute('SELECT COUNT(*) FROM orders').fetchone()[0] == 0
        assert db.execute('SELECT COUNT(*) FROM sandbox_seat_claims').fetchone()[0] == 0
        assert {row['version'] for row in db.execute('SELECT * FROM schema_migrations')} == {'001_initial.sql', '002_partner_sessions.sql'}


def test_cors_and_private_response_headers(client):
    headers = auth(register(client))
    assert client.get('/api/v1/me', headers=headers).headers['cache-control'] == 'no-store'
    response = client.options('/api/v1/me/orders', headers={
        'Origin': 'http://localhost:5173', 'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,idempotency-key,content-type'})
    assert response.status_code == 200
    assert client.get('/api/openapi.json').status_code == 200
