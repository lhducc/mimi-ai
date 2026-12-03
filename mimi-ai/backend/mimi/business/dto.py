"""HTTP contracts. Entities and password/session hashes never serialize directly."""
from datetime import date, datetime
import re
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

POLICY_VERSION = '2026-12-03'
Text = Annotated[str, Field(min_length=1, max_length=250)]
Name = Annotated[str, Field(min_length=1, max_length=60)]
Password = Annotated[str, Field(min_length=6, max_length=128)]


def phone_number(value):
    value = re.sub(r'[\s().-]', '', value)
    if value.startswith('+84'):
        value = '0' + value[3:]
    if not re.fullmatch(r'0[35789]\d{8}', value, flags=re.ASCII):
        raise ValueError('Số điện thoại Việt Nam không hợp lệ.')
    return value


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True, str_strip_whitespace=True, allow_inf_nan=False)


class Credentials(Input):
    phone: Annotated[str, Field(max_length=30)]
    password: Password

    @field_validator('phone')
    @classmethod
    def normalize_phone(cls, value):
        return phone_number(value)

    # Password whitespace is significant.
    model_config = ConfigDict(extra='forbid', strict=True, str_strip_whitespace=False)


class PasswordConfirmation(Input):
    model_config = ConfigDict(extra='forbid', strict=True, str_strip_whitespace=False)
    password: Password


class ProfileUpdate(Input):
    name: Name
    email: Annotated[str, Field(min_length=3, max_length=254)]

    @field_validator('email')
    @classmethod
    def email_format(cls, value):
        if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', value):
            raise ValueError('Email không hợp lệ.')
        return value


class Location(Input):
    latitude: Annotated[float, Field(ge=-90, le=90)]
    longitude: Annotated[float, Field(ge=-180, le=180)]
    accuracy: Annotated[float, Field(ge=0, le=100000)]


class AddressInput(Input):
    label: Annotated[str, Field(min_length=1, max_length=40)]
    detail: Text
    area: Text
    location: Location | None = None


class SavedAddressInput(AddressInput):
    id: Annotated[str, Field(min_length=1, max_length=100)]


class AccountSetup(ProfileUpdate):
    addresses: Annotated[list[SavedAddressInput], Field(max_length=20)]
    defaultAddressId: str | None = None
    acceptedPolicy: bool = False


class ConsentInput(Input):
    version: Literal['2026-12-03']
    accepted: Literal[True]

    @field_validator('accepted', mode='before')
    @classmethod
    def explicit_consent(cls, value):
        if value is not True:
            raise ValueError('Cần chủ động đồng ý chính sách.')
        return value


class ReminderInput(Input):
    clientId: Annotated[str, Field(min_length=1, max_length=100)] | None = None
    text: Annotated[str, Field(min_length=1, max_length=500)]
    at: datetime
    endAt: datetime | None = None

    @field_validator('at', 'endAt', mode='before')
    @classmethod
    def timestamp(cls, value):
        if value is None:
            return value
        if isinstance(value, str):
            value = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if not isinstance(value, datetime) or value.tzinfo is None or value.utcoffset() is None:
            raise ValueError('Thời gian phải có múi giờ.')
        return value


class ReminderUpdate(ReminderInput):
    done: bool


class Contact(Input):
    name: Name
    phone: Annotated[str, Field(max_length=30)]
    email: Annotated[str, Field(max_length=254)] | None = None

    _phone = field_validator('phone')(phone_number)

    @field_validator('email')
    @classmethod
    def email_format(cls, value):
        return ProfileUpdate.email_format(value) if value is not None else None


class DatedInput(Input):
    date: date

    @field_validator('date', mode='before')
    @classmethod
    def day(cls, value):
        return date.fromisoformat(value) if isinstance(value, str) else value


class CinemaOrder(DatedInput):
    kind: Literal['cinema']
    movieId: Text
    theater: Text
    time: Annotated[str, Field(pattern=r'^\d{2}:\d{2}$')]
    seats: Annotated[list[Annotated[str, Field(pattern=r'^[A-F](?:10|[1-9])$')]], Field(min_length=1, max_length=10)]
    contact: Contact


class BusOrder(DatedInput):
    kind: Literal['bus']
    origin: Text
    destination: Text
    tripId: Text
    passengers: Annotated[int, Field(ge=1, le=4)]
    seats: Annotated[list[Annotated[str, Field(pattern=r'^[AB][1-6]$')]], Field(min_length=1, max_length=4)]
    contact: Contact


class FoodItem(Input):
    productId: Text
    quantity: Annotated[int, Field(ge=1, le=10)]


class FoodOrder(Input):
    kind: Literal['food']
    items: Annotated[list[FoodItem], Field(min_length=1, max_length=20)]
    note: Annotated[str, Field(max_length=200)] = ''
    fulfillment: Literal['pickup', 'delivery']
    addressId: Text | None = None
    contact: Contact


OrderInput = Annotated[CinemaOrder | BusOrder | FoodOrder, Field(discriminator='kind')]


class AddressView(BaseModel):
    id: str
    label: str
    detail: str
    area: str
    location: Location | None


class ConsentView(BaseModel):
    version: str
    acceptedAt: str


class ProfileView(BaseModel):
    id: str
    phone: str
    name: str
    email: str
    area: str
    ready: bool
    addresses: list[AddressView]
    defaultAddressId: str | None
    consent: ConsentView | None


class AuthView(BaseModel):
    accessToken: str
    tokenType: Literal['bearer'] = 'bearer'
    expiresAt: str
    profile: ProfileView


class ReminderView(BaseModel):
    id: str
    text: str
    at: str
    endAt: str | None = None
    done: bool


class OrderView(BaseModel):
    id: str
    kind: Literal['cinema', 'bus', 'food']
    status: Literal['saved', 'cancelled']
    amount: int
    createdAt: str
    scheduledAt: str | None
    cancelledAt: str | None
    demo: Literal[True] = True
    paymentStatus: Literal['not_started'] = 'not_started'
    snapshot: dict
