from datetime import datetime
from mimi.showtime_readiness import ShowtimeReadiness
import asyncio
import json
from mimi.config import Settings
from mimi.providers import Completion
from mimi.session import Session

NOW = datetime.fromisoformat('2026-12-03T10:03:00+07:00')
CONTEXT = {'service': 'cinema', 'state': {'date': '2026-12-03', 'time': '10:05',
           'theater': 'Cinestar Sinh Viên', 'movieId': 'cinestar:1'}}


def test_two_minute_showtime_requires_a_later_informed_user_confirmation():
    guard = ShowtimeReadiness()
    patch = {'time': '10:05', 'step': 'seats'}
    error = guard.check('cinema', patch, CONTEXT, 'Chọn 10 giờ 05', 'one', NOW)
    assert error['error'] == 'IMMINENT_SHOWTIME_CONFIRMATION_REQUIRED'
    assert error['minutesUntilStart'] == 2
    assert guard.check('cinema', patch, CONTEXT, 'Vẫn chọn', 'one', NOW)
    assert guard.check('cinema', patch, CONTEXT, 'Không muốn tiếp tục', 'two', NOW)
    assert guard.check('cinema', patch, CONTEXT, 'Mình đang ở rạp, vẫn chọn 10:05', 'three', NOW) is None
    assert guard.check('cinema', {'seats': ['E5']}, CONTEXT, 'Chọn ghế E5', 'four', NOW) is None
    assert guard.check('cinema', {'time': '10:10'}, CONTEXT, 'Chọn 10:10', 'five', NOW)


def test_approval_does_not_apply_to_different_movie_branch_date_or_started_show():
    guard = ShowtimeReadiness()
    patch = {'time': '10:05', 'step': 'seats'}
    assert guard.check('cinema', patch, CONTEXT, 'Vẫn chọn', 'first', NOW)
    assert guard.check('cinema', patch, CONTEXT, 'Đồng ý', 'second', NOW) is None
    assert guard.check('cinema', {**patch, 'movieId': 'cinestar:2'}, CONTEXT, 'Chọn phim khác', 'third', NOW)
    assert guard.check('cinema', {**patch, 'theater': 'CGV khác'}, CONTEXT, 'Chọn rạp khác', 'fourth', NOW)
    assert guard.check('cinema', patch, CONTEXT, 'Vẫn chọn', 'fifth', datetime.fromisoformat('2026-12-03T10:05:00+07:00'))['error'] == 'SHOWTIME_ALREADY_STARTED'
    assert guard.check('cinema', {'date': '2026-12-04', 'time': '10:05'}, CONTEXT, 'Ngày mai', 'sixth', NOW) is None


def test_threshold_and_view_only_questions():
    guard = ShowtimeReadiness()
    assert guard.check('cinema', {'time': '10:33'}, CONTEXT, 'Chọn', 'one', NOW) is None
    assert guard.check('cinema', {'contextView': 'price'}, CONTEXT, 'Suất nào rẻ?', 'two', NOW) is None
    assert guard.check('bus', {'time': '10:05'}, CONTEXT, 'Chọn', 'three', NOW) is None


def test_session_blocks_selection_then_applies_after_informed_confirmation(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA', '0')
    monkeypatch.setattr('mimi.session.validate_action', lambda raw, context: ('cinema', {'time': '10:05', 'step': 'seats'}))
    original = ShowtimeReadiness.check
    monkeypatch.setattr(ShowtimeReadiness, 'check', lambda self, *args: original(self, *args, now=NOW))

    async def scenario():
        events = []
        class Tts:
            ready = False
        class Provider:
            async def complete(self, messages, tools, emit):
                if messages[-1]['role'] == 'tool':
                    result = json.loads(messages[-1]['content'])
                    if result.get('error'):
                        assert result['error'] == 'IMMINENT_SHOWTIME_CONFIRMATION_REQUIRED'
                        return Completion('Chỉ còn 2 phút. Bạn đang ở rạp hay vẫn muốn chọn suất này?', [], 'fake', {})
                    assert result['applied']
                    return Completion('Đã mở chọn ghế.', [], 'fake', {})
                return Completion('', [{'id': 'choose', 'function': {'name': 'update_ui',
                    'arguments': '{"service":"cinema","time":"10:05","step":"seats"}'}}], 'fake', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action':
                await session.receive(json.dumps({'version': 1, 'type': 'ui.result',
                    'turnId': event['turnId'], 'actionId': event['actionId'], 'ok': True}))
        session = Session(send, Provider(), Tts(), Settings())
        session.ui_context = {**CONTEXT, 'revision': 1}
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'first', 'text': 'Chọn suất 10:05'}))
        await session.task
        assert not any(e['type'] == 'ui.action' for e in events)
        assert any(e['type'] == 'assistant.final' and '2 phút' in e['text'] for e in events)
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'second', 'text': 'Mình đang ở rạp, vẫn chọn suất đó'}))
        await session.task
        assert len([e for e in events if e['type'] == 'ui.action']) == 1
    asyncio.run(scenario())
