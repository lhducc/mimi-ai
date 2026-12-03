"""HTTP controllers: validation/authentication → services → response DTOs."""
from datetime import date
from typing import Annotated, Literal
from fastapi import APIRouter, Depends, Header, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from . import dto
from .database import Database
from .entities import BusinessError
from .sandbox import Sandbox
from .services import AuthService, AccountService, ReminderService, OrderService

bearer = HTTPBearer(auto_error=False)
Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0, le=100000)]


class BusinessRequestLimit:
    """Bound bodies even without Content-Length, before JSON parsing or validation."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or not scope['path'].startswith('/api/v1'):
            return await self.app(scope, receive, send)
        packets, size = [], 0
        while True:
            packet = await receive()
            if packet['type'] == 'http.disconnect':
                return
            size += len(packet.get('body', b''))
            if size > 32768:
                response = JSONResponse({'error': {'code': 'BODY_TOO_LARGE', 'message': 'Dữ liệu quá lớn.'}}, 413)
                return await response(scope, receive, send)
            packets.append(packet)
            if not packet.get('more_body', False):
                break

        async def replay():
            return packets.pop(0) if packets else await receive()

        async def private_send(message):
            if message['type'] == 'http.response.start':
                message.setdefault('headers', []).extend([(b'cache-control', b'no-store'),
                                                         (b'x-content-type-options', b'nosniff')])
            await send(message)

        await self.app(scope, replay, private_send)


def install_business(app, database_path):
    database = Database(database_path)
    app.state.business_database = database
    auth = AuthService(database)
    accounts = AccountService(database)
    reminders = ReminderService(database)
    sandbox = Sandbox()
    orders = OrderService(database, sandbox)
    router = APIRouter(prefix='/api/v1')
    app.add_middleware(BusinessRequestLimit)

    @app.exception_handler(BusinessError)
    async def business_error(request, error):
        headers = {'WWW-Authenticate': 'Bearer'} if error.status == 401 else {}
        if error.status == 429:
            headers['Retry-After'] = '900'
        return JSONResponse({'error': {'code': error.code, 'message': error.message}}, error.status, headers=headers)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request, error):
        # Never echo the request body, password, bearer token or Pydantic ctx.
        fields = [{'path': '.'.join(str(p) for p in e['loc']), 'message': e['msg']} for e in error.errors()]
        return JSONResponse({'error': {'code': 'VALIDATION_ERROR', 'message': 'Dữ liệu không hợp lệ.',
                                       'fields': fields}}, 422)

    def token(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
        return credentials.credentials if credentials else ''

    def owner(value: Annotated[str, Depends(token)]):
        return auth.authenticate(value)

    Owner = Annotated[str, Depends(owner)]
    Token = Annotated[str, Depends(token)]

    def client(request):
        # Do not trust X-Forwarded-For from an arbitrary local HTTP client.
        return request.client.host if request.client else 'unknown'

    @router.post('/auth/register', response_model=dto.AuthView, status_code=201, tags=['Auth'])
    def register(data: dto.Credentials, request: Request):
        return auth.credentials(data, client(request), registration=True)

    @router.post('/auth/login', response_model=dto.AuthView, tags=['Auth'])
    def login(data: dto.Credentials, request: Request):
        return auth.credentials(data, client(request))

    @router.post('/auth/logout', status_code=204, tags=['Auth'])
    def logout(account: Owner, value: Token):
        auth.logout(value)
        return Response(status_code=204)

    @router.get('/me', response_model=dto.ProfileView, tags=['Account'])
    def profile(account: Owner):
        return accounts.profile(account)

    @router.put('/me/profile', response_model=dto.ProfileView, tags=['Account'])
    def update_profile(data: dto.ProfileUpdate, account: Owner):
        return accounts.update(account, data)

    @router.put('/me/setup', response_model=dto.ProfileView, tags=['Account'])
    def setup_account(data: dto.AccountSetup, account: Owner):
        return accounts.setup(account, data)

    @router.post('/me/consent', response_model=dto.ProfileView, tags=['Account'])
    def consent(data: dto.ConsentInput, account: Owner):
        return accounts.consent(account, data)

    @router.delete('/me', status_code=204, tags=['Account'])
    def delete_account(data: dto.PasswordConfirmation, request: Request, account: Owner):
        auth.delete_account(account, data.password, client(request))
        return Response(status_code=204)

    @router.get('/me/addresses', response_model=list[dto.AddressView], tags=['Addresses'])
    def addresses(account: Owner):
        return accounts.addresses(account)

    @router.get('/me/addresses/{item_id}', response_model=dto.AddressView, tags=['Addresses'])
    def address(item_id: str, account: Owner):
        return accounts.address(account, item_id)

    @router.post('/me/addresses', response_model=dto.AddressView, status_code=201, tags=['Addresses'])
    def create_address(data: dto.AddressInput, account: Owner):
        return accounts.save_address(account, data)

    @router.put('/me/addresses/{item_id}', response_model=dto.AddressView, tags=['Addresses'])
    def update_address(item_id: str, data: dto.AddressInput, account: Owner):
        return accounts.save_address(account, data, item_id)

    @router.post('/me/addresses/{item_id}/default', response_model=dto.ProfileView, tags=['Addresses'])
    def default_address(item_id: str, account: Owner):
        return accounts.default_address(account, item_id)

    @router.delete('/me/addresses/{item_id}', status_code=204, tags=['Addresses'])
    def delete_address(item_id: str, account: Owner):
        accounts.delete_address(account, item_id)
        return Response(status_code=204)

    @router.get('/me/reminders', response_model=list[dto.ReminderView], tags=['Reminders'])
    def list_reminders(account: Owner, limit: Limit = 50, offset: Offset = 0):
        return reminders.list(account, limit, offset)

    @router.get('/me/reminders/{item_id}', response_model=dto.ReminderView, tags=['Reminders'])
    def get_reminder(item_id: str, account: Owner):
        return reminders.get(account, item_id)

    @router.post('/me/reminders', response_model=dto.ReminderView, status_code=201, tags=['Reminders'])
    def create_reminder(data: dto.ReminderInput, account: Owner):
        return reminders.save(account, data)

    @router.put('/me/reminders/{item_id}', response_model=dto.ReminderView, tags=['Reminders'])
    def update_reminder(item_id: str, data: dto.ReminderUpdate, account: Owner):
        return reminders.save(account, data, item_id)

    @router.delete('/me/reminders/{item_id}', status_code=204, tags=['Reminders'])
    def delete_reminder(item_id: str, account: Owner):
        reminders.delete(account, item_id)
        return Response(status_code=204)

    @router.get('/catalog/{service}', tags=['Partner sandbox'])
    def catalog(service: Literal['cinema', 'bus', 'highlands']):
        from ..partner_services import live_services_enabled, service_catalog
        if service != 'cinema' and live_services_enabled():
            return {'demo': True, **service_catalog(service)}
        return sandbox.read(service)

    @router.get('/availability/cinema', tags=['Partner sandbox'])
    def cinema(movieId: Annotated[str, Query(max_length=250)], theater: Annotated[str, Query(max_length=250)],
               date: date, time: Annotated[str, Query(pattern=r'^\d{2}:\d{2}$')]):
        return orders.cinema_availability(movieId, theater, date, time)

    @router.get('/availability/bus', tags=['Partner sandbox'])
    def bus(origin: Annotated[str, Query(max_length=250)], destination: Annotated[str, Query(max_length=250)], date: date):
        return orders.bus_availability(origin, destination, date)

    @router.get('/me/orders', response_model=list[dto.OrderView], tags=['Orders'])
    def list_orders(account: Owner, kind: Literal['cinema', 'bus', 'food'] | None = None,
                    limit: Limit = 50, offset: Offset = 0):
        return orders.list(account, kind, limit, offset)

    @router.get('/me/orders/{item_id}', response_model=dto.OrderView, tags=['Orders'])
    def get_order(item_id: str, account: Owner):
        return orders.get(account, item_id)

    @router.post('/me/orders', response_model=dto.OrderView, status_code=201, tags=['Orders'])
    def create_order(data: dto.OrderInput, account: Owner,
                     idempotency_key: Annotated[str, Header(min_length=8, max_length=128,
                                                          pattern=r'^[A-Za-z0-9_-]+$')]):
        return orders.create(account, data, idempotency_key)

    @router.post('/me/orders/{item_id}/cancel', response_model=dto.OrderView, tags=['Orders'])
    def cancel_order(item_id: str, account: Owner):
        return orders.cancel(account, item_id)

    app.include_router(router)
