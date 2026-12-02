import asyncio
import json
import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.ui_actions import validate_action
from mimi.catalog_entities import resolve_entity, EntityError
from mimi.tools import CATALOG, execute_tool
from mimi.session import Session
from mimi.config import Settings
from mimi.providers import Completion
from mimi.session import movie_discovery


def test_multi_day_schedule_uses_ui_calendar_without_changing_selection():
    context = {'service': 'cinema', 'state': {'branchId': 'cs-qt', 'theater': 'Cinestar Quốc Thanh',
        'date': '2026-12-01', 'step': 'movie', 'showtimeCalendar': [{'movieId': 'deadpool', 'days': [
            {'date': '2026-12-03', 'times': ['14:30', '18:00', '20:30']},
            {'date': '2026-12-04', 'times': ['18:00']},
            {'date': '2026-12-05', 'times': []},
        ]}]}}
    original = json.dumps(context)
    result, ui = execute_tool('cinema_schedule', json.dumps({'movieId': 'deadpool',
        'dates': ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-10']}), context)
    assert [day['times'] for day in result['days']] == [['14:30', '18:00', '20:30'], ['18:00'], []]
    assert result['unknownDates'] == ['2026-12-10']
    assert ui is None and json.dumps(context) == original


def test_multi_day_schedule_never_substitutes_undated_fixture():
    result, ui = execute_tool('cinema_schedule', '{"movieId":"deadpool","dates":["2026-12-03"]}')
    assert result['error'] == 'CINEMA_CALENDAR_REQUIRED' and ui is None
    with pytest.raises(ValueError):
        execute_tool('cinema_schedule', '{"movieId":"deadpool","dates":["2026-02-30"]}')


def test_open_service_waits_for_restored_review_context():
    async def scenario():
        class Tts: ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    return Completion('', [{'id': 'open', 'function': {'name': 'show_service',
                        'arguments': '{"service":"cinema","surface":"theaters"}'}}], 'fixture', {})
                context = json.loads(messages[-1]['content'])['ui']
                assert context['state']['step'] == 'review'
                assert context['state']['seats'] == ['B5']
                assert '"step": "review"' in messages[0]['content']
                return Completion('Bạn đang kiểm tra đặt vé, ghế B5.', [], 'fixture', {})
        async def send(event):
            if event['type'] == 'ui.proposal':
                # React mounts the surface after receiving the proposal.
                async def publish():
                    await asyncio.sleep(0.01)
                    await session.receive(json.dumps({'version': 1, 'type': 'ui.context',
                        'service': 'cinema', 'revision': 1, 'state': {'step': 'review', 'seats': ['B5']}}))
                tasks.append(asyncio.create_task(publish()))
        tasks = []
        provider = Provider()
        session = Session(send, provider, Tts(), Settings())
        await session.receive('{"version":1,"type":"turn.text","turnId":"open","text":"Mở vé phim"}')
        await session.task
        await asyncio.gather(*tasks)
        assert provider.calls == 2
    asyncio.run(scenario())


def test_touch_during_generation_discards_stale_text_before_tts():
    async def scenario():
        events, spoken = [], []
        class Tts:
            ready = True
            async def stream(self, text, emit): spoken.append(text)
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                if self.calls == 1:
                    await emit('assistant.delta', {'text': 'Bạn muốn xem phim nào?'})
                    await session.receive('{"version":1,"type":"ui.context","service":"cinema","revision":2,"state":{"step":"review"}}')
                    return Completion('Bạn muốn xem phim nào?', [], 'fixture', {})
                assert '"step": "review"' in messages[0]['content']
                return Completion('Bạn đang kiểm tra đặt vé.', [], 'fixture', {})
        async def send(event): events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive('{"version":1,"type":"ui.context","service":"cinema","revision":1,"state":{"step":"movies"}}')
        await session.receive('{"version":1,"type":"turn.text","turnId":"touch","text":"Mình đang ở bước nào?"}')
        await session.task
        assert spoken == ['Bạn đang kiểm tra đặt vé.']
        assert not any('Bạn muốn xem phim nào?' in str(e.get('text', '')) for e in events)
    asyncio.run(scenario())


@pytest.mark.parametrize('text', ['Có những bộ phim nào đang được chiếu', 'Đang chiếu phim gì?', 'Mình muốn xem phim, có những phim nào?', 'Cho mình danh sách phim', 'Các phim đang chiếu ở Quốc Thanh là gì?'])
def test_movie_discovery_does_not_require_a_chosen_movie(text):
    assert movie_discovery(text)


@pytest.mark.parametrize('text', ['Đặt vé xem phim Dune', 'Mua vé cho phim nào cũng được', 'Chọn ghế cho phim Dune', 'Mình muốn xem Dune'])
def test_booking_is_not_restricted_to_discovery(text):
    assert not movie_discovery(text)


def test_movie_discovery_reads_catalog_and_cannot_change_ui():
    async def scenario():
        events=[]
        class Tts: ready=False
        class Provider:
            calls=0
            async def complete(self,messages,tools,emit):
                self.calls+=1
                assert {t['function']['name'] for t in tools} == {'catalog','cinema_sessions'}
                for movie in CATALOG['movies']: assert movie['title'] in messages[0]['content']
                if self.calls==1:
                    return Completion('',[{'id':'unrequested-ui','function':{'name':'show_service','arguments':'{"service":"cinema","surface":"theaters"}'}}], 'fixture',{})
                assert json.loads(messages[-1]['content'])['error']=='DISCOVERY_ONLY'
                return Completion('Danh mục có '+', '.join(m['title'] for m in CATALOG['movies']),[], 'fixture',{})
        async def send(event): events.append(event)
        session=Session(send,Provider(),Tts(),Settings())
        await session.receive('{"version":1,"type":"turn.text","turnId":"list","text":"Có những bộ phim nào đang được chiếu"}')
        await session.task
        assert not any(e['type'] in ('ui.proposal','ui.action') for e in events)
        assert any(e['type']=='assistant.final' and 'Dune' in e['text'] for e in events)
    asyncio.run(scenario())


@pytest.mark.parametrize('raw,expected', [('Sài Gòn', 'TP. Hồ Chí Minh'), ('Hồ Chí Minh','TP. Hồ Chí Minh'), ('thành phố Hồ Chí Minh','TP. Hồ Chí Minh')])
def test_city_aliases_preserve_catalog_identity(raw, expected):
    assert resolve_entity(raw, CATALOG['busCities'], 'origin') == expected
    result, _ = execute_tool('bus_search', json.dumps({'origin':raw,'destination':'Đà Lạt','date':'2026-12-05'}))
    assert len(result['trips']) == 3


@pytest.mark.parametrize('raw', ['rạp Quốc Thanh','Lạc Quốc Thanh','Cinetar Quốc Thanh','Quốc Thanh'])
def test_misheard_theater_prefix_keeps_distinctive_catalog_name(raw):
    service, patch = validate_action(json.dumps({'service':'cinema','theater':raw}))
    assert service == 'cinema' and patch['theater'] == 'Cinestar Quốc Thanh'


def test_ambiguous_theater_is_not_guessed_and_actions_cannot_pay():
    with pytest.raises(EntityError): resolve_entity('Cinestar', CATALOG['theaters'], 'theater')
    assert validate_action('{"service":"bus","count":5}')[1]['count'] == 5
    for action in [{'service':'bus','step':'payment'}, {'service':'bus','count':6}, {'service':'cinema','origin':'Sài Gòn'}]:
        with pytest.raises(ValueError): validate_action(json.dumps(action))


def test_ui_tool_waits_for_result_before_claiming_success_and_receives_touched_context():
    async def scenario():
        events, seen = [], []
        class Tts: ready = False
        class Provider:
            async def complete(self, messages, tools, emit):
                seen.append(messages.copy())
                if len(seen) == 1:
                    return Completion('', [{'id':'action','function':{'name':'update_ui','arguments':json.dumps({
                        'service':'bus','origin':'Đà Lạt','destination':'Sài Gòn','date':'2026-12-05','count':2})}}], 'fixture', {})
                result = json.loads(messages[-1]['content'])
                assert result['applied'] is True and result['ui']['state']['origin'] == 'Đà Lạt'
                return Completion('Đã đổi hành trình trên giao diện.', [], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action':
                assert not any(e['type']=='assistant.final' for e in events)
                assert event['patch']['destination'] == 'TP. Hồ Chí Minh'
                await session.receive(json.dumps({'version':1,'type':'ui.context','service':'bus','revision':2,'state':event['patch']}))
                await session.receive(json.dumps({'version':1,'type':'ui.result','turnId':'turn','actionId':event['actionId'],'ok':True}))
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version':1,'type':'ui.context','service':'bus','revision':1,'state':{'origin':'TP. Hồ Chí Minh'}}))
        await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':'turn','text':'Đổi chiều đi ngày 5 tháng 12, hai người'}))
        await session.task
        assert any(e['type']=='assistant.final' for e in events) and not session.ui_waiters
        assert 'TP. Hồ Chí Minh' in seen[0][0]['content']
    asyncio.run(scenario())


def test_cancel_releases_pending_action_and_ignores_late_ack():
    async def scenario():
        entered = asyncio.Event()
        events=[]
        class Tts: ready=False
        class Provider:
            async def complete(self,*args):
                return Completion('', [{'id':'a','function':{'name':'update_ui','arguments':'{"service":"bus","count":2}'}}], 'fixture', {})
        async def send(event):
            events.append(event)
            if event['type']=='ui.action': entered.set()
        session=Session(send,Provider(),Tts(),Settings())
        await session.receive('{"version":1,"type":"ui.context","service":"bus","revision":1,"state":{}}')
        await session.receive('{"version":1,"type":"turn.text","turnId":"turn","text":"Hai người"}')
        await asyncio.wait_for(entered.wait(), 2)
        action=next(e for e in events if e['type']=='ui.action')
        await session.cancel()
        await session.receive(json.dumps({'version':1,'type':'ui.result','turnId':'turn','actionId':action['actionId'],'ok':True}))
        assert not session.ui_waiters and events[-1]['type']=='turn.cancelled'
    asyncio.run(scenario())


def test_unapplied_planning_text_is_not_spoken_or_shown_as_a_success():
    async def scenario():
        events, spoken = [], []
        class Tts:
            ready=True
            async def stream(self,text,emit): spoken.append(text)
        class Provider:
            calls=0
            async def complete(self,messages,tools,emit):
                self.calls+=1
                if self.calls==1:
                    text='Đã thay đổi xong hành trình của bạn.'
                    await emit('assistant.delta',{'text':text})
                    return Completion(text,[{'id':'a','function':{'name':'update_ui','arguments':'{"service":"bus","count":2}'}}],'fixture',{})
                assert json.loads(messages[-1]['content'])['applied'] is False
                return Completion('Lựa chọn chưa được thay đổi.',[], 'fixture',{})
        async def send(event):
            events.append(event)
            if event['type']=='ui.action':
                await session.receive(json.dumps({'version':1,'type':'ui.result','turnId':'turn','actionId':event['actionId'],'ok':False,'error':'STALE_UI_CONTEXT'}))
        session=Session(send,Provider(),Tts(),Settings())
        await session.receive('{"version":1,"type":"ui.context","service":"bus","revision":1,"state":{}}')
        await session.receive('{"version":1,"type":"turn.text","turnId":"turn","text":"Đổi thành hai người"}')
        await session.task
        assert not any('Đã thay đổi xong' in str(e.get('text','')) for e in events)
        assert spoken==['Lựa chọn chưa được thay đổi.']
    asyncio.run(scenario())
