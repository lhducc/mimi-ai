"""Targeted paid QA: main run capped at six calls; followup-only capped at two. Sandbox/test data only."""
import asyncio
from dataclasses import replace
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sys
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mimi.config import Settings
from mimi.providers import ChatProvider
from mimi.session import Session
from mimi.partner_cinema import live_cinemas
from mimi.partner_services import PARTNERS


async def main():
    settings = replace(Settings.load(), live_enabled=True, max_calls=6, tts_enabled=False, stt_enabled=False)
    base = ChatProvider(settings)
    usage = []
    class Provider:
        async def complete(self, *args):
            result = await base.complete(*args)
            usage.append(result.usage)
            return result
    class Tts: ready = False
    records = []
    followup_only = '--followup-only' in sys.argv
    resume = '--resume' in sys.argv or followup_only
    evidence = Path(__file__).resolve().parents[2] / 'artifacts/search-scope-live.json'
    if resume:
        saved = json.loads(evidence.read_text(encoding='utf-8'))
        records = saved['records']
        usage.extend(saved['usage'])
        base.remaining_calls = max(0, 6 - len(usage))
        if followup_only:
            base.remaining_calls = 2
    def make(context):
        events = []
        async def send(event):
            events.append(event)
            if event['type'] == 'ui.action':
                assert event['service'] == 'bus', 'Cinema search must not choose on user behalf'
                state = {**session.ui_context['state'], **event['patch']}
                await session.receive(json.dumps({'version': 1, 'type': 'ui.context', 'service': 'bus',
                    'revision': session.ui_context['revision'] + 1, 'state': state}))
                await session.receive(json.dumps({'version': 1, 'type': 'ui.result', 'turnId': event['turnId'],
                    'actionId': event['actionId'], 'ok': True}))
        session = Session(send, Provider(), Tts(), settings)
        session.ui_context = {'revision': 1, **context}
        return session, events
    async def ask(session, events, text):
        at = len(events)
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': str(len(records)), 'text': text}))
        await session.task
        turn = events[at:]
        records.append({'request': text, 'events': turn})
        errors = [e['code'] for e in turn if e['type'] == 'error']
        assert not errors, errors
        answer = next(e['text'] for e in turn if e['type'] == 'assistant.final')
        print(json.dumps({'request': text, 'answer': answer}, ensure_ascii=False), flush=True)

    try:
        branch = next(c for c in live_cinemas() if 'Sinh Viên' in c['name'])
        session, events = make({'service': 'cinema', 'state': {'branchId': branch['id'], 'theater': branch['name']}})
        if not resume:
            await ask(session, events, 'Mình muốn xem phim Mẹ Mìn hôm nay, hãy tìm rạp có chiếu hôm nay. Chỉ tìm, chưa chọn rạp nhé.')
        else:
            from mimi.cinema_search import search_request
            session.cinema_search = search_request(records[0]['request'], None, session.ui_context, datetime.now(timezone(timedelta(hours=7))).date())
        await ask(session, events, 'Vậy hãy tìm rạp khác có chiếu vào ngày hôm nay là được, giữ đúng phim và ngày nhé.')
        if followup_only:
            return
        tomorrow = (datetime.now(timezone(timedelta(hours=7))).date() + timedelta(days=1)).isoformat()
        trips = PARTNERS.trips('TP. Hồ Chí Minh', 'Đà Lạt', tomorrow, 1)
        detail = PARTNERS.trip(trips[0]['id'])
        deck = detail['decks'][0]
        seat = next(s for s in deck['seats'] if s['status'] == 'AVAILABLE')
        import re
        number = int(re.search(r'(\d+)$', seat['code'])[1])
        state = {'tripId': detail['id'], 'source': 'partner-sandbox', 'catalogReady': True,
            'count': 1, 'passengerCountMode': 'seats', 'seats': [], 'date': tomorrow,
            'seatDecks': [{'deck': d['deck'], 'label': d['label']} for d in detail['decks']],
            'seatInventory': [{'id': s['code'], 'deck': d['deck'], 'row': s['row'], 'column': s['col'],
                'available': s['status'] == 'AVAILABLE'} for d in detail['decks'] for s in d['seats']]}
        session, events = make({'service': 'bus', 'state': state})
        await ask(session, events, f'Tôi muốn ngồi ghế số {number} {deck["label"].lower()}, chọn giúp mình nhé.')
        assert seat['code'] in session.ui_context['state']['seats']
    finally:
        target = Path(__file__).resolve().parents[2] / 'artifacts/search-scope-live.json'
        target.parent.mkdir(exist_ok=True)
        target.write_text(json.dumps({'records': records, 'usage': usage, 'remainingCalls': base.remaining_calls}, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps({'calls': len(usage), 'tokens': sum(u.get('total_tokens', 0) for u in usage), 'remainingCalls': base.remaining_calls}))

asyncio.run(main())
