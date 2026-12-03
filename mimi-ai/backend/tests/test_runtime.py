import asyncio
import base64
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient
from mimi.app import create_app
from mimi.config import Settings, local_environment
from mimi.providers import ChatProvider, Completion, ProviderUnavailable
from mimi.session import Session
from mimi.tools import execute_tool, sessions, CATALOG
from mimi.tts import SpeechSynthesizer, TtsUnavailable, verify_d3
from mimi.vad import SileroVad, SpeechEndpoint


class SilentTts:
    ready = False


def run(coroutine):
    return asyncio.run(coroutine)


def test_secret_loading_and_repr(tmp_path, monkeypatch):
    path = tmp_path / '.env.local'
    path.write_text('# private\nOPENAI_API_KEY="secret-fixture"\n')
    monkeypatch.setenv('OPENAI_API_KEY', 'process-fixture')
    assert local_environment(path)['OPENAI_API_KEY'] == 'process-fixture'
    assert 'secret-fixture' not in repr(Settings(api_key='secret-fixture'))
    assert not Settings(api_key='secret', model='some-model').llm_ready


def test_unknown_tools_and_strict_arguments():
    for name, args in [('buy_ticket', '{}'), ('catalog', '{"service":"cinema","execute":true}'),
                       ('cinema_adjacent_seats', '{"movieId":"dune","theater":"Cinestar Quốc Thanh","time":"20:30","count":true}')]:
        with pytest.raises(ValueError):
            execute_tool(name, args)


def test_seat_truth_and_no_reservation():
    theater = CATALOG['theaters'][0]
    full = execute_tool('cinema_adjacent_seats', json.dumps({
        'movieId': 'dune', 'theater': theater, 'time': '18:00', 'count': 2}))[0]
    assert full['seats'] == []
    result, _ = execute_tool('cinema_adjacent_seats', json.dumps({
        'movieId': 'dune', 'theater': theater, 'time': '20:30', 'count': 2}))
    assert len(result['seats']) == 2 and not result['reserved'] and result['demo']
    reserved = sessions('dune', theater)[2]['reserved']
    assert not set(reserved).intersection(result['seats'])
    assert sessions('deadpool', CATALOG['theaters'][2]) == []
    with pytest.raises(ValueError):
        sessions('invented', theater)


def test_surface_catalog_is_allowlisted():
    result, ui = execute_tool('show_service', '{"service":"bus","surface":"search"}')
    assert ui['catalogVersion'] == 'mimi-sandbox-v1' and result['demo']
    assert execute_tool('show_service', '{"service":"bus","surface":"seats"}')[1]['surface'] == 'seats'
    with pytest.raises(ValueError):
        execute_tool('show_service', '{"service":"bus","surface":"menu"}')


def test_bus_matches_supported_routes():
    args = {'origin': 'TP. Hồ Chí Minh', 'destination': 'Vũng Tàu', 'date': '2026-12-01'}
    result, _ = execute_tool('bus_search', json.dumps(args))
    assert result['trips'][0]['arrival'] == '10:30'
    args['destination'] = 'Cần Thơ'
    assert execute_tool('bus_search', json.dumps(args))[0]['trips'] == []
    args['date'] = '2026-13-99'
    with pytest.raises(ValueError):
        execute_tool('bus_search', json.dumps(args))


def test_voice_tools_read_the_same_partner_adapter_as_business_quotes():
    from mimi.business.sandbox import Sandbox
    partner = Sandbox()
    for service in ('cinema', 'bus', 'highlands'):
        result, _ = execute_tool('catalog', json.dumps({'service': service}))
        assert result == partner.read(service)
    for theater in CATALOG['theaters']:
        for movie in CATALOG['movies']:
            for session in sessions(movie['id'], theater):
                _, reserved = partner.cinema_session(movie['id'], theater, session['time'])
                assert set(session['reserved']) == reserved
                assert session['available'] == 60 - len(reserved)
    result, _ = execute_tool('cinema_sessions', json.dumps({
        'movieId': 'dune', 'theater': CATALOG['theaters'][0]}))
    assert result['availabilityScope'] == 'fixture-only'
    assert result['reservationChecked'] is False


@pytest.mark.parametrize('model', ['deepseek-flash', 'deepseek-v4-pro'])
def test_provider_streams_complete_tool_arguments_only_and_quota(model):
    async def scenario():
        events, seen = [], []
        async def emit(kind, data):
            events.append((kind, data))
        def handler(request):
            seen.append(json.loads(request.content))
            chunks = [
                {'model': 'fixture-model-v1', 'choices': [{'delta': {'tool_calls': [
                    {'index': 0, 'id': 'call1', 'function': {'name': 'catalog', 'arguments': '{"service":'}}]}}]},
                {'choices': [{'delta': {'tool_calls': [
                    {'index': 0, 'function': {'arguments': '"cinema"}'}}]}}]},
                {'choices': [], 'usage': {'prompt_tokens': 5, 'completion_tokens': 4}},
            ]
            body = '\n\n'.join('data: ' + json.dumps(c) for c in chunks) + '\n\ndata: [DONE]\n\n'
            return httpx.Response(200, text=body)
        settings = Settings(provider='deepseek', model=model, api_key='test-only', live_enabled=True, max_calls=1)
        provider = ChatProvider(settings, httpx.MockTransport(handler))
        completion = await provider.complete([], [], emit)
        assert completion.calls[0]['function']['arguments'] == '{"service":"cinema"}'
        assert completion.model == 'fixture-model-v1'
        assert not events  # Tool fragments must never be emitted as speech.
        assert seen[0]['thinking']['type'] == 'disabled'
        assert seen[0]['model'] == model
        with pytest.raises(ProviderUnavailable, match='LLM_DISABLED'):
            await provider.complete([], [], emit)
    run(scenario())


def test_provider_http_errors_do_not_leak_secrets():
    async def scenario():
        async def emit(*args):
            pass
        provider = ChatProvider(Settings(model='deepseek-flash', api_key='private', live_enabled=True, max_calls=1),
                                httpx.MockTransport(lambda r: httpx.Response(401, text='private-credential-details')))
        with pytest.raises(ProviderUnavailable, match='LLM_HTTP_401') as error:
            await provider.complete([], [], emit)
        assert 'private' not in str(error.value)
    run(scenario())


def test_explicit_unlimited_quota_keeps_calling_but_still_requires_paid_opt_in(monkeypatch):
    async def scenario():
        seen = []
        def handler(request):
            seen.append(request)
            return httpx.Response(200, text='data: {"choices":[{"delta":{"content":"Chào"}}]}\n\ndata: [DONE]\n\n')
        settings = Settings(api_key='test-only', live_enabled=True, max_calls=-1)
        provider = ChatProvider(settings, httpx.MockTransport(handler))
        async def emit(*args): pass
        for _ in range(8):
            await provider.complete([], [], emit)
        assert len(seen) == 8 and provider.remaining_calls == -1
        assert not Settings(api_key='test-only', live_enabled=False, max_calls=-1).llm_ready
        assert not Settings(api_key='test-only', live_enabled=True, max_calls=0).llm_ready
    run(scenario())
    monkeypatch.setenv('MIMI_LLM_MAX_CALLS', '-1')
    assert Settings.load().max_calls == -1


def test_wrong_service_proposal_is_rejected_and_llm_can_correct_it():
    async def scenario():
        events, histories = [], []
        class Provider:
            async def complete(self, messages, tools, emit):
                histories.append(list(messages))
                if len(histories) < 3:
                    service = 'bus' if len(histories) == 1 else 'cinema'
                    surface = 'search' if service == 'bus' else 'theaters'
                    return Completion('', [{'id': f'call{len(histories)}', 'function': {
                        'name': 'show_service', 'arguments': json.dumps({'service': service, 'surface': surface})}}], 'fixture', {})
                return Completion('Bạn chọn rạp nhé.', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.proposal':
                await session.receive(json.dumps({'version': 1, 'type': 'ui.context',
                    'service': event['service'], 'revision': 1, 'state': {'step': 'branch'}}))
        session = Session(send, Provider(), SilentTts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'movie', 'text': 'Mình muốn đặt vé xem phim'}))
        await session.task
        proposals = [e for e in events if e['type'] == 'ui.proposal']
        assert [p['service'] for p in proposals] == ['cinema']
        assert 'SERVICE_INTENT_MISMATCH' in histories[1][-1]['content']
        assert not any(e['type'] == 'error' for e in events)
    run(scenario())


@pytest.mark.parametrize('text,expected', [
    ('Đặt vé xem phim', 'cinema'), ('Mình muốn xem phim', 'cinema'),
    ('Đặt vé xe đi xem phim', 'bus'), ('Đặt Highlands trước khi xem phim', 'highlands'),
    ('Không đặt vé xe, mình muốn xem phim', None), ('Đặt vé xe rồi đặt vé phim', None),
    ('Đặt nước', 'highlands'), ('Đặt đồ uống', 'highlands'),
    ('Đặt cho mình vé xe', 'bus'), ('Mình muốn đặt vé phim, chưa chọn rạp', 'cinema'),
    ('Đặt vé xe mà chưa biết đi đâu', 'bus'), ('Không đặt nước', None),
])
def test_explicit_service_check_does_not_guess_ambiguous_or_negated_requests(text, expected):
    from mimi.session import explicit_service_request
    assert explicit_service_request(text) == expected


@pytest.mark.parametrize('text,service,surface', [
    ('Đặt vé xe', 'bus', 'search'), ('Đặt vé phim', 'cinema', 'theaters'),
    ('Đặt nước', 'highlands', 'menu'),
])
def test_service_opens_before_model_can_ask_for_missing_fields(text, service, surface):
    async def scenario():
        events = []
        class Provider:
            async def complete(self, messages, tools, emit):
                assert any(e['type'] == 'ui.proposal' and e['service'] == service for e in events)
                assert f'"service": "{service}"' in messages[0]['content']
                return Completion('Bạn muốn chọn gì?', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.proposal':
                assert event['surface'] == surface
                await session.receive(json.dumps({'version': 1, 'type': 'ui.context', 'service': service,
                    'revision': 1, 'state': {'catalogReady': True}}))
        session = Session(send, Provider(), SilentTts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'open', 'text': text}))
        await session.task
        assert not any(e['type'] == 'error' for e in events)
        assert next(i for i,e in enumerate(events) if e['type'] == 'ui.proposal') < next(i for i,e in enumerate(events) if e['type'] == 'assistant.final')
    run(scenario())


def test_provider_interrupted_stream_is_not_committed():
    async def scenario():
        async def emit(*args): pass
        body = 'data: ' + json.dumps({'choices': [{'delta': {'content': 'partial'}}]}) + '\n\n'
        provider = ChatProvider(Settings(model='deepseek-flash', api_key='test-only', live_enabled=True, max_calls=1),
                                httpx.MockTransport(lambda r: httpx.Response(200, text=body)))
        with pytest.raises(ProviderUnavailable, match='LLM_STREAM_INTERRUPTED'):
            await provider.complete([], [], emit)
    run(scenario())


def test_openai_is_rejected_before_any_http_request(monkeypatch):
    async def scenario():
        called = []
        def handler(request):
            called.append(request)
            return httpx.Response(200)
        provider = ChatProvider(Settings(provider='openai', model='unused', api_key='test-only',
                                         live_enabled=True, max_calls=1), httpx.MockTransport(handler))
        async def emit(*args): pass
        with pytest.raises(ProviderUnavailable, match='LLM_PROVIDER_NOT_ALLOWED'):
            await provider.complete([], [], emit)
        assert not called and provider.remaining_calls == 1
    run(scenario())
    monkeypatch.setenv('MIMI_LLM_PROVIDER', 'openai')
    with pytest.raises(ValueError, match='OpenAI calls are disabled'):
        Settings.load()


def test_cancel_prevents_late_events_and_clears_audio():
    async def scenario():
        events = []
        entered = asyncio.Event()
        stopped = asyncio.Event()
        class SlowProvider:
            async def complete(self, messages, tools, emit):
                entered.set()
                try:
                    await asyncio.sleep(10)
                finally:
                    stopped.set()
        async def send(event):
            events.append(event)
        session = Session(send, SlowProvider(), SilentTts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'first', 'text': 'xin chào'}))
        await entered.wait()
        await session.receive('{"version":1,"type":"turn.cancel","turnId":"first"}')
        assert stopped.is_set() and session.current_turn is None
        await session.emit('assistant.delta', {'text': 'stale'}, 'first')
        assert not any(e.get('text') == 'stale' for e in events)
        assert events[-1]['type'] == 'turn.cancelled'
        assert len({e['sequence'] for e in events}) == len(events)
        await session.close()
    run(scenario())


def test_invalid_and_duplicate_turns_do_not_cancel_active_work():
    async def scenario():
        events = []
        async def send(e): events.append(e)
        session = Session(send, ChatProvider(Settings()), SilentTts(), Settings())
        await session.receive('{bad')
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"   "}')
        assert [e['code'] for e in events] == ['INVALID_MESSAGE', 'EMPTY_TEXT']
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"hello"}')
        await session.task
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"again"}')
        assert events[-1]['code'] == 'DUPLICATE_TURN'
        await session.close()
    run(scenario())


def test_tool_loop_and_validated_ui():
    async def scenario():
        events, histories = [], []
        class ToolProvider:
            async def complete(self, messages, tools, emit):
                histories.append(list(messages))
                if len(histories) == 1:
                    return Completion('', [{'id': 'c1', 'function': {
                        'name': 'show_service', 'arguments': '{"service":"cinema","surface":"movies"}'}}], 'fixture', {})
                await emit('assistant.delta', {'text': 'Bạn chọn phim nhé.'})
                return Completion('Bạn chọn phim nhé.', [], 'fixture', {})
        async def send(e): events.append(e)
        session = Session(send, ToolProvider(), SilentTts(), Settings())
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"xem phim"}')
        await session.task
        assert any(e['type'] == 'ui.proposal' and e['service'] == 'cinema' for e in events)
        assert histories[1][-1]['role'] == 'tool'
        assert events[-1]['type'] == 'turn.end'
        assert session.history[-1]['role'] == 'assistant'
        await session.close()
        assert not session.history
    run(scenario())


def test_timeout_is_bounded():
    async def scenario():
        class Slow:
            async def complete(self, *args): await asyncio.sleep(10)
        events = []
        async def send(e): events.append(e)
        session = Session(send, Slow(), SilentTts(), Settings(turn_timeout=.01))
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"hello"}')
        await session.task
        assert any(e.get('code') == 'TURN_TIMEOUT' for e in events)
        assert events[-1]['type'] == 'turn.end'
    run(scenario())


def test_audio_order_and_size_are_bounded():
    async def scenario():
        events = []
        async def send(e): events.append(e)
        session = Session(send, None, SilentTts(), Settings(), transcriber=object())
        await session.receive('{"version":1,"type":"audio.start","turnId":"a","sampleRate":16000,"format":"pcm_s16le","channels":1}')
        await session.receive(json.dumps({'version': 1, 'type': 'audio.chunk', 'turnId': 'a',
                                          'sequence': 1, 'data': base64.b64encode(b'\0\0').decode()}))
        assert session.recording is None and session.current_turn is None
        assert any(e.get('code') == 'INVALID_AUDIO' for e in events)
    run(scenario())


def test_websocket_origin_and_capability_honesty():
    with TestClient(create_app(Settings())) as client:
        assert not client.get('/api/health').json()['capabilities']['stt']
        with pytest.raises(Exception):
            with client.websocket_connect('/api/session', headers={'origin': 'https://evil.example'}):
                pass
        with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}) as socket:
            hello = socket.receive_json()
            assert hello['type'] == 'session.ready' and not hello['capabilities']['llm']
            socket.send_json({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Hello'})
            assert socket.receive_json()['code'] == 'UNAUTHORIZED'
            assert socket.receive_json()['type'] == 'turn.end'


def test_session_capacity_is_released_after_disconnect():
    with TestClient(create_app(Settings(max_sessions=1))) as client:
        with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}) as first:
            assert first.receive_json()['type'] == 'session.ready'
            with pytest.raises(Exception):
                with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}):
                    pass
        with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}) as next_session:
            assert next_session.receive_json()['type'] == 'session.ready'


def test_idle_socket_survives_recording_deadline(monkeypatch, tmp_path):
    import time
    import mimi.app as app_module
    monkeypatch.setattr(app_module, 'RECORDING_PACKET_TIMEOUT', 0.02)
    with TestClient(create_app(Settings(), database_path=tmp_path / 'idle.sqlite')) as client:
        token = client.post('/api/v1/auth/register', json={'phone': '0901234567', 'password': 'test password'}).json()['accessToken']
        with client.websocket_connect('/api/session', headers={'origin': 'http://localhost:5173'}) as socket:
            socket.receive_json()
            socket.send_json({'version': 1, 'type': 'session.auth', 'token': token})
            time.sleep(0.07)
            socket.send_json({'version': 1, 'type': 'turn.text', 'turnId': 'still-open', 'text': 'Chào'})
            assert socket.receive_json()['type'] == 'state'
            assert socket.receive_json()['code'] == 'LLM_DISABLED'
            assert socket.receive_json()['type'] == 'turn.end'


def test_endpoint_hysteresis_and_reset():
    endpoint = SpeechEndpoint(silence_ms=64, min_speech_ms=64)
    assert endpoint.feed(.9) is None
    assert endpoint.feed(.9) == 'speech.start'
    assert endpoint.feed(.1) is None
    assert endpoint.feed(.1) == 'speech.end'
    assert endpoint.feed(.1) is None


def test_d3_missing_model_never_falls_back(tmp_path):
    with pytest.raises(TtsUnavailable, match='TTS_MODEL_NOT_READY'):
        verify_d3(Settings(model_dir=tmp_path, reference=tmp_path / 'ref.wav'))


def test_d3_verification_uses_repository_codec_cache_offline(tmp_path, monkeypatch):
    import hashlib
    import huggingface_hub
    from mimi import tts as module
    monkeypatch.setattr(module, 'ROOT', tmp_path)
    model = tmp_path / 'model'
    model.mkdir()
    names = ('config.json', 'speaker_encoder.onnx', 'denoiser.onnx',
             'onnx_update/config.json', 'onnx_update/tokenizer.json',
             'onnx_update/vieneu_prefill.onnx', 'onnx_update/vieneu_decode_step.onnx',
             'onnx_update/vieneu_acoustic_cached.onnx', 'onnx_update/vieneu_v3_heads.npz',
             'onnx_update/vieneu_backbone_shared.data')
    digest = hashlib.sha256(b'fixture').hexdigest()
    for name in names:
        target = model / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(b'fixture')
    spec = {'repo': 'fixture/d3', 'revision': 'pinned', 'backboneSha256': digest}
    (tmp_path / 'model-manifest.json').write_text(json.dumps({'tts': spec}))
    (model / 'verified.json').write_text(json.dumps({**spec, 'sha256': dict.fromkeys(names, digest)}))
    reference = tmp_path / 'reference.wav'
    reference.write_bytes(b'fixture')
    codec = tmp_path / 'models' / 'codec'
    codec.mkdir(parents=True)
    (codec / 'verified.json').write_text(json.dumps({
        'repo': 'fixture/codec', 'revision': 'pinned', 'sha256': {'decode.onnx': digest}}))
    cached = tmp_path / '.cache' / 'huggingface' / 'hub' / 'snapshots' / 'pinned' / 'decode.onnx'
    cached.parent.mkdir(parents=True)
    cached.write_bytes(b'fixture')
    def download(repo, name, *, revision, local_files_only, cache_dir):
        assert repo == 'fixture/codec' and name == 'decode.onnx'
        assert revision == 'main' and local_files_only is True
        assert Path(cache_dir) == tmp_path / '.cache' / 'huggingface' / 'hub'
        return str(cached)
    monkeypatch.setattr(huggingface_hub, 'hf_hub_download', download)
    verify_d3(Settings(model_dir=model, reference=reference))


def test_silero_state_isolation_if_downloaded():
    model = Path(__file__).resolve().parents[1] / 'models' / 'silero' / 'silero_vad.onnx'
    if not model.is_file():
        pytest.skip('Download Silero first')
    first, second = SileroVad(model), SileroVad(model)
    silence = np.zeros(512, dtype=np.float32)
    p = first.probability(silence)
    first.probability(np.full(512, .1, dtype=np.float32))
    assert second.probability(silence) == pytest.approx(p)
    first.reset()
    assert first.probability(silence) == pytest.approx(p)


def test_tts_cancel_terminates_worker_and_releases_lock(monkeypatch):
    async def scenario():
        spawn = asyncio.create_subprocess_exec
        processes = []
        created = asyncio.Event()
        async def idle_worker(*args, **kwargs):
            process = await spawn(sys.executable, '-c',
                                  'import sys,time; sys.stdin.readline(); time.sleep(60)', **kwargs)
            processes.append(process)
            created.set()
            return process
        monkeypatch.setattr(asyncio, 'create_subprocess_exec', idle_worker)
        tts = SpeechSynthesizer(Settings(tts_enabled=True))
        async def emit(*args): pass
        task = asyncio.create_task(tts.stream('local fixture', emit))
        await created.wait()
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        assert processes[0].returncode is not None
        assert not tts.lock.locked()
    run(scenario())


def test_failed_transcription_closes_the_turn():
    async def scenario():
        class BrokenTranscriber:
            async def transcribe(self, audio): raise RuntimeError('fixture failure')
        events = []
        async def send(e): events.append(e)
        session = Session(send, None, SilentTts(), Settings(), transcriber=BrokenTranscriber())
        await session.receive('{"version":1,"type":"audio.start","turnId":"a","sampleRate":16000,"format":"pcm_s16le","channels":1}')
        await session.receive(json.dumps({'version': 1, 'type': 'audio.chunk', 'turnId': 'a',
                                          'sequence': 0, 'data': base64.b64encode(b'\0\0').decode()}))
        await session.receive('{"version":1,"type":"audio.end","turnId":"a"}')
        await session.task
        assert any(e.get('code') == 'STT_FAILED' for e in events)
        assert events[-1]['type'] == 'turn.end' and session.current_turn is None
    run(scenario())
