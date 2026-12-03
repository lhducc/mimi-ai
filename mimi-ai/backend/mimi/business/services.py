"""Business rules and transaction boundaries. No FastAPI imports."""
from dataclasses import replace
from datetime import timedelta, timezone, datetime
import hashlib
import json
import secrets
import sqlite3
from uuid import uuid4, uuid5, NAMESPACE_URL
from . import repositories as repo
from .dto import POLICY_VERSION
from .entities import Account, Address, Reminder, Order, BusinessError, now
from .security import password_hash, verify_password, token_hash, DUMMY_HASH


def required(entity):
    if entity is None:
        raise BusinessError('NOT_FOUND', 'Không tìm thấy dữ liệu.', 404)
    return entity


def address_view(item):
    return {'id': item.id, 'label': item.label, 'detail': item.detail, 'area': item.area,
            'location': {'latitude': item.latitude, 'longitude': item.longitude, 'accuracy': item.accuracy}
            if item.latitude is not None else None}


def profile_view(connection, owner):
    account = required(repo.Accounts(connection).get(owner))
    addresses = repo.Addresses(connection).list(owner)
    default = next((a for a in addresses if a.id == account.default_address_id), None)
    return {'id': account.id, 'phone': account.phone, 'name': account.name, 'email': account.email,
            'area': default.area if default else '', 'addresses': [address_view(a) for a in addresses],
            'defaultAddressId': account.default_address_id,
            'consent': {'version': account.consent_version, 'acceptedAt': account.consent_at}
            if account.consent_version else None,
            'ready': bool(account.name and account.email and default and account.consent_version == POLICY_VERSION)}


def reminder_view(item):
    return {'id': item.id, 'text': item.text, 'at': item.at, 'endAt': item.end_at, 'done': item.done}


def order_view(item):
    return {'id': item.id, 'kind': item.kind, 'status': item.status, 'amount': item.amount,
            'createdAt': item.created_at, 'scheduledAt': item.scheduled_at, 'cancelledAt': item.cancelled_at,
            'demo': True, 'paymentStatus': 'not_started', 'snapshot': item.snapshot}


class AuthService:
    def __init__(self, database):
        self.db = database

    def limit(self, phone, client):
        # A separate committed transaction preserves failed attempts on rollback.
        at = now()
        with self.db.transaction(write=True) as connection:
            sessions = repo.Sessions(connection)
            scopes = [(f'phone:{phone}', 10), (f'client:{client}', 60)]
            allowed = [sessions.attempt(scope, at.isoformat(), (at + timedelta(minutes=15)).isoformat(), limit)
                       for scope, limit in scopes]
        if not all(allowed):
            raise BusinessError('AUTH_RATE_LIMIT', 'Thử lại sau ít phút.', 429)

    def authenticate(self, token):
        if not token or len(token) > 256:
            raise BusinessError('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401)
        with self.db.transaction() as connection:
            owner = repo.Sessions(connection).owner(token_hash(token), now().isoformat())
        if not owner:
            raise BusinessError('UNAUTHORIZED', 'Phiên đã hết hạn. Vui lòng đăng nhập.', 401)
        return owner

    def credentials(self, data, client, registration=False):
        self.limit(data.phone, client)
        with self.db.transaction(write=True) as connection:
            accounts = repo.Accounts(connection)
            account = accounts.by_phone(data.phone)
            if registration:
                if account:
                    raise BusinessError('PHONE_EXISTS', 'Số điện thoại đã có tài khoản.')
                account = Account(str(uuid4()), data.phone, password_hash(data.password), created_at=now().isoformat())
                accounts.create(account)
            elif not verify_password(data.password, account.password_hash if account else DUMMY_HASH) or not account:
                raise BusinessError('INVALID_CREDENTIALS', 'Số điện thoại hoặc mật khẩu không đúng.', 401)
            token = secrets.token_urlsafe(32)
            expiry = now() + timedelta(hours=24)
            repo.Sessions(connection).create(token_hash(token), account.id, expiry.isoformat(), now().isoformat())
            return {'accessToken': token, 'tokenType': 'bearer', 'expiresAt': expiry.isoformat(),
                    'profile': profile_view(connection, account.id)}

    def logout(self, token):
        with self.db.transaction(write=True) as connection:
            repo.Sessions(connection).delete(token_hash(token))

    def delete_account(self, owner, password, client):
        with self.db.transaction() as connection:
            phone = required(repo.Accounts(connection).get(owner)).phone
        self.limit(phone, client)
        with self.db.transaction(write=True) as connection:
            account = required(repo.Accounts(connection).get(owner))
            if not verify_password(password, account.password_hash):
                raise BusinessError('INVALID_CREDENTIALS', 'Mật khẩu không đúng.', 401)
            # Local sandbox data only: cascade removes private data, sessions and seat claims.
            repo.Accounts(connection).delete(owner)


class AccountService:
    def __init__(self, database):
        self.db = database

    def profile(self, owner):
        with self.db.transaction() as connection:
            return profile_view(connection, owner)

    def update(self, owner, data):
        with self.db.transaction(write=True) as connection:
            required(repo.Accounts(connection).get(owner))
            repo.Accounts(connection).profile(owner, data.name, data.email)
            return profile_view(connection, owner)

    def setup(self, owner, data):
        with self.db.transaction(write=True) as connection:
            accounts = repo.Accounts(connection)
            account = required(accounts.get(owner))
            addresses = repo.Addresses(connection)
            ids = [item.id for item in data.addresses]
            if len(ids) != len(set(ids)) or (data.defaultAddressId and data.defaultAddressId not in ids):
                raise BusinessError('INVALID_ADDRESSES', 'Kiểm tra địa chỉ mặc định.', 422)
            if account.consent_version and not ids:
                raise BusinessError('LAST_ADDRESS', 'Cần giữ ít nhất một địa chỉ.', 422)
            accounts.profile(owner, data.name, data.email)
            for item in data.addresses:
                if addresses.belongs_to_other(owner, item.id):
                    raise BusinessError('INVALID_ADDRESSES', 'Địa chỉ không hợp lệ.', 422)
                location = item.location
                addresses.save(Address(item.id, owner, item.label, item.detail, item.area,
                    location.latitude if location else None, location.longitude if location else None,
                    location.accuracy if location else None))
            accounts.default_address(owner, data.defaultAddressId or (ids[0] if ids else None))
            for old in addresses.list(owner):
                if old.id not in ids:
                    addresses.delete(owner, old.id)
            if data.acceptedPolicy and account.consent_version != POLICY_VERSION:
                if not ids:
                    raise BusinessError('ONBOARDING_INCOMPLETE', 'Cần thêm địa chỉ.', 422)
                accounts.consent(owner, POLICY_VERSION, now().isoformat())
            return profile_view(connection, owner)

    def consent(self, owner, data):
        with self.db.transaction(write=True) as connection:
            profile = profile_view(connection, owner)
            if not profile['name'] or not profile['email'] or not profile['addresses']:
                raise BusinessError('ONBOARDING_INCOMPLETE', 'Hoàn tất hồ sơ và địa chỉ trước khi đồng ý.', 422)
            if not profile['consent'] or profile['consent']['version'] != data.version:
                repo.Accounts(connection).consent(owner, data.version, now().isoformat())
            return profile_view(connection, owner)

    def addresses(self, owner):
        with self.db.transaction() as connection:
            return [address_view(a) for a in repo.Addresses(connection).list(owner)]

    def address(self, owner, item_id):
        with self.db.transaction() as connection:
            return address_view(required(repo.Addresses(connection).get(owner, item_id)))

    def save_address(self, owner, data, item_id=None):
        with self.db.transaction(write=True) as connection:
            account = required(repo.Accounts(connection).get(owner))
            addresses = repo.Addresses(connection)
            if item_id:
                required(addresses.get(owner, item_id))
            elif len(addresses.list(owner)) >= 20:
                raise BusinessError('ADDRESS_LIMIT', 'Tối đa 20 địa chỉ.')
            location = data.location
            item = Address(item_id or str(uuid4()), owner, data.label, data.detail, data.area,
                           location.latitude if location else None, location.longitude if location else None,
                           location.accuracy if location else None)
            addresses.save(item)
            if not account.default_address_id:
                repo.Accounts(connection).default_address(owner, item.id)
            return address_view(item)

    def default_address(self, owner, item_id):
        with self.db.transaction(write=True) as connection:
            required(repo.Addresses(connection).get(owner, item_id))
            repo.Accounts(connection).default_address(owner, item_id)
            return profile_view(connection, owner)

    def delete_address(self, owner, item_id):
        with self.db.transaction(write=True) as connection:
            addresses = repo.Addresses(connection)
            required(addresses.get(owner, item_id))
            remaining = [a for a in addresses.list(owner) if a.id != item_id]
            if not remaining:
                raise BusinessError('LAST_ADDRESS', 'Cần giữ ít nhất một địa chỉ.')
            account = required(repo.Accounts(connection).get(owner))
            if account.default_address_id == item_id:
                repo.Accounts(connection).default_address(owner, remaining[0].id)
            addresses.delete(owner, item_id)


class ReminderService:
    def __init__(self, database):
        self.db = database

    def list(self, owner, limit, offset):
        with self.db.transaction() as connection:
            return [reminder_view(r) for r in repo.Reminders(connection).list(owner, limit, offset)]

    def assistant_context(self, owner):
        since = (now() - timedelta(minutes=30)).isoformat()
        with self.db.transaction() as connection:
            result = []
            vietnam = timezone(timedelta(hours=7))
            for item in repo.Reminders(connection).upcoming(owner, since):
                start = datetime.fromisoformat(item.at).astimezone(vietnam)
                end = datetime.fromisoformat(item.end_at).astimezone(vietnam) if item.end_at else None
                result.append({'id': item.id, 'text': item.text, 'at': start.isoformat(),
                    'endAt': end.isoformat() if end else None, 'timeZone': 'Asia/Ho_Chi_Minh',
                    'atLocal': start.strftime('%H:%M ngày %d/%m/%Y'),
                    'endLocal': end.strftime('%H:%M ngày %d/%m/%Y') if end else None})
            return result

    def get(self, owner, item_id):
        with self.db.transaction() as connection:
            return reminder_view(required(repo.Reminders(connection).get(owner, item_id)))

    def save(self, owner, data, item_id=None):
        with self.db.transaction(write=True) as connection:
            if not profile_view(connection, owner)['ready']:
                raise BusinessError('ONBOARDING_REQUIRED', 'Vui lòng hoàn tất hồ sơ.', 403)
            repository = repo.Reminders(connection)
            if not item_id and data.clientId:
                retry_id = str(uuid5(NAMESPACE_URL, owner + ':' + data.clientId))
                existing = repository.get(owner, retry_id)
                if existing:
                    same = (existing.text == data.text and existing.at == data.at.astimezone(timezone.utc).isoformat()
                            and existing.end_at == (data.endAt.astimezone(timezone.utc).isoformat() if data.endAt else None))
                    if not same:
                        raise BusinessError('IDEMPOTENCY_CONFLICT', 'Yêu cầu này đã được lưu với nội dung khác.')
                    return reminder_view(existing)
            else:
                retry_id = None
            old = required(repository.get(owner, item_id)) if item_id else None
            at = data.at.astimezone(timezone.utc)
            # Allow completing an overdue reminder without rescheduling it.
            if (not old or old.at != at.isoformat()) and at <= now():
                raise BusinessError('PAST_REMINDER', 'Thời gian nhắc phải ở tương lai.', 422)
            end = data.endAt.astimezone(timezone.utc) if data.endAt else None
            if end and end <= at:
                raise BusinessError('INVALID_INTERVAL', 'Giờ kết thúc phải sau giờ bắt đầu.', 422)
            item = Reminder(item_id or retry_id or str(uuid4()), owner, data.text, at.isoformat(),
                            data.done if old else False, end.isoformat() if end else None)
            repository.save(item)
            return reminder_view(item)

    def delete(self, owner, item_id):
        with self.db.transaction(write=True) as connection:
            required(repo.Reminders(connection).get(owner, item_id))
            repo.Reminders(connection).delete(owner, item_id)


class OrderService:
    def __init__(self, database, sandbox):
        self.db, self.sandbox = database, sandbox

    def list(self, owner, kind, limit, offset):
        with self.db.transaction() as connection:
            return [order_view(o) for o in repo.Orders(connection).list(owner, kind, limit, offset)]

    def get(self, owner, item_id):
        with self.db.transaction() as connection:
            return order_view(required(repo.Orders(connection).get(owner, item_id)))

    def create(self, owner, data, key):
        fingerprint = hashlib.sha256(json.dumps(data.model_dump(mode='json'), sort_keys=True,
                                                ensure_ascii=False).encode('utf-8')).hexdigest()
        with self.db.transaction(write=True) as connection:
            if not profile_view(connection, owner)['ready']:
                raise BusinessError('ONBOARDING_REQUIRED', 'Vui lòng hoàn tất hồ sơ.', 403)
            orders = repo.Orders(connection)
            old = orders.by_key(owner, key)
            if old:
                if old.request_hash != fingerprint:
                    raise BusinessError('IDEMPOTENCY_CONFLICT', 'Mã yêu cầu đã dùng cho nội dung khác.')
                return order_view(old)
            address = None
            if data.kind == 'food' and data.addressId:
                address = address_view(required(repo.Addresses(connection).get(owner, data.addressId)))
            quote = self.sandbox.quote(data, address)
            if quote.resource and set(quote.seats).intersection(orders.claims(quote.resource)):
                raise BusinessError('SEAT_UNAVAILABLE', 'Chỗ đã có người chọn.')
            item = Order(str(uuid4()), owner, data.kind, 'saved', quote.amount, quote.snapshot,
                         now().isoformat(), quote.scheduled_at, None, key, fingerprint)
            orders.create(item)
            if quote.resource:
                try:
                    orders.claim(quote.resource, quote.seats, item.id)
                except sqlite3.IntegrityError as error:
                    raise BusinessError('SEAT_UNAVAILABLE', 'Chỗ đã có người chọn.') from error
            return order_view(item)

    def cancel(self, owner, item_id):
        with self.db.transaction(write=True) as connection:
            orders = repo.Orders(connection)
            item = required(orders.get(owner, item_id))
            if item.status == 'cancelled':
                return order_view(item)
            if item.status != 'saved' or (item.scheduled_at and datetime.fromisoformat(item.scheduled_at) <= now()):
                raise BusinessError('CANNOT_CANCEL', 'Đơn không còn được phép hủy.')
            at = now().isoformat()
            orders.cancel(owner, item.id, at)
            return order_view(replace(item, status='cancelled', cancelled_at=at))

    def cinema_availability(self, movie_id, theater, day, time):
        _, reserved = self.sandbox.cinema_session(movie_id, theater, time)
        self.sandbox.departure(day, time)
        resource = self.sandbox.resource('cinema', movie_id, theater, str(day), time)
        with self.db.transaction() as connection:
            reserved.update(repo.Orders(connection).claims(resource))
        return {'demo': True, 'reserved': sorted(reserved), 'available': 60 - len(reserved)}

    def bus_availability(self, origin, destination, day):
        trips = []
        for fixture in self.sandbox.catalog['busTrips']:
            try:
                trip = self.sandbox.bus_trip(origin, destination, fixture['id'])
                self.sandbox.departure(day, trip['time'])
            except BusinessError as error:
                if error.code == 'INVALID_DEPARTURE':
                    continue
                if error.code == 'UNKNOWN_ROUTE':
                    return {'demo': True, 'trips': []}
                raise
            resource = self.sandbox.resource('bus', origin, destination, str(day), trip['id'])
            with self.db.transaction() as connection:
                trip['reserved'] = sorted(set(trip['reserved']) | set(repo.Orders(connection).claims(resource)))
            trip['available'] = 12 - len(trip['reserved'])
            trips.append(trip)
        return {'demo': True, 'date': str(day), 'trips': trips}
