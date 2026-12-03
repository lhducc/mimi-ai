from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
from mimi.cinema_holds import install_cinema_holds


def fixture_app():
    calls = []
    booking = {'id': 1, 'reference': 'CS-QA', 'status': 'PENDING_PAYMENT', 'showtimeId': 51,
               'movieId': 31, 'movieTitle': 'Phim QA', 'cinemaName': 'Cinestar QA',
               'seats': [{'label': 'E5', 'seatId': 105, 'price': 100000}], 'total': 100000,
               'holdExpiresAt': (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat(),
               'customerName': 'DO NOT EXPOSE', 'customerEmail': 'private@example.invalid'}
    def handler(request):
        path = request.url.path
        calls.append((request.method, path))
        if path == '/api/auth/register':
            data = json.loads(request.content)
            assert data['email'].endswith('@sandbox.invalid')
            return httpx.Response(201, json={'id': len(calls)}, headers={'set-cookie': f'CINESTAR_SESSION=session{len(calls)}; Path=/'})
        if path == '/api/showtimes':
            return httpx.Response(200, json=[{'id': 51, 'movieId': 31, 'startsAt': (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(), 'published': True}])
        if path.endswith('/seats'):
            held = ('POST', '/api/bookings/hold') in calls and booking['status'] == 'PENDING_PAYMENT'
            return httpx.Response(200, json={'seats': [{'id': 105, 'row': 'E', 'number': 5, 'state': 'HELD' if held else 'AVAILABLE'}]})
        if path == '/api/bookings/hold':
            assert json.loads(request.content)['seatIds'] == [105]
            return httpx.Response(201, json=booking)
        if path == '/api/bookings/1/cancel':
            booking['status'] = 'CANCELLED'
            return httpx.Response(200, json=booking)
        if path == '/api/bookings/1':
            return httpx.Response(200, json=booking)
        return httpx.Response(404, json={'code': 'NOT_FOUND'})
    gateway = None
    @asynccontextmanager
    async def lifespan(app):
        yield
        await gateway.close()
    app = FastAPI(lifespan=lifespan)
    gateway = install_cinema_holds(app, ('http://localhost:5173',), True, httpx.MockTransport(handler), authenticate=lambda request: 'hold-test-account')
    return app, calls


PAYLOAD = {'branchId': 'cinestar:11', 'movieId': 'cinestar:31', 'sessionId': 'cinestar:51', 'seats': ['E5'], 'requestId': 'qa-hold'}
HEADERS = {'origin': 'http://localhost:5173'}


def test_hold_maps_trusted_seat_ids_is_idempotent_and_can_be_cancelled():
    app, calls = fixture_app()
    with TestClient(app) as client:
        reply = client.post('/api/cinema/holds', json=PAYLOAD, headers=HEADERS)
        assert reply.status_code == 200
        assert 'httponly' in reply.headers['set-cookie'].lower()
        assert reply.json()['status'] == 'PENDING_PAYMENT'
        assert 'customerName' not in reply.json() and 'customerEmail' not in reply.json()
        again = client.post('/api/cinema/holds', json=PAYLOAD, headers=HEADERS)
        assert again.json()['id'] == reply.json()['id']
        assert calls.count(('POST', '/api/bookings/hold')) == 1
        assert client.get('/api/cinema/holds/current').json()['reference'] == 'CS-QA'
        assert client.post('/api/cinema/holds/1/cancel', headers=HEADERS).json()['status'] == 'CANCELLED'


def test_hold_cannot_be_created_cross_origin_or_cancelled_by_another_browser():
    app, calls = fixture_app()
    with TestClient(app) as owner:
        assert owner.post('/api/cinema/holds', json=PAYLOAD).status_code == 403
        assert not calls
        assert owner.post('/api/cinema/holds', json=PAYLOAD, headers=HEADERS).status_code == 200
        with TestClient(app) as other:
            assert other.post('/api/cinema/holds/1/cancel', headers=HEADERS).status_code == 404
            assert other.post('/api/cinema/holds', json=PAYLOAD, headers=HEADERS).status_code == 409
        assert calls.count(('POST', '/api/bookings/hold')) == 1


def test_hold_rejects_invalid_namespaces_and_duplicate_seats():
    app, calls = fixture_app()
    with TestClient(app) as client:
        assert client.post('/api/cinema/holds', json={**PAYLOAD, 'sessionId': 'cgv:51'}, headers=HEADERS).status_code == 422
        assert client.post('/api/cinema/holds', json={**PAYLOAD, 'seats': ['E5', 'E5']}, headers=HEADERS).status_code == 400
        assert ('POST', '/api/bookings/hold') not in calls
