import asyncio
import base64
import copy
import hashlib
import json
from pathlib import Path
import sys
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.config import Settings
from mimi.providers import Completion
from mimi.session import Session
from mimi.stt import SttUnavailable, VietAsr, verify_stt


class SilentTts:
    ready = False


class Provider:
    def __init__(self):
        self.requests = []

    async def complete(self, messages, tools, emit):
        self.requests.append(copy.deepcopy(messages))
        return Completion('Đã nhận lời nói.', [], 'fixture', {})


def packet(kind, **values):
    return json.dumps({'version': 1, 'turnId': 'voice', 'type': kind, **values})


def test_streaming_transcript_reaches_llm_only_after_final():
    async def scenario():
        class Transcriber:
            async def stream(self, queue, emit):
                assert await queue.get() == b'\x01\x00' * 100
                await emit('transcript.partial', {'text': 'Xem phim'})
                assert await queue.get() is None
                return 'Xem phim nhé.'
        events = []
        async def send(event): events.append(event)
        provider = Provider()
        session = Session(send, provider, SilentTts(), Settings(), Transcriber())
        await session.receive(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
        await session.receive(packet('audio.chunk', sequence=0, data=base64.b64encode(b'\x01\x00' * 100).decode()))
        await asyncio.sleep(0)
        assert any(e['type'] == 'transcript.partial' for e in events)
        assert not provider.requests
        await session.receive(packet('audio.end'))
        await session.task
        assert provider.requests[0][-1]['content'] == 'Xem phim nhé.'
        assert [e['type'] for e in events].index('transcript.final') < [e['type'] for e in events].index('assistant.final')
        assert events[-1]['type'] == 'turn.end' and session.current_turn is None
    asyncio.run(scenario())


def test_silence_never_calls_llm():
    async def scenario():
        class Empty:
            async def stream(self, queue, emit):
                while await queue.get() is not None: pass
                raise SttUnavailable('STT_NO_SPEECH')
        events = []
        async def send(event): events.append(event)
        provider = Provider()
        session = Session(send, provider, SilentTts(), Settings(), Empty())
        await session.receive(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
        await session.receive(packet('audio.chunk', sequence=0, data=base64.b64encode(b'\0\0' * 100).decode()))
        await session.receive(packet('audio.end'))
        await session.task
        assert not provider.requests
        assert any(e.get('code') == 'STT_NO_SPEECH' for e in events)
    asyncio.run(scenario())


def test_stream_queue_is_bounded_and_cancelled_on_overload():
    async def scenario():
        class Slow:
            async def stream(self, queue, emit): await asyncio.sleep(60)
        events = []
        async def send(event): events.append(event)
        session = Session(send, Provider(), SilentTts(), Settings(), Slow())
        await session.receive(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
        for index in range(65):
            await session.receive(packet('audio.chunk', sequence=index, data='AAA='))
        assert session.recording is None and session.current_turn is None
        assert any(e.get('code') == 'STT_BACKPRESSURE' for e in events)
    asyncio.run(scenario())


def test_stt_cancel_kills_native_worker_and_releases_lock(monkeypatch):
    async def scenario():
        original = asyncio.create_subprocess_exec
        processes = []
        created = asyncio.Event()
        async def worker(*args, **kwargs):
            process = await original(sys.executable, '-c',
                                     'import sys,time; sys.stdin.readline(); time.sleep(60)', **kwargs)
            processes.append(process)
            created.set()
            return process
        monkeypatch.setattr(asyncio, 'create_subprocess_exec', worker)
        monkeypatch.setattr(VietAsr, 'ready', property(lambda self: True))
        engine = VietAsr(Settings(stt_enabled=True))
        async def emit(*args): pass
        task = asyncio.create_task(engine.stream(asyncio.Queue(), emit))
        await created.wait()
        task.cancel()
        with pytest.raises(asyncio.CancelledError): await task
        assert processes[0].returncode is not None and not engine.lock.locked()
    asyncio.run(scenario())


def test_stt_checks_pinned_hash_instead_of_trusting_local_record(tmp_path, monkeypatch):
    from mimi import stt
    monkeypatch.setattr(stt, 'ROOT', tmp_path)
    spec = {'repo': 'fixture', 'revision': 'pinned',
            'sha256': {'encoder.onnx': hashlib.sha256(b'approved').hexdigest()}}
    (tmp_path / 'model-manifest.json').write_text(json.dumps({'stt': spec}))
    (tmp_path / 'verified.json').write_text(json.dumps(spec))
    (tmp_path / 'encoder.onnx').write_bytes(b'changed')
    with pytest.raises(SttUnavailable, match='STT_CHECKSUM_MISMATCH'):
        verify_stt(tmp_path)


def test_automatic_endpoint_runs_without_audio_end_and_discards_inflight_chunks():
    async def scenario():
        started = asyncio.Event()
        finish = asyncio.Event()
        class Auto:
            async def stream(self, queue, emit):
                await queue.get()
                # This test isolates endpointing; booking requests additionally require a mounted UI.
                return 'Chào MiMi.'
        class SlowProvider(Provider):
            async def complete(self, messages, tools, emit):
                started.set()
                await finish.wait()
                return await super().complete(messages, tools, emit)
        events = []
        async def send(event): events.append(event)
        provider = SlowProvider()
        session = Session(send, provider, SilentTts(), Settings(), Auto())
        await session.receive(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
        await session.receive(packet('audio.chunk', sequence=0, data='AAA='))
        await started.wait()
        assert any(e['type'] == 'input.end' for e in events)
        await session.receive(packet('audio.chunk', sequence=1, data='AAA='))
        assert not any(e.get('code') == 'STALE_AUDIO' for e in events)
        finish.set()
        await session.task
        assert len(provider.requests) == 1
    asyncio.run(scenario())


@pytest.mark.parametrize('command', ['MiMi, kết thúc cuộc nói chuyện nhé.', 'Dừng cuộc gọi', 'My tắt cuộc nói chuyện'])
def test_spoken_hangup_never_calls_llm(command):
    async def scenario():
        class Auto:
            async def stream(self, queue, emit):
                await queue.get()
                return command
        events = []
        async def send(event): events.append(event)
        provider = Provider()
        session = Session(send, provider, SilentTts(), Settings(), Auto())
        await session.receive(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
        await session.receive(packet('audio.chunk', sequence=0, data='AAA='))
        await session.task
        assert not provider.requests
        assert any(e['type'] == 'conversation.end' for e in events)
    asyncio.run(scenario())


def test_endpoint_requires_real_speech_and_a_completed_pause():
    from mimi.stt_worker import speech_ended
    assert not speech_ended({'speech': {'total_duration_s': 10}, 'voiced_regions': []})
    assert not speech_ended({'speech': {'total_duration_s': 2, 'voiced_duration_s': 1},
                             'voiced_regions': [{'end': 2}]})
    assert speech_ended({'speech': {'total_duration_s': 3, 'voiced_duration_s': 1},
                         'voiced_regions': [{'end': 2}]})


def test_prepared_vietasr_ends_real_wav_over_websocket_without_send(tmp_path):
    from mimi.config import ROOT
    source = ROOT / 'artifacts' / 'tts' / 'mimi-d3-01.wav'
    if not source.is_file() or not (ROOT / 'models' / 'vietasr' / 'verified.json').is_file():
        pytest.skip('Requires prepared local model and synthetic d3 sample')
    from fastapi.testclient import TestClient
    from mimi.app import create_app
    from scripts.smoke_stt import pcm16
    settings = Settings(stt_enabled=True)
    provider = Provider()
    app = create_app(settings, provider=provider, tts=SilentTts(), database_path=tmp_path / 'test.sqlite3')
    pcm = pcm16(source) + b'\0\0' * 32000
    with TestClient(app) as client:
        with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}) as ws:
            assert ws.receive_json()['capabilities']['automaticEndpointing'] is True
            token = client.post('/api/v1/auth/register', json={'phone': '0901234567', 'password': 'test password'}).json()['accessToken']
            ws.send_json({'version': 1, 'type': 'session.auth', 'token': token})
            ws.send_text(packet('audio.start', sampleRate=16000, channels=1, format='pcm_s16le'))
            for sequence, start in enumerate(range(0, len(pcm), 3200)):
                ws.send_text(packet('audio.chunk', sequence=sequence,
                                    data=base64.b64encode(pcm[start:start + 3200]).decode()))
            events = []
            while True:
                event = ws.receive_json()
                events.append(event)
                if event['type'] == 'turn.end': break
    assert any(e['type'] == 'input.end' for e in events)
    assert any(e['type'] == 'transcript.final' and e['text'].strip() for e in events)
    assert not any(e['type'] == 'error' for e in events)
    assert len(provider.requests) == 1
