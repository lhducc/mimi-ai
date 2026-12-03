import asyncio
import base64
import json
from pathlib import Path
import sys
from types import SimpleNamespace
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.config import Settings
from mimi.providers import Completion, ProviderUnavailable
from mimi.session import Session
from mimi.tts import SpeechSynthesizer
from mimi.stt import VietAsr


def test_audio_starts_before_llm_finishes_and_stays_paced_across_sentences(monkeypatch):
    async def scenario():
        audible = asyncio.Event()
        events, spoken = [], []
        audio_times = []
        now = 0.0
        async def sleep(delay):
            nonlocal now
            now += delay
        monkeypatch.setattr('mimi.session.time', SimpleNamespace(monotonic=lambda: now))
        monkeypatch.setattr('mimi.session.asyncio.sleep', sleep)
        pcm = base64.b64encode(bytes(19_200)).decode()
        class Tts:
            ready = True
            async def stream(self, text, emit):
                spoken.append(text)
                for sequence in range(2):
                    await emit('audio.chunk', {'audioSequence': sequence, 'data': pcm})
                audible.set()
                await emit('audio.end', {})
        class Provider:
            async def complete(self, messages, tools, emit):
                await emit('assistant.delta', {'text': 'Chào bạn, MiMi đây. '})
                # Deadlocks in a buffered pipeline; this proves concurrent audio.
                await asyncio.wait_for(audible.wait(), 1)
                await emit('assistant.delta', {'text': 'Bạn cần mình giúp gì?'})
                return Completion('Chào bạn, MiMi đây. Bạn cần mình giúp gì?', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'audio.chunk':
                audio_times.append(now)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Chào MiMi'}))
        await session.task
        kinds = [e['type'] for e in events]
        assert kinds.index('audio.chunk') < kinds.index('assistant.final')
        assert spoken == ['Chào bạn, MiMi đây.', 'Bạn cần mình giúp gì?']
        assert [e['audioSequence'] for e in events if e['type'] == 'audio.chunk'] == [0, 1, 2, 3]
        assert audio_times == pytest.approx([0, 0, 0.15, 0.35])
        assert kinds.count('audio.end') == 1 and kinds[-1] == 'turn.end'
        assert events[-1]['metrics']['firstAudioMs'] <= events[-1]['metrics']['llmCompleteMs']
    asyncio.run(scenario())


def test_provider_failure_cancels_audio_producer_and_does_not_commit_history():
    async def scenario():
        entered, cancelled = asyncio.Event(), asyncio.Event()
        events = []
        class Tts:
            ready = True
            async def stream(self, text, emit):
                entered.set()
                try: await asyncio.sleep(60)
                finally: cancelled.set()
        class Provider:
            async def complete(self, messages, tools, emit):
                await emit('assistant.delta', {'text': 'Mình đang kiểm tra nhé. '})
                await entered.wait()
                raise ProviderUnavailable('LLM_STREAM_INTERRUPTED')
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Chào'}))
        await session.task
        assert cancelled.is_set() and not session.history
        assert any(e.get('code') == 'LLM_STREAM_INTERRUPTED' for e in events)
    asyncio.run(scenario())


def test_cancel_stops_concurrent_tts_and_discards_queued_sentences():
    async def scenario():
        entered, stopped = asyncio.Event(), asyncio.Event()
        spoken, events = [], []
        class Tts:
            ready = True
            async def stream(self, text, emit):
                spoken.append(text)
                entered.set()
                try: await asyncio.sleep(60)
                finally: stopped.set()
        class Provider:
            async def complete(self, messages, tools, emit):
                await emit('assistant.delta', {'text': 'Mình đang kiểm tra nhé. Bạn chờ một chút nhé. '})
                await asyncio.sleep(60)
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Chào'}))
        await entered.wait()
        await session.cancel()
        assert stopped.is_set() and len(spoken) == 1
        assert events[-1]['type'] == 'turn.cancelled'
    asyncio.run(scenario())


@pytest.mark.parametrize('engine_type', [SpeechSynthesizer, VietAsr])
def test_warm_workers_are_reused_and_recover_after_cancel(monkeypatch, engine_type):
    async def scenario():
        spawn = asyncio.create_subprocess_exec
        processes = []
        async def worker(*args, **kwargs):
            script = '''import sys,json
sys.stdin.readline()
print(json.dumps({'type':'ready'}),flush=True)
for line in sys.stdin:
    value=json.loads(line)
    kind=value.get('type')
    if kind=='start': result={'type':'recording'}
    elif kind=='end': result={'type':'final','text':'Xin chào.'}
    elif kind=='audio': result={'type':'partial','text':'Xin','endpoint':False}
    else:
        print(json.dumps({'type':'audio','data':'AAA='}),flush=True)
        result={'type':'done'}
    print(json.dumps(result),flush=True)
'''
            process = await spawn(sys.executable, '-u', '-c', script, **kwargs)
            processes.append(process)
            return process
        monkeypatch.setattr(asyncio, 'create_subprocess_exec', worker)
        monkeypatch.setattr(VietAsr, 'ready', property(lambda self: True))
        engine = engine_type(Settings(tts_enabled=True, stt_enabled=True))
        async def emit(*args): pass
        async def turn():
            if engine_type is SpeechSynthesizer:
                await engine.stream('MiMi đây.', emit)
            else:
                queue = asyncio.Queue()
                queue.put_nowait(b'\0\0')
                queue.put_nowait(None)
                assert await engine.stream(queue, emit) == 'Xin chào.'
        try:
            await engine.warmup()
            await turn()
            await turn()
            assert len(processes) == 1 and engine.worker.loaded
            # A hard close represents cancel/native failure; next turn must restart.
            await engine.close()
            assert processes[0].returncode is not None
            await turn()
            assert len(processes) == 2
        finally:
            await engine.close()
        assert all(p.returncode is not None for p in processes)
    asyncio.run(scenario())
