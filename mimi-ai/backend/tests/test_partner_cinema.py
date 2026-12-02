import asyncio
import json

import pytest

from mimi.config import Settings
from mimi.session import Session
from mimi.ui_actions import validate_action
from mimi.tools import execute_tool
from mimi.providers import Completion


def test_live_catalog_never_substitutes_legacy_movies_when_partner_unavailable(monkeypatch):
    import mimi.tools as tools
    monkeypatch.setattr(tools, 'live_enabled', lambda: True)
    monkeypatch.setattr(tools, 'live_cinema_summary', lambda _: None)
    result, _ = execute_tool('catalog', '{"service":"cinema"}')
    assert result['movies'] == [] and result['error'] == 'PARTNER_UNAVAILABLE'
    assert 'Dune' not in json.dumps(result)


def test_live_catalog_prefers_visible_partner_movies_and_excludes_upcoming(monkeypatch):
    import mimi.tools as tools
    monkeypatch.setattr(tools, 'live_enabled', lambda: True)
    monkeypatch.setattr(tools, 'live_cinema_summary', lambda _: {'movies': [{'id': 'cgv:9', 'title': 'Other chain'}], 'theaters': []})
    context = {'service': 'cinema', 'state': {'availableMovies': [
        {'id': 'cinestar:14', 'title': 'Đường Đua Sao Băng', 'status': 'NOW_SHOWING'},
        {'id': 'cinestar:15', 'title': 'Sắp chiếu', 'status': 'COMING_SOON'},
    ]}}
    result, _ = execute_tool('catalog', '{"service":"cinema"}', context)
    assert [m['id'] for m in result['movies']] == ['cinestar:14']
    assert result['livePartnerCatalog']


def test_live_movie_ids_validate_against_active_ui_without_http():
    context = {'service': 'cinema', 'state': {
        'branchId': 'cinestar:101',
        'availableBranches': [{'name': 'Cinestar Sandbox'}],
        'availableMovies': [{'id': 'cinestar:301', 'title': 'Phim sandbox mới'}],
        'sessions': [{'time': '22:45'}],
    }}
    service, patch = validate_action(json.dumps({
        'service': 'cinema', 'theater': 'Cinestar Sandbox',
        'movieId': 'Phim sandbox mới', 'time': '22:45',
    }), context)
    assert service == 'cinema'
    assert patch['movieId'] == 'cinestar:301'
    with pytest.raises(ValueError, match='UNKNOWN_SHOWTIME'):
        validate_action('{"service":"cinema","time":"29:99"}', context)


def test_large_cinema_context_is_accepted_but_other_messages_remain_bounded():
    async def scenario():
        events = []

        async def emit(packet):
            events.append(packet)

        session = Session(emit, None, None, Settings())
        state = {'availableMovies': [
            {'id': f'cinestar:{i}', 'title': 'Tên phim tiếng Việt ' * 8}
            for i in range(100)
        ]}
        raw = json.dumps({'version': 1, 'type': 'ui.context', 'service': 'cinema',
                          'revision': 1, 'state': state}, ensure_ascii=False)
        assert 20_000 < len(raw.encode()) < 128_000
        await session.receive(raw)
        assert session.ui_context['state'] == state
        await session.receive(json.dumps({'version': 1, 'type': 'ui.result',
            'turnId': 'turn', 'actionId': 'action', 'ok': True}) + ' ' * 21_000)
        assert events[-1]['code'] == 'MESSAGE_TOO_LARGE'
        await session.receive(raw + ' ' * 128_000)
        assert events[-1]['code'] == 'MESSAGE_TOO_LARGE'
        await session.close()

    asyncio.run(scenario())


def test_sessions_use_active_ui_date_without_legacy_catalog():
    context = {'service': 'cinema', 'state': {
        'movieId': 'cinestar:301', 'theater': 'Cinestar Sandbox', 'date': '2026-12-03',
        'sessions': [{'id': 'cinestar:501', 'time': '22:45', 'soldOut': False}],
    }}
    result, _ = execute_tool('cinema_sessions', json.dumps({
        'movieId': 'cinestar:301', 'theater': 'Cinestar Sandbox',
    }), context)
    assert result['sessions'] == context['state']['sessions']
    assert result['date'] == '2026-12-03'
    assert result['availabilityScope'] == 'current-ui-calendar'


def test_first_valid_action_mounts_surface_before_applying():
    async def scenario():
        events = []
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    return Completion('', [{'id': 'select', 'function': {'name': 'update_ui',
                        'arguments': '{"service":"cinema","theater":"Cinestar Quốc Thanh","movieId":"dune","time":"20:30","step":"seats"}'}}], 'fixture', {})
                assert json.loads(messages[-1]['content'])['applied'] is True
                return Completion('Đã mở sơ đồ ghế.', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.proposal':
                await session.receive(json.dumps({'version': 1, 'type': 'ui.context',
                    'service': 'cinema', 'revision': 1, 'state': {}}))
            if event['type'] == 'ui.action':
                await session.receive(json.dumps({'version': 1, 'type': 'ui.result',
                    'turnId': event['turnId'], 'actionId': event['actionId'], 'ok': True}))
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive('{"version":1,"type":"turn.text","turnId":"a","text":"Đặt vé phim Dune suất 20:30, chưa chọn ghế"}')
        await session.task
        types = [event['type'] for event in events]
        assert types.index('ui.proposal') < types.index('ui.action')
        assert not any(event['type'] == 'error' for event in events)
        await session.close()
    asyncio.run(scenario())


def test_service_open_claim_is_discarded_until_surface_is_mounted():
    async def scenario():
        events = []
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    await emit('assistant.delta', {'text': 'Phần đặt vé đang mở sẵn rồi.'})
                    return Completion('Phần đặt vé đang mở sẵn rồi.', [], 'fixture', {})
                if self.calls == 2:
                    assert '"service": "cinema"' in messages[0]['content']
                return Completion('Bạn chọn hệ thống rạp nhé.', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.proposal':
                await session.receive('{"version":1,"type":"ui.context","service":"cinema","revision":1,"state":{"step":"branch"}}')
        provider = Provider()
        session = Session(send, provider, Tts(), Settings())
        await session.receive('{"version":1,"type":"turn.text","turnId":"open","text":"Mình muốn đặt vé xem phim"}')
        await session.task
        assert provider.calls == 2
        assert any(e['type'] == 'ui.proposal' for e in events)
        assert not any('mở sẵn' in e.get('text', '') for e in events)
        assert any(e['type'] == 'assistant.final' and e['text'] == 'Bạn chọn hệ thống rạp nhé.' for e in events)
        await session.close()
    asyncio.run(scenario())
