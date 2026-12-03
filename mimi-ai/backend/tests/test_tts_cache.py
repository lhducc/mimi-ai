import asyncio
from dataclasses import replace

import pytest

from mimi.config import Settings
from mimi.tts import CACHEABLE_PHRASES, SpeechSynthesizer, TtsUnavailable


class Worker:
    def __init__(self):
        self.writes = []
        self.items = []
        self.closes = 0

    async def start(self):
        pass

    async def write(self, payload):
        self.writes.append(payload)
        self.items = [{'type': 'audio', 'data': 'AAA='}, {'type': 'done'}]

    async def read(self):
        return self.items.pop(0)

    async def close(self):
        self.closes += 1


def test_cinema_logo_case_is_not_spelled_but_original_copy_stays_unchanged():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        original = 'CINESTAR Campus, Cinestar Thủ Đức; QR và CINESTARLAND.'
        async def emit(kind, payload): pass
        await engine.stream(original, emit)
        assert worker.writes == [{'text': 'Cinestar Campus, Cinestar Thủ Đức; QR và CINESTARLAND.'}]
        assert original == 'CINESTAR Campus, Cinestar Thủ Đức; QR và CINESTARLAND.'
        assert not engine.audio_cache
    asyncio.run(scenario())


def test_tts_preserves_full_highlands_coffee_when_reply_uses_full_name():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        original = 'Highlands Coffee Nguyễn Huệ; HIGHLANDS COFFEE, Highlands; Coffee House.'
        async def emit(kind, payload): pass
        await engine.stream(original, emit)
        assert worker.writes == [{'text': original}]
        assert not engine.audio_cache
    asyncio.run(scenario())


def test_fixed_phrase_replays_same_audio_without_worker_but_private_text_does_not():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        events = []
        async def emit(kind, payload):
            events.append((kind, payload))
        phrase = sorted(CACHEABLE_PHRASES)[0]
        await engine.stream(phrase, emit)
        original = list(events)
        events.clear()
        await engine.stream(phrase, emit)
        assert events == original and len(worker.writes) == 1
        for _ in range(2):
            await engine.stream('Thông tin cá nhân: tài khoản thử nghiệm', emit)
        assert len(worker.writes) == 3 and set(engine.audio_cache) == {phrase}
        await engine.close()
        assert not engine.audio_cache and engine.cache_bytes == 0
    asyncio.run(scenario())


def test_cancelled_output_is_not_cached_and_hit_cancel_preserves_warm_worker():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        phrase = sorted(CACHEABLE_PHRASES)[0]
        async def cancel(kind, payload):
            raise asyncio.CancelledError()
        async def emit(kind, payload):
            pass
        with pytest.raises(asyncio.CancelledError):
            await engine.stream(phrase, cancel)
        assert not engine.audio_cache and not engine.lock.locked()
        await engine.stream(phrase, emit)
        closes = worker.closes
        with pytest.raises(asyncio.CancelledError):
            await engine.stream(phrase, cancel)
        assert worker.closes == closes and len(worker.writes) == 2
        assert not engine.lock.locked()
    asyncio.run(scenario())


def test_cache_has_memory_limit_and_disabled_tts_never_replays(monkeypatch):
    monkeypatch.setattr('mimi.tts.CACHE_MAX_BYTES', 4)
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        first, second = sorted(CACHEABLE_PHRASES)[:2]
        async def emit(kind, payload):
            pass
        await engine.stream(first, emit)
        await engine.stream(second, emit)
        assert set(engine.audio_cache) == {second} and engine.cache_bytes == 4
        await engine.stream(first, emit)
        assert len(worker.writes) == 3
        engine.settings = replace(engine.settings, tts_enabled=False)
        with pytest.raises(TtsUnavailable, match='TTS_DISABLED'):
            await engine.stream(first, emit)
    asyncio.run(scenario())


def test_invalid_audio_is_not_cached():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        worker = Worker()
        async def invalid(payload):
            worker.items = [{'type': 'audio', 'data': 'AA=='}]
        worker.write = invalid
        engine.worker = worker
        async def emit(kind, payload):
            pass
        with pytest.raises(TtsUnavailable, match='TTS_INVALID_AUDIO'):
            await engine.stream(sorted(CACHEABLE_PHRASES)[0], emit)
        assert not engine.audio_cache and engine.cache_bytes == 0
    asyncio.run(scenario())


def test_lotte_is_pronounced_as_a_name_for_all_letter_cases():
    async def scenario():
        engine = SpeechSynthesizer(Settings(tts_enabled=True))
        engine.worker = worker = Worker()
        original = 'LOTTE Cinema Thủ Đức, Lotte, lotte, LoTtE. CGV và LOTTEWORLD, XLOTTE, LOTTE123.'
        async def emit(kind, payload):
            pass
        await engine.stream(original, emit)
        assert worker.writes == [{'text': 'lót te Cinema Thủ Đức, lót te, lót te, lót te. CGV và LOTTEWORLD, XLOTTE, LOTTE123.'}]
        assert original.startswith('LOTTE Cinema')
        assert not engine.audio_cache
    asyncio.run(scenario())
