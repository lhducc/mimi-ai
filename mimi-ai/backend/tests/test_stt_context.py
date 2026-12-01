import asyncio
import json
from copy import deepcopy

from mimi.config import Settings
from mimi.providers import Completion
from mimi.session import Session
from mimi.stt_context import entity_hints
from mimi.tools import CATALOG


def candidates(text, catalog=CATALOG, service=None):
    return {name for hint in entity_hints(text, catalog, service) for name in hint['candidates']}


def test_vocative_does_not_change_pronouns_or_invent_deleted_words():
    for text in ('My ơi, giúp mình nhé', 'Chào Mi, mình muốn đặt vé', 'Alo My, mình cần bạn hỗ trợ', 'Hello My', 'Hello Mi'):
        assert 'MiMi' in candidates(text)
    for text in ('Mình đang ở nhà', 'Bạn giúp mình nhé', 'Bạn My đang ở nhà', 'My name is An', 'Giúp mình một chút nhé'):
        assert 'MiMi' not in candidates(text)


def test_user_confirmed_short_hello_is_a_greeting_not_general_word_replacement():
    hints = entity_hints('Hello nghe mày!', CATALOG)
    assert hints == [{'heard': 'hello nghe may', 'candidates': ['MiMi'],
                      'evidence': 'user-confirmed-greeting', 'requiresConfirmation': False}]
    for text in ('Nghe mày nói rồi', 'Hello, nghe mày nói chuyện', 'Hello, tôi muốn nghe mày hát', 'Mày đang làm gì?', 'Hello mọi người'):
        assert 'MiMi' not in candidates(text)


def test_brand_alias_is_contextual_and_repeat_count_requires_confirmation():
    hint = next(h for h in entity_hints('Mình đặt bàn xíu tại hai lần, nhận ở quầy', CATALOG) if 'Highlands' in h['candidates'])
    assert not hint['requiresConfirmation']
    assert any(h['requiresConfirmation'] for h in entity_hints('Đặt hai lần', CATALOG))
    assert 'Highlands' not in candidates('Mình đã nói hai lần rồi')
    assert 'Highlands' not in candidates('Mình đã nói hai lần rồi', service='highlands')
    assert 'Highlands' not in candidates('Mình đã đặt hai lần rồi', service='highlands')


def test_name_loss_and_catalog_ambiguity_require_clarification():
    hint = next(h for h in entity_hints('Tìm phim hoạt hình ở Xin Thanh cho mình', CATALOG) if 'Cinestar Quốc Thanh' in h['candidates'])
    assert hint['requiresConfirmation']
    assert not candidates('Tôi là sinh viên')
    catalog = deepcopy(CATALOG)
    catalog['theaters'].append('Quốc Thanh')
    hints = entity_hints('Chọn rạp Quốc Thanh', catalog)
    assert any(len(h['candidates']) == 2 and h['requiresConfirmation'] for h in hints)


def test_catalog_refresh_removes_old_names_and_adds_new_names():
    catalog = deepcopy(CATALOG)
    catalog['movies'] = [{'id': 'new', 'title': 'Chuyến phiêu lưu mới'}]
    catalog['theaters'] = ['Rạp Ánh Sao']
    assert 'Chuyến phiêu lưu mới' in candidates('Mình muốn xem Chuyến phiêu lưu mới', catalog)
    assert 'Dune: Phần Hai' not in candidates('Mình muốn xem Dune phần hai', catalog)
    assert 'Cinestar Quốc Thanh' not in candidates('Tìm phim ở Xin Thanh', catalog)


def test_negation_and_raw_text_are_preserved_and_ambiguous_ui_tools_are_blocked():
    async def scenario():
        text = 'Tìm phim ở Xin Thanh, không phải Sinh Viên'
        events = []
        class Tts:
            ready = False
        class Provider:
            calls = 0
            async def complete(self, messages, tools, emit):
                self.calls += 1
                assert next(m['content'] for m in reversed(messages) if m['role'] == 'user') == text
                assert 'requiresConfirmation' in messages[0]['content']
                assert not {'show_service', 'update_ui'} & {t['function']['name'] for t in tools}
                if self.calls == 1:
                    return Completion('', [{'id': 'blocked', 'function': {'name': 'show_service', 'arguments': '{"service":"cinema","surface":"theaters"}'}}], 'fixture', {})
                assert json.loads(messages[-1]['content'])['error'] == 'ENTITY_CLARIFICATION_REQUIRED'
                return Completion('Bạn muốn nói Cinestar Quốc Thanh phải không?', [], 'fixture', {})
        async def send(event):
            events.append(event)
        session = Session(send, Provider(), Tts(), Settings())
        await session.receive(json.dumps({'version': 1, 'type': 'turn.text', 'turnId': 'context', 'text': text}))
        await session.task
        assert not any(event['type'] in ('ui.action', 'ui.proposal') for event in events)
        assert any(event['type'] == 'assistant.final' and 'Quốc Thanh' in event['text'] for event in events)
    asyncio.run(scenario())
