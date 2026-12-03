from dataclasses import dataclass, field
from datetime import datetime, timezone


def now():
    return datetime.now(timezone.utc)


class BusinessError(Exception):
    def __init__(self, code, message, status=409):
        self.code, self.message, self.status = code, message, status
        super().__init__(message)


@dataclass(frozen=True)
class Account:
    id: str
    phone: str
    password_hash: str = field(repr=False)
    name: str = ''
    email: str = ''
    default_address_id: str | None = None
    consent_version: str | None = None
    consent_at: str | None = None
    created_at: str = ''


@dataclass(frozen=True)
class Address:
    id: str
    account_id: str
    label: str
    detail: str
    area: str
    latitude: float | None
    longitude: float | None
    accuracy: float | None


@dataclass(frozen=True)
class Reminder:
    id: str
    account_id: str
    text: str
    at: str
    done: bool
    end_at: str | None = None


@dataclass(frozen=True)
class Order:
    id: str
    account_id: str
    kind: str
    status: str
    amount: int
    snapshot: dict
    created_at: str
    scheduled_at: str | None
    cancelled_at: str | None
    idempotency_key: str
    request_hash: str
