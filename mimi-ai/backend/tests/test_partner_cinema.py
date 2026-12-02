import asyncio
import json

import pytest

from mimi.config import Settings
from mimi.session import Session
from mimi.ui_actions import validate_action
from mimi.tools import execute_tool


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
