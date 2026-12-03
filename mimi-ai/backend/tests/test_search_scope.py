from datetime import date
import json
from mimi.cinema_search import find_showtimes, search_request
from mimi.bus_seats import lookup_seat, seat_request, selection_error
from mimi.tools import execute_tool
from mimi.partner_policy import partner_selection_error
from mimi.cinema_search import response_errors
import asyncio
from mimi.session import Session
from mimi.config import Settings
from mimi.providers import Completion


def cinema_fixture(monkeypatch):
    from mimi import partner_cinema as p
    movies = [{'id': 'cinestar:11', 'rawId': 11, 'partner': 'cinestar', 'title': 'MẸ MÌN: GIAO KÈO VỚI QUỶ'},
              {'id': 'cgv:22', 'rawId': 22, 'partner': 'cgv', 'title': 'Mẹ Mìn: Giao Kèo Với Quỷ'}]
    cinemas = [{'id': 'cinestar:1', 'rawId': 1, 'partner': 'cinestar', 'name': 'Cinestar Sinh Viên'},
               {'id': 'cgv:2', 'rawId': 2, 'partner': 'cgv', 'name': 'CGV khác'},
               {'id': 'cgv:3', 'rawId': 3, 'partner': 'cgv', 'name': 'CGV mất kết nối'}]
    monkeypatch.setattr(p, 'live_movies', lambda: movies)
    monkeypatch.setattr(p, 'live_cinemas', lambda: cinemas)
    monkeypatch.setattr(p, '_fetch_json', lambda key, url, ttl: None if key.endswith(':3') else [])
    def shows(slug, branch):
        return [{'id': f'{slug}:100', 'movieRawId': 11 if slug == 'cinestar' else 22,
                 'date': '2026-12-04' if slug == 'cinestar' else '2026-12-03',
                 'time': '21:25', 'soldOut': False},
                {'id': f'{slug}:101', 'movieRawId': 11 if slug == 'cinestar' else 22,
                 'date': '2026-12-03', 'time': '18:00', 'soldOut': True}]
    monkeypatch.setattr(p, 'live_showtimes', shows)


def test_searches_other_chain_on_exact_day_without_fallback_to_selected_branch_or_next_day(monkeypatch):
    cinema_fixture(monkeypatch)
    result, ui = execute_tool('cinema_find_showtimes', json.dumps({'movie': 'cinestar:11', 'date': '2026-12-03'}))
    assert ui is None
    assert [(s['theater'], s['movieId'], s['date']) for s in result['matches']] == [('CGV khác', 'cgv:22', '2026-12-03')]
    assert result['complete'] is False and result['unavailableTheaters'] == ['cgv:3']
    assert not find_showtimes('cinestar:11', '2026-12-03', 'CGV khác')['matches']


def test_movie_today_other_cinema_preserves_constraints_and_allows_explicit_date_change(monkeypatch):
    cinema_fixture(monkeypatch)
    ctx = {'service': 'cinema', 'state': {'theater': 'Cinestar Sinh Viên', 'movieId': 'cinestar:11', 'date': '2026-12-04'}}
    first = search_request('Mình muốn xem phim mẹ mìn hôm nay hãy tìm rạp có chiếu hôm nay', None, ctx, date(2026, 12, 3))
    assert first['date'] == '2026-12-03'
    assert search_request('Mình muốn xem phim Mẹ Mìn hôm nay hãy tìm rạp có chiếu hôm nay. Chỉ tìm chưa chọn rạp nhé.', None, ctx, date(2026, 12, 3))['date'] == '2026-12-03'
    follow = search_request('Vậy tìm rạp khác có chiếu hôm nay là được', first, ctx, date(2026, 12, 3))
    assert follow['movie'] == first['movie'] and follow['date'] == first['date']
    assert follow['excludeTheater'] == 'Cinestar Sinh Viên'
    assert search_request('Tìm rạp khác ngày mai', first, ctx, date(2026, 12, 3))['date'] == '2026-12-04'
    assert search_request('Tìm rạp chiếu Mẹ Mìn ngày 05/12', None, ctx, date(2026, 12, 3))['date'] == '2026-12-05'


def bus_context():
    return {'service': 'bus', 'state': {'tripId': 'trip1', 'catalogReady': True, 'source': 'partner-sandbox', 'passengerCountMode': 'seats', 'count': 3,
        'seatDecks': [{'deck': 1, 'label': 'Tầng dưới'}, {'deck': 2, 'label': 'Tầng trên'}],
        'seatInventory': [{'id': 'A02', 'deck': 2, 'row': 1, 'available': True},
                          {'id': 'B02', 'deck': 1, 'row': 1, 'available': True},
                          {'id': 'B03', 'deck': 1, 'row': 1, 'available': False}]}}


def test_bus_numbers_resolve_actual_deck_not_letter_convention():
    ctx = bus_context()
    assert lookup_seat(ctx, '2')['error'] == 'SEAT_AMBIGUOUS'
    assert lookup_seat(ctx, '2', 'Tầng dưới')['matches'][0]['id'] == 'B02'
    assert lookup_seat(ctx, 'A2')['matches'][0]['id'] == 'A02'
    assert lookup_seat(ctx, 'B2', 'Tầng dưới')['matches'][0]['id'] == 'B02'
    assert lookup_seat(ctx, 'A02', 'Tầng dưới')['error'] == 'SEAT_NOT_FOUND'
    assert lookup_seat(ctx, 'B03')['error'] == 'SEAT_UNAVAILABLE'
    assert lookup_seat(ctx, 'A99')['error'] == 'SEAT_NOT_FOUND'
    assert lookup_seat(ctx, '2', 'Tầng 3')['error'] == 'DECK_NOT_FOUND'
    assert lookup_seat({'service': 'bus', 'state': {}}, '2')['error'] == 'SELECT_TRIP_FIRST'
    request = seat_request('Tôi muốn ngồi ghế hàng dưới ghế số 2', ctx)
    assert request == {'label': '2', 'deck': 'Tầng dưới'}
    assert selection_error('Chọn ghế số 2 tầng dưới', {'seats': ['A02']}, ctx)['error'] == 'REQUESTED_BUS_SEAT_REQUIRED'
    assert selection_error('Chọn ghế số 2 tầng dưới', {'seats': ['B02']}, ctx) is None
    assert partner_selection_error('Chọn ghế số 2 tầng dưới', '{"service":"bus","seats":["B02"]}', ctx) is None


def test_bus_seated_coach_numeric_code_is_not_rewritten_to_a2():
    ctx = bus_context()
    ctx['state']['seatInventory'] = [{'id': '02', 'deck': 1, 'row': 1, 'available': True}]
    assert lookup_seat(ctx, '2', 'Tầng dưới')['matches'][0]['id'] == '02'
    assert lookup_seat(ctx, 'A2')['error'] == 'SEAT_NOT_FOUND'


def test_cross_cinema_answer_cannot_switch_dates_or_invent_times():
    result = {'date': '2026-12-03', 'matches': [{'time': '21:25'}]}
    assert response_errors('Suất 21:25 ngày 03/12.', result) == []
    assert response_errors('Suất 21:25 ngày 04/12.', result) == ['SEARCH_DATE_MUST_BE_PRESERVED']
    assert response_errors('Suất 22:00 ngày 03/12.', result) == ['SHOWTIME_NOT_IN_CROSS_CINEMA_RESULTS']


def test_session_search_does_not_apply_wrong_branch_or_speak_wrong_date(monkeypatch):
    cinema_fixture(monkeypatch)
    monkeypatch.setattr('mimi.session.validate_action', lambda raw, context: ('cinema', {'theater': 'Cinestar Sinh Viên', 'date': '2026-12-04'}))
    async def scenario():
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                assert 'CGV khác' in messages[0]['content']
                if self.calls == 1:
                    return Completion('', [{'id': 'bad', 'function': {'name': 'update_ui', 'arguments': '{"service":"cinema","date":"2026-12-04"}'}}], 'fake', {})
                if self.calls == 2:
                    assert 'MOVIE_DATE_SEARCH_CONSTRAINT' in messages[-1]['content']
                    return Completion('CGV khác có suất 21:25 ngày 04/12.', [], 'fake', {})
                return Completion('CGV khác có suất 21:25 ngày 03/12.', [], 'fake', {})
        events = []
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action' and 'cinemaSearch' in event['patch']:
                # Exercise the model fallback when a presentation cannot be applied.
                await s.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'],
                    'actionId': event['actionId'], 'ok': False, 'error': 'TASK_NOT_EDITABLE'}))
        s = Session(send, Provider(), Tts(), Settings())
        s.ui_context = {'service': 'cinema', 'revision': 1, 'state': {'theater': 'Cinestar Sinh Viên'}}
        await s.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'search',
            'text': 'Tìm rạp có chiếu Mẹ Mìn ngày 03/12/2026'}))
        await s.task
        assert not any(e['type'] == 'ui.action' and 'cinemaSearch' not in e['patch'] for e in events)
        assert any(e['type'] == 'assistant.final' and '03/12' in e['text'] for e in events)
        assert not any('04/12' in e.get('text', '') for e in events if e['type'] in ('assistant.final', 'assistant.delta'))
    asyncio.run(scenario())


def test_session_bus_prevents_wrong_deck_then_applies_resolved_seat(monkeypatch):
    monkeypatch.setattr('mimi.session.validate_action', lambda raw, context: ('bus', json.loads(raw)['patch']))
    async def scenario():
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls <= 2:
                    patch = {'seats': ['A02' if self.calls == 1 else 'B02']}
                    return Completion('', [{'id': str(self.calls), 'function': {'name': 'update_ui',
                        'arguments': json.dumps({'service': 'bus', 'patch': patch})}}], 'fake', {})
                return Completion('Đã chọn B02 tầng dưới trên sơ đồ.', [], 'fake', {})
        events = []
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action':
                assert event['patch'] == {'seats': ['B02']}
                await s.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'], 'actionId': event['actionId'], 'ok': True}))
        s = Session(send, Provider(), Tts(), Settings())
        s.ui_context = {**bus_context(), 'revision': 1}
        await s.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'seat', 'text': 'Chọn ghế số 2 tầng dưới'}))
        await s.task
        assert len([e for e in events if e['type'] == 'ui.action']) == 1
        assert not any(e['type'] == 'error' for e in events)
    asyncio.run(scenario())
