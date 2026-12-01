import asyncio
import hashlib
import json
from pathlib import Path
import pytest
from mimi.config import Settings
from mimi.phowhisper_worker import Recording
from mimi.stt import PhoWhisper, VietAsr, create_transcriber, verify_phowhisper, SttUnavailable


def test_backend_selection_and_separate_worker_python():
    assert isinstance(create_transcriber(Settings()), VietAsr)
    engine = create_transcriber(Settings(stt_backend='phowhisper', phowhisper_python=Path('isolated/python.exe')))
    assert isinstance(engine, PhoWhisper)
    assert engine.worker.python == str(Path('isolated/python.exe'))
    assert engine.worker.environment['HF_HUB_OFFLINE'] == '1'
    with pytest.raises(ValueError):
        create_transcriber(Settings(stt_backend='unknown'))


def test_phowhisper_checksum_rejects_modified_model(tmp_path, monkeypatch):
    data = b'local-model-fixture'
    (tmp_path / 'model.bin').write_bytes(data)
    spec = {'repo': 'fixture', 'revision': 'pinned', 'sha256': {'model.bin': hashlib.sha256(data).hexdigest()}}
    (tmp_path / 'verified.json').write_text(json.dumps(spec))
    (tmp_path / 'model-manifest.json').write_text(json.dumps({'sttCandidates': {'phowhisper': spec}}))
    monkeypatch.setattr('mimi.stt.ROOT', tmp_path)
    verify_phowhisper(tmp_path)
    (tmp_path / 'model.bin').write_bytes(b'changed')
    with pytest.raises(SttUnavailable, match='STT_CHECKSUM_MISMATCH'):
        verify_phowhisper(tmp_path)


def test_silence_never_becomes_audio_for_whisper_and_endpoint_needs_real_pause():
    class Vad:
        probability_value = 0
        def reset(self): pass
        def probability(self, frame): return self.probability_value
    vad = Vad()
    recording = Recording(vad)
    for _ in range(30):
        assert not recording.feed(b'\0\0' * 512)
    assert not len(recording.audio())
    vad.probability_value = .9
    for _ in range(5):
        assert not recording.feed(b'\1\0' * 512)
    vad.probability_value = 0
    for _ in range(20):
        assert not recording.feed(b'\0\0' * 512)
    assert recording.feed(b'\0\0' * 512)
    import numpy as np
    assert np.count_nonzero(recording.audio()) == 5 * 512


def test_endpoint_is_emitted_before_slow_final_decode_and_worker_reused(monkeypatch):
    async def scenario():
        order = []
        class Worker:
            async def start(self): pass
            async def write(self, value):
                order.append(value['type'])
            async def read(self):
                if order[-1] == 'start': return {'type': 'recording'}
                if order[-1] == 'audio': return {'type': 'partial', 'text': '', 'endpoint': True}
                assert 'input.end' in order
                return {'type': 'final', 'text': 'Xin chào MiMi'}
            async def close(self): raise AssertionError('Successful turn must retain model')
        engine = PhoWhisper(Settings(stt_enabled=True, stt_backend='phowhisper'))
        engine.worker = Worker()
        # This test is independent of local model files and isolated Python availability.
        queue = asyncio.Queue()
        queue.put_nowait(b'\0\0' * 512)
        async def emit(kind, payload): order.append(kind)
        text = await engine.stream(queue, emit)
        assert text == 'Xin chào MiMi'
        assert order.index('input.end') < order.index('end')
    # ready is checked separately from this protocol fixture.
    monkeypatch.setattr(PhoWhisper, 'ready', property(lambda self: True))
    asyncio.run(scenario())


def test_session_releases_mic_before_decode_and_discards_inflight_audio():
    from mimi.session import Session
    from mimi.providers import Completion
    import base64
    async def scenario():
        entered, release = asyncio.Event(), asyncio.Event()
        events = []
        class Transcriber:
            automatic_endpointing = True
            async def stream(self, queue, emit):
                await queue.get()
                await emit('input.end', {'reason': 'speech-end'})
                entered.set()
                await release.wait()
                return 'MiMi ơi'
        class Tts:
            ready = False
        class Provider:
            async def complete(self, messages, tools, emit):
                return Completion('MiMi đây.', [], 'fixture', {})
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings(), transcriber=Transcriber())
        await session.receive(json.dumps({'version': 1, 'type': 'audio.start', 'turnId': 'a',
                                         'sampleRate': 16000, 'format': 'pcm_s16le', 'channels': 1}))
        chunk = {'version': 1, 'type': 'audio.chunk', 'turnId': 'a', 'sequence': 0,
                 'data': base64.b64encode(b'\0\0' * 512).decode()}
        await session.receive(json.dumps(chunk))
        await asyncio.wait_for(entered.wait(), 1)
        assert session.recording is None
        await session.receive(json.dumps({**chunk, 'sequence': 1}))
        release.set()
        await session.task
        assert sum(event['type'] == 'input.end' for event in events) == 1
        assert not any(event['type'] == 'error' for event in events)
        assert any(event['type'] == 'transcript.final' and event['text'] == 'MiMi ơi' for event in events)
    asyncio.run(scenario())
