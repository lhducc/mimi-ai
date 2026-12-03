import asyncio
import json
from copy import deepcopy
import pytest
from mimi.cinema_response import cinema_response_errors, cinema_calendar, cinema_seating_facts
from mimi.request_policy import cinema_selection_error
from mimi.config import Settings
from mimi.providers import Completion
from mimi.session import Session


def context():
    return {'service':'cinema','revision':1,'state':{'date':'2026-12-03','seats':[],
        'cinemaContext':{'view':'price','comparisonScope':'week','sessions':[
            {'id':'a','date':'2026-12-07','time':'13:20','price':75000,'known':True,'recommended':True},
            {'id':'b','date':'2026-12-08','time':'15:05','price':75000,'known':True,'recommended':True},
            {'id':'c','date':'2026-12-08','time':'10:50','price':90000,'known':True,'recommended':False}], 'options':[]}}}


def test_selected_couple_capacity_survives_cleared_suggestions():
    c = {'service': 'cinema', 'state': {'seats': ['H3'], 'cinemaContext': None,
         'selectedSeatDetails': [{'id': 'H3', 'kind': 'couple', 'capacity': 2}]}}
    assert cinema_seating_facts(c, 2) == {'selectedCells': 1, 'selectedPeopleCapacity': 2,
        'partySize': 2, 'enoughForParty': True, 'additionalPeopleCapacityNeeded': 0}
    bad = 'Bạn nói đúng, hàng H là hàng ghế đôi nên H3 tính là hai chỗ. Bạn có muốn mình thêm H2 hoặc H4 để hai người ngồi cạnh nhau không, hay giữ riêng H3?'
    assert 'EXTRA_SEATS_WHEN_PARTY_ALREADY_FITS' in cinema_response_errors(bad, c, 2)
    latest = 'Mình chưa lấy được gợi ý ghế vì hệ thống chưa ghi nhận số người là hai, nên hiện chỉ có H3 trong lựa chọn. Bạn xác nhận giúp mình là đi hai người, và muốn ngồi ghế đôi H2 hay H4 cạnh H3?'
    assert 'KNOWN_PARTY_SIZE_MUST_NOT_BE_REQUESTED_AGAIN' in cinema_response_errors(latest, c, 2)
    assert 'EXTRA_SEATS_WHEN_PARTY_ALREADY_FITS' in cinema_response_errors(latest, c, 2)
    assert 'EXACT_SEAT_SELECTION_DOES_NOT_REQUIRE_PARTY_SIZE' in cinema_response_errors('Bạn cần mấy ghế?', c, None, 'Chọn giúp mình ghế H2')
    assert cinema_response_errors('Ghế đôi H3 đủ cho hai người, không cần chọn thêm ghế.', c, 2) == []
    c['state']['cinemaContext'] = {'options': [{'index': 1, 'seats': ['E1', 'E2', 'E3', 'E4', 'E5'], 'kind': 'adjacent', 'capacity': 5}]}
    assert cinema_response_errors('Ghế đôi H3 vẫn đang chọn. Phương án E1 và E2 là ghế đơn.', c, 5) == []
    assert cinema_seating_facts(c, 4)['additionalPeopleCapacityNeeded'] == 2
    assert 'EXTRA_SEATS_WHEN_PARTY_ALREADY_FITS' not in cinema_response_errors('Bạn có muốn thêm H2 không?', c, 4)
    c['state']['selectedSeatDetails'] = []
    assert cinema_seating_facts(c, 2)['selectedPeopleCapacity'] is None


def test_changed_seat_constraints_must_be_applied_before_explaining_old_options():
    c = {'service': 'cinema', 'state': {'sessionId': 'cinestar:123',
         'cinemaContext': {'view': 'seats', 'partySize': 2}}}
    constraints = {'seatKind': 'vip', 'seatSide': 'right'}
    assert 'SEAT_PREFERENCE_NOT_APPLIED_TO_CURRENT_OPTIONS' in cinema_response_errors('Bạn chọn phương án ở giữa nhé.', c, 2, seat_constraints=constraints)
    c['state']['cinemaContext'].update(constraints)
    assert cinema_response_errors('Chưa tìm được ghế VIP phía phải.', c, 2, seat_constraints=constraints) == []


def test_session_retries_extra_couple_seat_offer_before_speech(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA', '0')
    async def scenario():
        class Provider:
            calls = 0
            async def complete(self, messages, *args):
                self.calls += 1
                assert '"selectedPeopleCapacity": 2' in messages[0]['content']
                if self.calls == 1:
                    return Completion('Bạn có muốn mình thêm H2 hoặc H4 để hai người ngồi cạnh nhau không?', [], 'fake', {})
                return Completion('Ghế đôi H3 đủ cho hai người, không cần thêm ghế.', [], 'fake', {})
        class Tts:
            ready = False
        events = []
        async def send(event): events.append(event)
        p = Provider()
        session = Session(send, p, Tts(), Settings())
        session.ui_context = {'service': 'cinema', 'revision': 1, 'state': {'seats': ['H3'],
            'selectedSeatDetails': [{'id': 'H3', 'kind': 'couple', 'capacity': 2}]}}
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'pair',
            'text': 'Mình đi với người yêu, ghế vừa chọn đủ chưa?'}))
        await session.task
        assert p.calls == 2
        assert any(e['type'] == 'assistant.final' and 'đủ cho hai người' in e['text'] for e in events)
        assert not any('thêm H2' in e.get('text', '') for e in events if e['type'] in ('assistant.final', 'assistant.delta'))
    asyncio.run(scenario())


@pytest.mark.parametrize('text,error',[
    ('Giá thấp nhất là 75.000 đồng, ngày 08/12 lúc 10:50.','WRONG_SHOWTIME_PRICE'),
    ('Thứ 7 ngày 07/12 lúc 13:20, giá 75.000 đồng.','WRONG_WEEKDAY'),
    ('Mình có ba phương án ghế cho bạn.','SEAT_OPTIONS_NOT_CURRENT'),
    ('Mình đã giữ ghế cho bạn.','TRANSACTION_NOT_CONFIRMED'),
    ('Mình đã thanh toán thành công.','TRANSACTION_NOT_CONFIRMED'),
])
def test_rejects_known_v3_false_positives(text,error):
    assert error in cinema_response_errors(text,context())


def test_correct_prices_weekdays_and_preserved_selection_are_allowed():
    assert cinema_calendar(context())['2026-12-07']=='thứ Hai'
    text='Giá thấp nhất là 75.000 đồng: thứ Hai ngày 07/12 lúc 13:20 và thứ Ba ngày 08/12 lúc 15:05. Suất 18:00 ngày mai vẫn giữ nguyên.'
    assert cinema_response_errors(text,context())==[]
    assert cinema_response_errors('Ngày 08/12 lúc 10:50 giá 90.000 đồng.',context())==[]
    assert cinema_response_errors('Suất rẻ nhất là 75.000đ, gồm 13:20 ngày 07/12 và 15:05 ngày 08/12. Giữ nguyên suất 18:15 ngày 03/12.',context())==[]


def test_options_and_hold_are_checked_against_current_evidence():
    c=context();c['state']['cinemaContext']={'view':'seats','options':[{'index':1,'seats':['E6','E7']}]}
    assert cinema_response_errors('Có một phương án E6 và E7.',c)==[]
    assert 'ADJACENT_IS_NOT_COUPLE' in cinema_response_errors('Ghế đôi E6 và E7.',c)
    assert cinema_response_errors('Không còn ghế đôi, mình gợi ý E6 và E7.',c) == []
    couple = deepcopy(c)
    couple['state']['cinemaContext']['options'] = [{'index': 1, 'seats': ['H2'], 'kind': 'couple', 'capacity': 2}]
    assert cinema_response_errors('Mình gợi ý ghế đôi H2 cho hai người.',couple) == []
    assert 'SEAT_NOT_IN_CURRENT_SELECTION_OR_OPTIONS' in cinema_response_errors('Phương án F6 và F7.',c)
    c['state']['reservation']={'status':'PENDING_PAYMENT','expiresAt':'2099-12-03T18:00:00+07:00'}
    assert cinema_response_errors('Mình đã giữ ghế.',c)==[]
    assert cinema_response_errors('Mình đã giữ hai ghế, bạn chưa thanh toán.',c)==[]
    c['state']['reservation']['status']='EXPIRED'
    assert 'TRANSACTION_NOT_CONFIRMED' in cinema_response_errors('Mình đã giữ ghế.',c)


@pytest.mark.parametrize('text,args,rejected',[
    ('Suất nào rẻ nhất?',{'time':'10:50'},True),
    ('So sánh giá trong tuần',{'date':'2026-12-08'},True),
    ('Gợi ý ghế cho hai người',{'seats':['E6','E7']},True),
    ('Đừng đổi suất, chỉ xem giá',{'time':'10:50'},True),
    ('Chưa chọn ghế',{'seats':['E6']},True),
    ('Chọn suất 10:50',{'time':'10:50'},False),
    ('Đổi sang ngày 08/12',{'date':'2026-12-08'},False),
    ('Chọn phương án số 2',{'optionIndex':2},False),
    ('Suất nào rẻ nhất?',{'contextView':'price','comparisonScope':'week'},False),
    ('Không chọn suất 18 giờ, chọn suất 20 giờ',{'time':'20:00'},False),
    ('Chọn suất 20 giờ, thôi đừng đổi suất',{'time':'20:00'},True),
])
def test_questions_negations_and_selections(text,args,rejected):
    error=cinema_selection_error(text,json.dumps({'service':'cinema',**args}),context())
    assert bool(error)==rejected


def test_legacy_suggestion_cannot_destroy_numbered_options():
    c=context();c['state']['cinemaContext']['options']=[{'index':1,'seats':['E6','E7']}]
    raw='{"service":"cinema","suggestedSeats":["E6","E7"],"suggestionReason":"adjacent"}'
    assert cinema_selection_error('Tìm ghế khác',raw,c)['error']=='SEAT_OPTIONS_ACTIVE'
    assert cinema_selection_error('Tìm ghế khác',raw,context()) is None


def test_bad_response_is_not_emitted_or_spoken_before_recovery(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        class Provider:
            calls=0
            async def complete(self,*args):
                self.calls+=1
                return Completion('Có ba phương án ghế.' if self.calls==1 else 'Bạn chưa có phương án ghế hiện hành.',[],'fake',{})
        class Tts:ready=False
        events=[]
        async def send(event):events.append(event)
        provider=Provider();s=Session(send,provider,Tts(),Settings());s.ui_context=deepcopy(context())
        await s.receive(json.dumps({'version':1,'type':'turn.text','turnId':'r','text':'Mình đang xem gì?'}));await s.task
        assert provider.calls==2
        assert not any('Có ba' in e.get('text','') for e in events if e['type'] in ('assistant.delta','assistant.final'))
        assert any(e.get('reason')=='CINEMA_RESPONSE_MISMATCH' for e in events)
        assert events[-1]['type']=='turn.end'
    asyncio.run(scenario())


@pytest.mark.parametrize('text,patch,expected',[
    ('Suất nào rẻ nhất?',{'time':'10:50'},'CINEMA_SELECTION_NOT_AUTHORIZED'),
    ('Đừng đổi suất',{'time':'10:50'},'CINEMA_SELECTION_NOT_AUTHORIZED'),
    ('Mình đi hai người',{'suggestedSeats':['E6','E7'],'suggestionReason':'adjacent'},'SEAT_OPTIONS_ACTIVE'),
])
def test_session_blocks_mutation_before_it_reaches_ui(monkeypatch,text,patch,expected):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        class Provider:
            calls=0
            async def complete(self,messages,*args):
                self.calls+=1
                if self.calls==1:
                    return Completion('',[{'id':'bad','function':{'name':'update_ui',
                        'arguments':json.dumps({'service':'cinema',**patch})}}],'fake',{})
                assert json.loads(messages[-1]['content'])['error']==expected
                return Completion('Mình giữ nguyên lựa chọn hiện tại.',[],'fake',{})
        class Tts:ready=False
        events=[]
        async def send(event):events.append(event)
        s=Session(send,Provider(),Tts(),Settings());s.ui_context=context()
        s.ui_context['state']['cinemaContext']['options']=[{'index':1,'seats':['E6','E7']}]
        before=deepcopy(s.ui_context)
        await s.receive(json.dumps({'version':1,'type':'turn.text','turnId':'g','text':text}));await s.task
        assert s.ui_context==before
        assert not any(e['type']=='ui.action' for e in events)
        assert not any(e['type']=='error' for e in events)
    asyncio.run(scenario())


def test_touch_during_model_response_discards_old_text_and_uses_new_selection(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        class Provider:
            calls=0
            async def complete(self,*args):
                self.calls+=1
                if self.calls==1:
                    await s.receive(json.dumps({'version':1,'type':'ui.context','service':'cinema',
                        'revision':2,'state':{'date':'2026-12-03','seats':['E7']}}))
                    return Completion('Đang chọn E6 và E7.',[],'fake',{})
                return Completion('Đang chọn E7.',[],'fake',{})
        class Tts:ready=False
        events=[]
        async def send(event):events.append(event)
        s=Session(send,Provider(),Tts(),Settings());s.ui_context=context()
        s.ui_context['state']['seats']=['E6','E7']
        await s.receive(json.dumps({'version':1,'type':'turn.text','turnId':'touch','text':'Mình đang chọn ghế nào?'}));await s.task
        assert next(e['text'] for e in events if e['type']=='assistant.final')=='Đang chọn E7.'
        assert not any('E6' in e.get('text','') for e in events if e['type']=='assistant.delta')
    asyncio.run(scenario())
