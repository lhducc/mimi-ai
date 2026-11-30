from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StrictInt, TypeAdapter

TurnId = Annotated[str, Field(pattern=r'^[a-zA-Z0-9_-]{1,64}$')]


class Message(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    version: Literal[1]


class TextTurn(Message):
    type: Literal['turn.text']
    turnId: TurnId
    text: Annotated[str, Field(min_length=1, max_length=2000)]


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


class AudioChunk(Message):
    type: Literal['audio.chunk']
    turnId: TurnId
    sequence: Annotated[StrictInt, Field(ge=0)]
    data: Annotated[str, Field(min_length=4, max_length=14000)]


class AudioEnd(Message):
    type: Literal['audio.end']
    turnId: TurnId


ClientMessage = Annotated[TextTurn | CancelTurn | SpeechTurn | AudioStart | AudioChunk | AudioEnd,
                          Field(discriminator='type')]
parse_message = TypeAdapter(ClientMessage)
