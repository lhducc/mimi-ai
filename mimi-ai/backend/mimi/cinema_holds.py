"""Cinestar LOCAL SANDBOX holds, separate from production/customer authentication.

An opt-in browser session owns a synthetic sandbox customer and its own partner
cookie jar. No profile/contact/password is forwarded from MiMi or sent to an LLM.
The opaque HttpOnly cookie binds reads/cancellations to that browser session.
"""
from .business.access import require_account
import asyncio
from dataclasses import dataclass, field
from datetime import datetime, timezone
import secrets
from typing import Annotated
import httpx
from fastapi import HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

COOKIE = 'mimi_cinestar_hold'
BASE = 'http://127.0.0.1:8088'


class HoldRequest(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    branchId: Annotated[str, Field(pattern=r'^cinestar:[1-9]\d*$')]
    movieId: Annotated[str, Field(pattern=r'^cinestar:[1-9]\d*$')]
    sessionId: Annotated[str, Field(pattern=r'^cinestar:[1-9]\d*$')]
    seats: Annotated[list[Annotated[str, Field(pattern=r'^[A-Z]{1,3}\d{1,3}$')]], Field(min_length=1, max_length=8)]
    requestId: Annotated[str, Field(pattern=r'^[a-zA-Z0-9_-]{1,64}$')]


def public_booking(raw):
    # Never include customerName/customerEmail, partner cookies or userId in UI/AI context.
    keys = ('id', 'reference', 'status', 'showtimeId', 'movieId', 'movieTitle', 'cinemaName',
            'hallName', 'startsAt', 'seats', 'seatsTotal', 'total', 'holdExpiresAt', 'serverTime')
    return {key: raw[key] for key in keys if key in raw}


@dataclass
class BrowserSession:
    client: httpx.AsyncClient
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    booking: dict | None = None
    fingerprint: tuple | None = None
    request_id: str | None = None
    uncertain: bool = False


class CinestarHolds:
    def __init__(self, enabled=False, transport=None):
        self.enabled, self.transport = enabled, transport
        self.sessions: dict[str, BrowserSession] = {}

    async def call(self, state, method, path, **kwargs):
        try:
            reply = await state.client.request(method, path, **kwargs)
        except httpx.HTTPError:
            raise HTTPException(503, detail='SANDBOX_UNAVAILABLE') from None
        if not reply.is_success:
            code = 'SANDBOX_REJECTED'
            try:
                code = str(reply.json().get('code', code))[:80]
            except ValueError:
                pass
            raise HTTPException(reply.status_code if reply.status_code in (400, 401, 403, 404, 409, 429) else 502, detail=code)
        return reply.json() if reply.content else None

    async def browser(self, request, response, create=False):
        if not self.enabled:
            raise HTTPException(503, detail='HOLDS_NOT_ENABLED')
        token = request.cookies.get(COOKIE, '')
        if token in self.sessions:
            return self.sessions[token]
        if not create:
            return None
        if len(self.sessions) >= 128:
            raise HTTPException(503, detail='SANDBOX_SESSION_LIMIT')
        client = httpx.AsyncClient(base_url=BASE, timeout=12, follow_redirects=False, transport=self.transport)
        state = BrowserSession(client)
        try:
            await self.call(state, 'POST', '/api/auth/register', json={
                'email': f'mimi-{secrets.token_hex(12)}@sandbox.invalid',
                'password': secrets.token_urlsafe(24), 'fullName': 'Khách MiMi', 'phone': '',
            })
        except Exception:
            await client.aclose()
            raise
        token = secrets.token_urlsafe(32)
        self.sessions[token] = state
        response.set_cookie(COOKIE, token, httponly=True, samesite='strict',
                            secure=request.url.scheme == 'https')
        return state

    async def current(self, state):
        if state.uncertain:
            # A timed-out POST may have committed. Reconcile, never blindly replay it.
            bookings = await self.call(state, 'GET', '/api/my/bookings')
            match = next((booking for booking in bookings
                          if booking['showtimeId'] == state.fingerprint[2]
                          and tuple(sorted(seat['label'] for seat in booking['seats'])) == state.fingerprint[3]), None)
            if match:
                state.booking, state.uncertain = public_booking(match), False
            else:
                raise HTTPException(409, detail='HOLD_STATUS_UNKNOWN')
        if state.booking:
            state.booking = public_booking(await self.call(state, 'GET', f'/api/bookings/{state.booking["id"]}'))
        return state.booking

    async def hold(self, state, body):
        branch, movie, show = (int(value.split(':')[1]) for value in (body.branchId, body.movieId, body.sessionId))
        fingerprint = (branch, movie, show, tuple(sorted(body.seats)))
        if len(set(body.seats)) != len(body.seats):
            raise HTTPException(400, detail='DUPLICATE_SEATS')
        async with state.lock:
            current = await self.current(state)
            if current and current['status'] == 'PENDING_PAYMENT':
                if state.fingerprint == fingerprint:
                    return current
                raise HTTPException(409, detail='CANCEL_EXISTING_HOLD_FIRST')
            if body.requestId == state.request_id:
                raise HTTPException(409, detail='HOLD_ATTEMPT_ALREADY_FINISHED')
            shows = await self.call(state, 'GET', f'/api/showtimes?cinemaId={branch}')
            target = next((item for item in shows if item['id'] == show and item['movieId'] == movie), None)
            if not target or target.get('published') is False or datetime.fromisoformat(target['startsAt'].replace('Z', '+00:00')) <= datetime.now(timezone.utc):
                raise HTTPException(409, detail='SHOWTIME_UNAVAILABLE')
            layout = await self.call(state, 'GET', f'/api/showtimes/{show}/seats')
            seats = {f'{seat["row"]}{seat["number"]}': seat for seat in layout['seats']}
            if any(label not in seats or seats[label].get('state') != 'AVAILABLE' for label in body.seats):
                raise HTTPException(409, detail='SEAT_UNAVAILABLE')
            state.fingerprint, state.request_id = fingerprint, body.requestId
            state.uncertain = True
            try:
                result = await self.call(state, 'POST', '/api/bookings/hold', json={
                    'cinemaId': branch, 'showtimeId': show, 'seatIds': [seats[label]['id'] for label in body.seats],
                })
            except HTTPException as error:
                if error.status_code < 500:
                    state.uncertain = False
                raise
            state.booking, state.uncertain = public_booking(result), False
            return state.booking

    async def close(self):
        await asyncio.gather(*(state.client.aclose() for state in self.sessions.values()))


def install_cinema_holds(app, origins, enabled=False, transport=None, authenticate=require_account):
    gateway = CinestarHolds(enabled, transport)
    app.state.cinema_holds = gateway

    def trusted(request):
        authenticate(request)
        if request.headers.get('origin') not in origins:
            raise HTTPException(403, detail='UNTRUSTED_ORIGIN')

    @app.get('/api/cinema/holds/config')
    async def config():
        return {'enabled': enabled, 'partner': 'cinestar', 'mode': 'local-sandbox'}

    @app.post('/api/cinema/holds')
    async def hold(body: HoldRequest, request: Request, response: Response):
        trusted(request)
        state = await gateway.browser(request, response, create=True)
        try:
            return await gateway.hold(state, body)
        except HTTPException as error:
            # Keep the browser binding even if the partner commit timed out.
            failed = JSONResponse({'detail': error.detail}, status_code=error.status_code)
            if 'set-cookie' in response.headers:
                failed.headers.append('set-cookie', response.headers['set-cookie'])
            return failed

    @app.get('/api/cinema/holds/current')
    async def current(request: Request, response: Response):
        authenticate(request)
        state = await gateway.browser(request, response)
        if not state:
            return None
        async with state.lock:
            return await gateway.current(state)

    @app.post('/api/cinema/holds/{booking_id}/cancel')
    async def cancel(booking_id: int, request: Request, response: Response):
        trusted(request)
        state = await gateway.browser(request, response)
        if not state or not state.booking or state.booking['id'] != booking_id:
            raise HTTPException(404, detail='HOLD_NOT_FOUND')
        async with state.lock:
            result = await gateway.call(state, 'POST', f'/api/bookings/{booking_id}/cancel')
            state.booking = public_booking(result)
            return state.booking

    return gateway
