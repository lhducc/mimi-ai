import asyncio
import json
import pytest
from mimi.config import Settings
from mimi.providers import Completion
from mimi.request_policy import time_preference_only, fried_chicken_request
from mimi.session import Session


@pytest.mark.parametrize('text', ['Mình rảnh sau 20 giờ', 'Chỉ xem sau 20h', 'Mình bận trước tám giờ', 'Rảnh sau 20 giờ, gợi ý suất phù hợp nhé', 'Rảnh sau 20 giờ, chưa chọn suất'])
def test_availability_is_not_a_selection(text):
    assert time_preference_only(text)


@pytest.mark.parametrize('text', ['Chọn suất 20:30', 'Bạn chọn suất 21:15', 'Đặt suất 20:30 sau đó chọn ghế', 'Rảnh sau 20 giờ, chọn suất 21:15, chưa chọn ghế', 'Rảnh sau 20 giờ, bạn tự chọn suất giúp mình'])
def test_actual_selection_or_delegation_is_allowed(text):
    assert not time_preference_only(text)


@pytest.mark.parametrize('text', ['Mình muốn ăn gà rán', 'Đặt gà chiên giúp mình', 'Không uống nước, mình muốn ăn gà rán'])
def test_fried_chicken_is_food(text):
    assert fried_chicken_request(text)


@pytest.mark.parametrize('text', ['Mình muốn uống nước', 'Mình không muốn ăn gà rán', 'Chưa đặt gà chiên', 'Muốn ăn gà rán nhưng đổi ý sang uống nước'])
def test_negative_or_changed_food_intent_does_not_block_drinks(text):
    assert not fried_chicken_request(text)


def test_availability_cannot_select_time_or_open_seats_even_if_model_tries():
    async def scenario():
        events = []
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    await emit('assistant.delta', {'text': 'Đã chọn suất 20:30.'})
                    return Completion('Đã chọn suất 20:30.', [
                        {'id': 'time', 'function': {'name': 'update_ui', 'arguments': '{"service":"cinema","time":"20:30","step":"seats"}'}},
                        {'id': 'seats', 'function': {'name': 'show_service', 'arguments': '{"service":"cinema","surface":"seats"}'}},
                    ], 'fixture', {})
                for result in messages[-2:]:
                    assert json.loads(result['content'])['error'] == 'SHOWTIME_CHOICE_REQUIRED'
                return Completion('Có suất 20:30 và 21:15. Bạn muốn chọn suất nào?', [], 'fixture', {})
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        session.ui_context = {'service': 'cinema', 'revision': 1, 'state': {'movieId': 'dune', 'theater': 'Cinestar Quốc Thanh', 'time': None}}
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Mình rảnh sau 20 giờ'}))
        await session.task
        assert session.ui_context['state']['time'] is None
        assert not any(e['type'] in ('ui.action', 'ui.proposal') for e in events)
        assert not any('Đã chọn' in e.get('text', '') for e in events)
    asyncio.run(scenario())


def test_fried_chicken_cannot_open_drinks_and_service_status_is_honest():
    async def scenario():
        events = []
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                assert not {'show_service', 'update_ui'} & {t['function']['name'] for t in tools}
                if self.calls == 1:
                    await emit('assistant.delta', {'text': 'Mình mở Highlands cho bạn.'})
                    return Completion('Mình mở Highlands cho bạn.', [{'id': 'wrong', 'function': {'name': 'show_service', 'arguments': '{"service":"highlands","surface":"menu"}'}}], 'fixture', {})
                status = json.loads(messages[-1]['content'])
                assert status['error'] == 'FOOD_SERVICE_NOT_READY'
                assert status['serviceStatus']['jollibee']['canOrder'] is False
                return Completion('Bạn muốn ăn gà rán. Jollibee hiện chưa hỗ trợ đặt món trên MiMi.', [], 'fixture', {})
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'a', 'text': 'Mình muốn ăn gà rán'}))
        await session.task
        assert not any(e['type'] in ('ui.action', 'ui.proposal') for e in events)
        assert not any('mở Highlands' in e.get('text', '') for e in events)
        assert any(e['type'] == 'assistant.final' and 'gà rán' in e['text'] for e in events)
    asyncio.run(scenario())


@pytest.mark.parametrize('service,text,patch', [
    ('cinema', 'Tối mai chọn suất 20:30', {'time': '20:30', 'step': 'seats'}),
    ('bus', 'Tối ngày kia tìm chuyến xe đi Đà Lạt', {'origin': 'TP. Hồ Chí Minh', 'destination': 'Đà Lạt', 'step': 'trips'}),
])
def test_relative_day_cannot_preserve_wrong_default(service, text, patch):
    async def scenario():
        events = []
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    return Completion('', [{'id': 'date', 'function': {'name': 'update_ui',
                        'arguments': json.dumps({'service': service, **patch})}}], 'fixture', {})
                error = json.loads(messages[-1]['content'])
                assert error['error'] == 'REQUESTED_DATE_REQUIRED'
                assert len(error['date']) == 10
                return Completion('Mình cần cập nhật đúng ngày trước.', [], 'fixture', {})
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        session.ui_context = {'service': service, 'revision': 1, 'state': {'date': '2000-01-01'}}
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'day', 'text': text}))
        await session.task
        assert not any(e['type'] == 'ui.action' for e in events)
        assert session.ui_context['state']['date'] == '2000-01-01'
    asyncio.run(scenario())
