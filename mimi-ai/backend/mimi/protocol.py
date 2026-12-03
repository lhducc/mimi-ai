from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StrictInt, TypeAdapter, JsonValue

TurnId = Annotated[str, Field(pattern=r'^[a-zA-Z0-9_-]{1,64}$')]


class Message(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    version: Literal[1]


class SessionAuth(Message):
    type: Literal['session.auth']
    token: Annotated[str, Field(min_length=1, max_length=256)]


class DeviceLocation(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True, allow_inf_nan=False)
    latitude: Annotated[float, Field(ge=-90, le=90)]
    longitude: Annotated[float, Field(ge=-180, le=180)]
    accuracy: Annotated[float, Field(ge=0)]


class TextTurn(Message):
    type: Literal['turn.text']
    turnId: TurnId
    text: Annotated[str, Field(min_length=1, max_length=2000)]
    location: DeviceLocation | None = None


class CancelTurn(Message):
    type: Literal['turn.cancel']
    turnId: TurnId


class SpeechTurn(Message):
    type: Literal['turn.speak']
    turnId: TurnId
    text: Annotated[str, Field(min_length=1, max_length=500)]


class AudioStart(Message):
    type: Literal['audio.start']
    turnId: TurnId
    sampleRate: Literal[16000]
    format: Literal['pcm_s16le']
    channels: Literal[1]
    location: DeviceLocation | None = None
    locationPending: bool = False


class TurnLocation(Message):
    type: Literal['turn.location']
    turnId: TurnId
    location: DeviceLocation | None


class AudioChunk(Message):
    type: Literal['audio.chunk']
    turnId: TurnId
    sequence: Annotated[StrictInt, Field(ge=0)]
    data: Annotated[str, Field(min_length=4, max_length=14000)]


class AudioEnd(Message):
    type: Literal['audio.end']
    turnId: TurnId


class UiContext(Message):
    type: Literal['ui.context']
    service: Literal['cinema', 'bus', 'highlands'] | None
    revision: Annotated[StrictInt, Field(ge=0)]
    state: Annotated[dict[str, JsonValue], Field(max_length=32)]


class UiResult(Message):
    type: Literal['ui.result']
    turnId: TurnId
    actionId: TurnId
    ok: bool
    error: Annotated[str, Field(max_length=100)] | None = None


ClientMessage = Annotated[SessionAuth | TextTurn | CancelTurn | SpeechTurn | AudioStart | TurnLocation | AudioChunk | AudioEnd | UiContext | UiResult,
                          Field(discriminator='type')]
parse_message = TypeAdapter(ClientMessage)
