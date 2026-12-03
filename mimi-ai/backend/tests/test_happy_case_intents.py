import asyncio
import json
import pytest
from mimi.session import Session, explicit_service_request
from mimi.config import Settings
from mimi.partner_intents import bus_trip_choice, highlands_size_choice
from mimi.request_policy import cinema_seat_preferences
from mimi.cinema_navigation import navigation_request


def bus_context():
    return {'service': 'bus', 'revision': 1, 'state': {'step': 'trips', 'availableTripIds': ['morning', 'afternoon'],
        'availableTrips': [{'id': 'morning', 'index': 1, 'time': '06:00', 'available': 24},
                           {'id': 'afternoon', 'index': 2, 'time': '13:00', 'available': 20}]}}


@pytest.mark.parametrize('text', ['Chọn chuyến số 2, chưa chọn chỗ.', 'Chọn chuyến 2', 'Mình chọn chuyến 13 giờ 0 phút', 'Chọn chuyến 13:00'])
def test_exact_trip_selection_uses_visible_ids_and_never_seats(text):
    assert bus_trip_choice(text, bus_context()) == {'tripId': 'afternoon', 'step': 'seats'}


@pytest.mark.parametrize('text', ['Chọn chuyến số 3', 'Đừng chọn chuyến 2', 'Nên chọn chuyến 2 hay chuyến 1?', 'Chuyến 2 giá bao nhiêu?'])
def test_trip_ambiguity_does_not_select(text):
    assert bus_trip_choice(text, bus_context()) is None


def test_route_intent_wins_old_cinema_context(monkeypatch):
    text = 'Tìm chuyến từ Thành phố Hồ Chí Minh đi Đà Lạt ngày mai.'
    assert explicit_service_request(text) == 'bus'
    monkeypatch.setattr('mimi.cinema_navigation.live_cinemas', lambda: (_ for _ in ()).throw(AssertionError('No cinema lookup for bus')))
    assert navigation_request(text, {'service': 'cinema'}) is None
    assert navigation_request('Đặt vé xe đi Đà Lạt', {'service': 'cinema'}) is None


def test_compound_requests_are_not_truncated_to_a_single_direct_action():
    assert bus_trip_choice('Chọn chuyến số 2 và ghế A2', bus_context()) is None
    assert highlands_size_choice('Size S ít đá 30% đường', {'service': 'highlands'}) is None


@pytest.mark.parametrize('text', ['Cho mình size nhỏ', 'Size S', 'Chọn size s', 'Cỡ nhỏ'])
def test_size_alias_targets_only_current_line_supported_size(text):
    ctx = {'service': 'highlands', 'state': {'lines': [{'index': 1, 'productId': 'coffee', 'quantity': 1}],
        'menuOptions': [{'id': 'coffee', 'sizes': [{'code': 'S'}, {'code': 'M'}]}]}}
    assert highlands_size_choice(text, ctx) == {'lineIndex': 1, 'size': 'S'}
    assert highlands_size_choice('Size L', ctx) is None
    assert highlands_size_choice('Không chọn size S', ctx) is None
    ctx['state']['lines'].append({'index': 2, 'productId': 'coffee'})
    assert highlands_size_choice(text, ctx) is None


def test_first_vip_request_replaces_couple_preference():
    assert cinema_seat_preferences('Cho mình phương án khác, mình thích ghế VIP phía bên phải.') == {'seatKind': 'vip', 'seatSide': 'right'}


@pytest.mark.parametrize('kind', ['bus', 'vip', 'search', 'size'])
def test_grounded_action_is_applied_before_reply_without_model_guess(monkeypatch, kind):
    from mimi import session as module
    search = {'movie': 'Mẹ Mìn', 'date': '2026-12-03', 'complete': True, 'matches': [
        {'branchId': 'cinestar:1', 'movieId': 'cinestar:11', 'theater': 'Cinestar Quốc Thanh', 'time': '18:15'}]}
    monkeypatch.setattr(module, 'cinema_catalog', lambda ctx: {})
    monkeypatch.setattr(module, 'search_request', lambda *args: {'movie': 'Mẹ Mìn', 'date': '2026-12-03'} if kind == 'search' else None)
    monkeypatch.setattr(module, 'find_showtimes', lambda *args: search)
    monkeypatch.setattr(module, 'navigation_request', lambda *args: None)
    monkeypatch.setattr(module, 'entity_hints', lambda *args: [])
    monkeypatch.setattr(module, 'location_query_context', lambda *args: None)
    monkeypatch.setattr('mimi.partner_services.live_services_enabled', lambda: False)
    async def scenario():
        class Provider:
            async def complete(self, *args):
                raise AssertionError('An exact grounded action should not need a model call')
        class Tts: ready = False
        events = []
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action':
                patch = event['patch']
                s.ui_context = {**s.ui_context, 'revision': 2, 'state': {**s.ui_context['state'], **patch}}
                await s.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'], 'actionId': event['actionId'], 'ok': True}))
        s = Session(send, Provider(), Tts(), Settings())
        if kind == 'bus':
            s.ui_context = bus_context()
            text = 'Chọn chuyến số 2, chưa chọn chỗ.'
        elif kind == 'size':
            s.ui_context = {'service': 'highlands', 'revision': 1, 'state': {'lines': [{'index': 1, 'productId': 'coffee'}],
                'menuOptions': [{'id': 'coffee', 'sizes': [{'code': 'S'}]}]}}
            text = 'Size nhỏ'
        else:
            s.ui_context = {'service': 'cinema', 'revision': 1, 'state': {'step': 'seat', 'movieId': 'wrong-film', 'cinemaContext': {'seatPreference': 'couple'}}}
            s.cinema_party_size = 2
            s.cinema_seat_preference = 'couple'
            text = 'Cho mình phương án khác, mình thích ghế VIP phía bên phải.' if kind == 'vip' else 'Mình muốn xem phim Mẹ Mìn hôm nay. Tìm giúp mình rạp có chiếu hôm nay.'
        await s.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'case', 'text': text}))
        await s.task
        assert not [e for e in events if e['type'] == 'error'], events
        actions = [e['patch'] for e in events if e['type'] == 'ui.action']
        assert len(actions) == 1
        assert any(e['type'] == 'assistant.final' for e in events)
        if kind == 'vip':
            assert actions[0] == {'contextView': 'seats', 'partySize': 2, 'seatPreference': 'adjacent', 'seatKind': 'vip', 'seatSide': 'right'}
        if kind == 'search':
            assert actions[0]['cinemaSearch'] == search
            assert s.ui_context['state']['movieId'] == 'wrong-film'  # Search is presentation, no silent booking mutation.
    asyncio.run(scenario())
