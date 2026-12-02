import asyncio
import json
import pytest
from mimi.config import Settings
from mimi.providers import Completion
from mimi.request_policy import (stated_cinema_party_size, cinema_party_action_error,
                                 cinema_seat_suggestion_request)
from mimi.session import Session


@pytest.mark.parametrize('text,expected', [
    ('Mình đi hai người',2),('Gợi ý ba phương án cho 2 người',2),
    ('Tìm ba ghế liền nhau',3),('Mình đi một mình',1),('Tụi mình đi ba',3),
    ('Không phải hai người, mà ba người',3),('Gợi ý vài phương án ghế giúp mình',None),
    ('Chọn phương án số 2',None),('Xem phim ngày 02/12 suất 18:15',None),
    ('Chọn E6 và E7',None),('Có 2 suất phim nào?',None),
    ('Phim Hai Người có chiếu không?',None),('Không đặt hai ghế',None),
    ('Chưa chốt số người, có thể hai người',None),('Hai người lớn và một người nhỏ',None),
    ('Gợi ý cho 0 người',None),('Gợi ý cho 9 người',None),
    ('Còn hai ghế trống không?',None),('Có hai ghế giá bao nhiêu?',None),
    ('Không còn hai người, đổi thành ba người',3),
])
def test_explicit_user_counts_not_dates_options_or_model_defaults(text,expected):
    assert stated_cinema_party_size(text)==expected


def test_bare_answer_requires_pending_question():
    assert stated_cinema_party_size('2') is None
    assert stated_cinema_party_size('hai',answering=True)==2
    assert stated_cinema_party_size('2 nhé',answering=True)==2


def test_rejects_hallucinated_quantity_on_both_suggestion_paths():
    for name,args in [('update_ui',{'service':'cinema','contextView':'seats','partySize':2}),
                      ('cinema_adjacent_seats',{'count':2}),
                      ('update_ui',{'service':'cinema','suggestedSeats':['F6','F7'],'suggestionReason':'adjacent'})]:
        assert cinema_party_action_error(name,json.dumps(args),None)['error']=='PARTY_SIZE_REQUIRED'
        assert cinema_party_action_error(name,json.dumps(args),3)['error']=='PARTY_SIZE_NOT_CONFIRMED'
        assert cinema_party_action_error(name,json.dumps(args),2) is None


class Tts:
    ready=False


def test_unknown_count_asks_without_model_or_new_seat_suggestions():
    async def scenario():
        class Provider:
            async def complete(self,*args):raise AssertionError('Unknown party must not call LLM')
        events=[]
        async def send(event):events.append(event)
        session=Session(send,Provider(),Tts(),Settings())
        session.ui_context={'service':'cinema','revision':1,'state':{'seats':[], 'cinemaContext':None}}
        await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':'unknown','text':'Gợi ý vài phương án ghế giúp mình'}))
        await session.task
        assert session.cinema_party_size is None and session.awaiting_cinema_party_size
        assert not any(e['type']=='ui.action' for e in events)
        assert next(e['text'] for e in events if e['type']=='assistant.final')=='Bạn muốn mình gợi ý ghế cho bao nhiêu người?'
        assert any(e['type']=='turn.end' for e in events)
    asyncio.run(scenario())


def test_unknown_count_clears_old_model_lens_without_changing_booking():
    async def scenario():
        class Provider:
            async def complete(self,*args):raise AssertionError('Must ask before LLM')
        events=[]
        async def send(event):
            events.append(event)
            if event['type']=='ui.action':
                assert event['patch']=={'contextView':'clear'}
                await session.receive(json.dumps({'version':1,'type':'ui.result','turnId':event['turnId'],
                    'actionId':event['actionId'],'ok':True}))
        session=Session(send,Provider(),Tts(),Settings())
        session.ui_context={'service':'cinema','revision':4,'state':{'seats':['E6'],
            'cinemaContext':{'view':'seats','partySize':2,'options':[{'index':1,'seats':['F6','F7']}]}}}
        await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':'ask','text':'Gợi ý ghế giúp mình'}))
        await session.task
        assert session.ui_context['state']['seats']==['E6']
        assert session.cinema_party_size is None and session.awaiting_cinema_party_size
        assert len([e for e in events if e['type']=='ui.action'])==1
    asyncio.run(scenario())


def test_option_number_does_not_authorize_an_old_two_person_group():
    context={'state':{'cinemaContext':{'options':[{'index':2,'seats':['E6','E7']}]}}}
    raw='{"service":"cinema","optionIndex":2}'
    assert cinema_party_action_error('update_ui',raw,None,context)['error']=='PARTY_SIZE_REQUIRED'
    assert cinema_party_action_error('update_ui',raw,3,context)['error']=='PARTY_SIZE_NOT_CONFIRMED'
    assert cinema_party_action_error('update_ui',raw,2,context) is None
    assert cinema_party_action_error('update_ui',
        '{"service":"cinema","contextView":"seats","partySize":2,"suggestedSeats":["E6","E7","E8"]}',3)['error']=='PARTY_SIZE_NOT_CONFIRMED'


def test_followup_explicit_size_persists_but_model_cannot_replace_it(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        events=[]
        class Provider:
            calls=0
            async def complete(self,messages,tools,emit):
                self.calls+=1
                if self.calls==1:
                    assert 'xác nhận trong phiên cinema: 3' in messages[0]['content']
                    return Completion('',[{'id':'wrong','function':{'name':'update_ui','arguments':'{"service":"cinema","contextView":"seats","partySize":2}'}}],'fake',{})
                error=json.loads(messages[-1]['content'])
                assert error['error']=='PARTY_SIZE_NOT_CONFIRMED' and error['confirmedPartySize']==3
                return Completion('Mình ghi nhận ba người.',[],'fake',{})
        async def send(event):events.append(event)
        p=Provider();session=Session(send,p,Tts(),Settings())
        session.ui_context={'service':'cinema','revision':1,'state':{'seats':[]}}
        for id,text in [('ask','Gợi ý ghế giúp mình'),('count','ba')]:
            await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':id,'text':text}));await session.task
        assert session.cinema_party_size==3 and p.calls==2
        assert not any(e['type']=='ui.action' for e in events)
        await session.receive('{"version":1,"type":"ui.context","service":null,"revision":2,"state":{}}')
        assert session.cinema_party_size is None
    asyncio.run(scenario())


def test_explicit_three_reaches_ui_ack_and_survives_followup(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        events=[]
        class Provider:
            async def complete(self,messages,tools,emit):
                if messages[-1]['role']=='tool':
                    assert json.loads(messages[-1]['content'])['applied']
                    return Completion('Đã hiện phương án cho ba người.',[],'fake',{})
                return Completion('',[{'id':'correct','function':{'name':'update_ui',
                    'arguments':'{"service":"cinema","contextView":"seats","partySize":3}'}}],'fake',{})
        async def send(event):
            events.append(event)
            if event['type']=='ui.action':
                assert event['patch']=={'contextView':'seats','partySize':3}
                await session.receive(json.dumps({'version':1,'type':'ui.context','service':'cinema',
                    'revision':session.ui_context['revision']+1,
                    'state':{'cinemaContext':{'view':'seats','partySize':3}}}))
                await session.receive(json.dumps({'version':1,'type':'ui.result','turnId':event['turnId'],
                    'actionId':event['actionId'],'ok':True}))
        session=Session(send,Provider(),Tts(),Settings())
        session.ui_context={'service':'cinema','revision':1,'state':{}}
        for id,text in [('first','Gợi ý ghế cho ba người'),('next','Gợi ý ghế khác giúp mình')]:
            await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':id,'text':text}))
            await session.task
            assert session.cinema_party_size==3
        assert len([e for e in events if e['type']=='ui.action'])==2
        assert session.ui_context['state']['cinemaContext']['partySize']==3
    asyncio.run(scenario())


def test_known_party_change_and_uncertainty_do_not_keep_old_count(monkeypatch):
    monkeypatch.setenv('MIMI_LIVE_PARTNER_CINEMA','0')
    async def scenario():
        class Provider:
            async def complete(self,*args):return Completion('Bạn đang chọn phim.',[],'fake',{})
        async def send(event):pass
        session=Session(send,Provider(),Tts(),Settings())
        session.ui_context={'service':'cinema','revision':1,'state':{}}
        for id,text,expected in [('two','Mình đi hai người',2),('three','Đổi lại ba người',3),
                                 ('unknown','Chưa chốt số người, gợi ý ghế giúp mình',None)]:
            await session.receive(json.dumps({'version':1,'type':'turn.text','turnId':id,'text':text}));await session.task
            assert session.cinema_party_size==expected
    asyncio.run(scenario())
