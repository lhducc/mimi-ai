from mimi import partner_cinema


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
