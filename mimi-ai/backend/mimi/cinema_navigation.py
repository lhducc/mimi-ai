"""Require actual screen progression for an explicit cinema branch selection."""
import re
from datetime import datetime, timedelta, timezone
from .catalog_entities import normalized
from .partner_cinema import live_cinemas, live_movies
from .request_policy import relative_booking_day


def navigation_request(text, context, search=None):
    value = normalized(text)
    # A route destination also happens to be a cinema name. It is not a branch choice.
    if re.search(r'\b(?:chuyen|ve xe|tuyen xe|xe khach)\b', value) and not re.search(r'\b(?:rap|phim)\b', value):
        return None
    value = re.sub(r'\b(?:chua|khong|dung)\s+(?:tu\s+)?chon\s+(?:suat(?:\s+hay\s+ghe)?|ghe)\b', '', value)
    if not re.search(r'\b(?:chon|chot|lay|vao|mo|dat)\b', value):
        return None
    if re.search(r'\b(?:khong|chua|dung|goi y|tu van|nen chon|rap nao)\b', value):
        return None
    state = context.get('state', {}) if context.get('service') == 'cinema' else {}
    branches = live_cinemas()
    candidates = []
    for branch in branches:
        name = re.sub(r'\([^)]*\)', '', branch['name'])
        alias = re.sub(r'^(?:cinestar|cgv|lotte cinema)\s+', '', normalized(name))
        if len(alias.split()) >= 2 and re.search(r'\b' + re.escape(alias) + r'\b', value):
            candidates.append(branch)
    if len(candidates) != 1:
        return None
    branch = candidates[0]
    movies = live_movies(branch['partner'])
    title = (search or {}).get('movie')
    current = next((m for m in movies if m['id'] == state.get('movieId')), None)
    movie = next((m for m in movies if title and normalized(m['title']) == normalized(title)), None) or current
    for candidate in movies:
        stem = normalized(re.split(r'[:–-]', candidate['title'])[0])
        if len(stem.split()) >= 2 and re.search(r'\b' + re.escape(stem) + r'\b', value):
            movie = candidate
            break
    patch = {'theater': branch['name'], 'step': 'times' if movie else 'movies'}
    if movie:
        patch['movieId'] = movie['id']
    if (search or {}).get('date'):
        patch['date'] = search['date']
    relative = relative_booking_day(value)
    if relative is not None:
        patch['date'] = (datetime.now(timezone(timedelta(hours=7))).date() + timedelta(days=relative)).isoformat()
    return patch


def navigation_error(request, context):
    if not request:
        return None
    state = context.get('state', {}) if context.get('service') == 'cinema' else {}
    steps = {'branch': 0, 'movie': 1, 'time': 2, 'seat': 3, 'snacks': 4, 'review': 5}
    required_step = 2 if request.get('movieId') else 1
    if (state.get('theater') != request['theater'] or
        request.get('movieId') and state.get('movieId') != request['movieId'] or
        request.get('date') and state.get('date') != request['date'] or
        steps.get(state.get('step'), -1) < required_step):
        return {'error': 'CINEMA_SELECTION_NOT_VISIBLE', 'requiredPatch': request,
                'instruction': 'The user chose this branch/movie. Call update_ui with requiredPatch and wait for UI ACK before claiming it is open/chosen. Open movies after choosing a branch, times after branch+movie. Preserve the known date; do not ask it again. Do not pick a showtime or seats without permission.'}
    return None


def navigation_reply(request, context):
    """A verified picker transition needs a state confirmation, not another model/tool round."""
    if navigation_error(request, context):
        return None
    if request.get('movieId'):
        day = context['state'].get('date')
        label = f' ngày {day[8:10]}/{day[5:7]}' if day else ''
        return f'Đã mở danh sách suất{label} tại {request["theater"]} cho phim bạn đã chọn. Bạn muốn xem suất nào?'
    return f'Đã chọn {request["theater"]} và mở danh sách phim. Bạn muốn xem phim nào?'
