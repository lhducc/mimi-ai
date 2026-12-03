import asyncio
import json
from mimi.cinema_navigation import navigation_request, navigation_error
from mimi.session import Session
from mimi.providers import Completion
from mimi.config import Settings


def fixture(monkeypatch):
    branches = [{'id': 'cinestar:1', 'partner': 'cinestar', 'name': 'Cinestar Quốc Thanh (TP.HCM)'},
                {'id': 'cinestar:2', 'partner': 'cinestar', 'name': 'Cinestar Sinh Viên (TP.HCM)'}]
    monkeypatch.setattr('mimi.cinema_navigation.live_cinemas', lambda: branches)
    monkeypatch.setattr('mimi.cinema_navigation.live_movies', lambda partner: [{'id': 'cinestar:11', 'title': 'MẸ MÌN: GIAO KÈO VỚI QUỶ'}])
    return branches


def test_branch_choice_retains_movie_date_and_requires_next_stage(monkeypatch):
    branches = fixture(monkeypatch)
    ctx = {'service': 'cinema', 'state': {'theater': branches[0]['name'], 'movieId': 'cinestar:11', 'step': 'branch', 'date': '2026-12-03'}}
    patch = navigation_request('Chọn cho mình rạp Quốc Thanh đi', ctx, {'movie': 'Mẹ Mìn: Giao Kèo Với Quỷ', 'date': '2026-12-03'})
    assert patch == {'theater': branches[0]['name'], 'movieId': 'cinestar:11', 'step': 'times', 'date': '2026-12-03'}
    assert navigation_error(patch, ctx)['error'] == 'CINEMA_SELECTION_NOT_VISIBLE'
    ctx['state']['step'] = 'time'
    assert navigation_error(patch, ctx) is None
    assert navigation_request('Chọn rạp Sinh Viên', {'service': None, 'state': {}}) == {'theater': branches[1]['name'], 'step': 'movies'}
    assert navigation_request('Mình chốt Mẹ Mìn ở Quốc Thanh', {'service': None, 'state': {}})['step'] == 'times'
    assert navigation_request('Đừng chọn Quốc Thanh', ctx) is None
    assert navigation_request('Gợi ý rạp Quốc Thanh có được không?', ctx) is None


def test_session_cannot_claim_selection_without_ui_progression(monkeypatch):
    branches = fixture(monkeypatch)
    monkeypatch.setattr('mimi.session.validate_action', lambda raw, context: ('cinema', {'theater': branches[0]['name'], 'movieId': 'cinestar:11', 'step': 'times'}))
    async def scenario():
        events = []
        action_count = 0
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    assert '"step": "time"' in messages[0]['content']
                    return Completion('Đã mở danh sách suất cho Mẹ Mìn ở Quốc Thanh.', [], 'fake', {})
                if self.calls == 2:
                    assert 'CINEMA_SELECTION_NOT_VISIBLE' in messages[-1]['content']
                    return Completion('', [{'id': 'apply', 'function': {'name': 'update_ui',
                        'arguments': '{"service":"cinema","theater":"Cinestar Quốc Thanh (TP.HCM)","movieId":"cinestar:11","step":"times"}'}}], 'fake', {})
                return Completion('Đã mở danh sách suất cho Mẹ Mìn ở Quốc Thanh.', [], 'fake', {})
        async def send(event):
            nonlocal action_count
            events.append(event)
            if event['type'] == 'ui.action':
                action_count += 1
                if action_count == 1:
                    await s.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'],
                        'actionId': event['actionId'], 'ok': False, 'error': 'STALE_UI_CONTEXT'}))
                    return
                await s.receive(json.dumps({'version': 1, 'type': 'ui.context', 'service': 'cinema', 'revision': 2,
                    'state': {'theater': branches[0]['name'], 'movieId': 'cinestar:11', 'step': 'time'}}))
                await s.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'], 'actionId': event['actionId'], 'ok': True}))
        s = Session(send, Provider(), Tts(), Settings())
        s.ui_context = {'service': 'cinema', 'revision': 1, 'state': {'theater': branches[0]['name'], 'movieId': 'cinestar:11', 'step': 'branch'}}
        await s.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'choice', 'text': 'Chọn giúp mình rạp Quốc Thanh đi'}))
        await s.task
        assert s.ui_context['state']['step'] == 'time'
        assert action_count == 2
        assert not any('bạn muốn ngày nào' in e.get('text', '') for e in events if e['type'] in ('assistant.final', 'assistant.delta'))
        assert not any(e['type'] == 'error' for e in events)
    asyncio.run(scenario())
