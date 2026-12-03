import asyncio
import base64
import json

from mimi import partner_cinema
from mimi.config import Settings
from mimi.protocol import DeviceLocation
from mimi.session import Session


def test_area_search_includes_all_chains_and_uses_actual_addresses(monkeypatch):
    cinemas = [
        {'id': 'cinestar:1', 'name': 'Cinestar Sinh Viên', 'address': 'Thành phố Thủ Đức', 'city': 'Hồ Chí Minh'},
        {'id': 'cgv:2', 'name': 'CGV Gigamall', 'address': 'Phạm Văn Đồng, Thủ Đức', 'city': 'Hồ Chí Minh'},
        {'id': 'lotte:3', 'name': 'LOTTE Cinema', 'address': 'Võ Văn Ngân, Thủ Đức', 'city': 'Hồ Chí Minh'},
        {'id': 'cinestar:4', 'name': 'Cinestar Quốc Thanh', 'address': 'Nguyễn Trãi, Quận 1', 'city': 'Hồ Chí Minh'},
    ]
    calls = []
    def branches(partner=None):
        calls.append(partner)
        return cinemas
    monkeypatch.setattr(partner_cinema, 'live_cinemas', branches)
    context = partner_cinema.location_query_context('Mình ở Thủ Đức thì rạp nào gần mình?')
    assert calls == [None]
    assert {item['id'] for item in context['candidates']} == {'cinestar:1', 'cgv:2', 'lotte:3'}
    assert context['candidates'][0]['id'] == 'cgv:2'
    assert context['distanceKnown'] is False
    assert partner_cinema.location_query_context(
        'Mình ở Thủ Đức thì rạp nào gần chỗ mình?',
        DeviceLocation(latitude=10.86, longitude=106.65, accuracy=20),
    )['kind'] == 'area'
    assert all(item['matchedArea'] == 'thu duc' for item in context['candidates'])
    assert partner_cinema.location_query_context('Mình ở đường Nguyễn Trãi thì có rạp nào gần?')['candidates'][0]['id'] == 'cinestar:4'
    assert partner_cinema.location_query_context('Rạp nào gần khu vực Không Tồn Tại?')['candidates'] == []
    assert partner_cinema.location_query_context('Cho mình chọn suất phim 19 giờ') is None


def test_catalog_keeps_all_branches_instead_of_truncating_later_chains(monkeypatch):
    cinemas = [{'name': f'Cinestar {i}', 'city': 'Hồ Chí Minh', 'address': 'Quận 1'} for i in range(35)]
    cinemas += [{'name': 'LOTTE Thủ Đức', 'city': 'Hồ Chí Minh', 'address': 'Thủ Đức'}]
    monkeypatch.setattr(partner_cinema, 'live_cinemas', lambda _: cinemas)
    monkeypatch.setattr(partner_cinema, 'live_movies', lambda _: [])
    result = partner_cinema.live_cinema_summary()
    assert len(result['theaters']) == len(result['cinemas']) == 36
    assert 'LOTTE Thủ Đức' in result['theaters']


def test_nearby_requires_remaining_showtimes_and_uses_device_position(monkeypatch):
    cinemas = [
        {'id': f'cgv:{i}', 'rawId': i, 'partner': 'cgv', 'name': f'Rạp {i}', 'city': 'Hồ Chí Minh',
         'address': '', 'latitude': 10.8 + i / 100, 'longitude': 106.7, 'locationVerified': i != 0}
        for i in range(4)
    ]
    monkeypatch.setattr(partner_cinema, 'live_cinemas', lambda: cinemas)
    monkeypatch.setattr(partner_cinema, 'live_movies', lambda: [
        {'id': 'cgv:10', 'title': 'Phim thử', 'status': 'NOW_SHOWING'},
    ])
    monkeypatch.setattr(partner_cinema, 'live_showtimes', lambda _, branch: [
        {'date': '2026-12-12', 'time': time, 'movieId': 'cgv:10', 'soldOut': False, 'available': seats}
        for time, seats in [('19:30', 3), ('20:45', 0 if branch == 1 else 3)]
    ])
    request = 'Tìm rạp gần đây ngày 12/12/2026 sau tám giờ tối'
    result = partner_cinema.location_query_context(
        request, DeviceLocation(latitude=10.8, longitude=106.7, accuracy=25),
    )
    assert result['after'] == '20:00'
    assert [item['id'] for item in result['candidates']] == ['cgv:2', 'cgv:3']
    assert result['candidates'][0]['showtimes'] == [{'time': '20:45', 'title': 'Phim thử', 'available': 3}]
    area_fallback = partner_cinema.location_query_context(
        request, DeviceLocation(latitude=10.8, longitude=106.7, accuracy=5000),
    )
    assert area_fallback['distanceKnown'] is False


def test_nearest_branch_does_not_require_remaining_showtimes(monkeypatch):
    branch = {'id': 'cinestar:1', 'rawId': 1, 'partner': 'cinestar', 'name': 'Cinestar Hiệp Phú',
              'address': '2 Trương Thị Hoa', 'city': 'Hồ Chí Minh', 'latitude': 10.8633,
              'longitude': 106.6477, 'locationVerified': True}
    monkeypatch.setattr(partner_cinema, 'live_cinemas', lambda: [branch])
    def unexpected_showtime_lookup(*_):
        raise AssertionError('A request for the nearest branch should use the directory')
    monkeypatch.setattr(partner_cinema, 'live_showtimes', unexpected_showtime_lookup)
    query = 'tìm giúp tôi rạp gần tôi nhất'
    context = partner_cinema.location_query_context(
        query, DeviceLocation(latitude=10.86, longitude=106.65, accuracy=20),
    )
    assert context['kind'] == 'branch'
    assert context['candidates'][0]['id'] == branch['id']
    assert 'Cinestar Hiệp Phú' in partner_cinema.nearby_reply(context)
    assert partner_cinema.location_query_context(
        'Rạp phim nào gần chỗ tôi nhất?', DeviceLocation(latitude=10.86, longitude=106.65, accuracy=20),
    )['kind'] == 'branch'
    assert partner_cinema.location_query_context(
        'Tìm giúp mình rạp chiếu phim nhé', DeviceLocation(latitude=10.86, longitude=106.65, accuracy=20),
    )['kind'] == 'branch'
    assert partner_cinema.location_query_context(
        'Mình muốn tìm rạp phim gần với mình nhất.', DeviceLocation(latitude=10.86, longitude=106.65, accuracy=20),
    )['kind'] == 'branch'
    unavailable = partner_cinema.location_query_context(query)
    assert unavailable['distanceKnown'] is False
    assert 'bật quyền Vị trí' in partner_cinema.nearby_reply(unavailable)


def test_voice_uses_fix_arriving_after_the_transcript(monkeypatch):
    branch = {'id': 'cinestar:1', 'rawId': 1, 'partner': 'cinestar', 'name': 'Cinestar Hiệp Phú',
              'address': '2 Trương Thị Hoa', 'city': 'Hồ Chí Minh', 'latitude': 10.8633,
              'longitude': 106.6477, 'locationVerified': True}
    monkeypatch.setattr(partner_cinema, 'live_cinemas', lambda: [branch])

    async def scenario():
        transcript = asyncio.Event()
        events = []
        utterances = iter(['Mình muốn tìm gặp phim gần với mình nhất.', 'Tìm cho mình gặp gần nhất trước.'])

        class Transcriber:
            async def stream(self, queue, emit):
                await queue.get()
                return next(utterances)

        class Provider:
            async def complete(self, *args):
                raise AssertionError('The nearest branch should be read from the directory')

        class Tts:
            ready = False

        async def send(event):
            events.append(event)
            if event['type'] == 'transcript.final':
                transcript.set()

        session = Session(send, Provider(), Tts(), Settings(), transcriber=Transcriber())
        position = {'version': 1, 'type': 'turn.location', 'location': {
            'latitude': 10.86, 'longitude': 106.65, 'accuracy': 20,
        }}
        for turn_id in ('voice', 'voice-followup'):
            transcript.clear()
            await session.receive(json.dumps({'version': 1, 'type': 'audio.start', 'turnId': turn_id,
                                             'sampleRate': 16000, 'format': 'pcm_s16le', 'channels': 1,
                                             'locationPending': True}))
            await session.receive(json.dumps({'version': 1, 'type': 'audio.chunk', 'turnId': turn_id,
                                             'sequence': 0, 'data': base64.b64encode(b'\0\0' * 512).decode()}))
            await asyncio.wait_for(transcript.wait(), 1)
            await session.receive(json.dumps({**position, 'turnId': 'previous'}))
            assert not session.position_waiter.done()
            await session.receive(json.dumps({**position, 'turnId': turn_id}))
            await asyncio.wait_for(session.task, 2)
            assert session.position_waiter is None
        replies = [event['text'] for event in events if event['type'] == 'assistant.final']
        assert len(replies) == 2 and all('Cinestar Hiệp Phú' in reply for reply in replies)
        assert [event['text'] for event in events if event['type'] == 'transcript.final'] == [
            'Mình muốn tìm gặp phim gần với mình nhất.', 'Tìm cho mình gặp gần nhất trước.',
        ]

    asyncio.run(scenario())


def test_transcript_repair_preserves_unrelated_requests():
    assert partner_cinema.repair_cinema_transcript(
        'Mình muốn gặp bạn ở gần đây.', cinema_context=True,
    ) == 'Mình muốn gặp bạn ở gần đây.'
    assert partner_cinema.repair_cinema_transcript(
        'Tìm cho mình gặp gần nhất trước.',
    ) == 'Tìm cho mình gặp gần nhất trước.'
