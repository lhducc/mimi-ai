"""Require an informed choice before advancing a cinema booking close to start time."""
from datetime import datetime, timezone, timedelta
import math
import re
import unicodedata

VIETNAM = timezone(timedelta(hours=7))


class ShowtimeReadiness:
    def __init__(self):
        self.pending = None
        self.approved = None

    def check(self, service, patch, context, text, turn_id, now=None):
        if service != 'cinema' or not (
            'time' in patch or 'seats' in patch or 'optionIndex' in patch or
            patch.get('step') in ('seats', 'seat', 'review')
        ):
            return None
        state = context.get('state', {}) if context.get('service') == 'cinema' else {}
        day = patch.get('date', state.get('date'))
        time = patch.get('time', state.get('time'))
        if not day or not time:
            return None
        try:
            start = datetime.fromisoformat(f'{day}T{time}:00+07:00')
        except (ValueError, TypeError):
            return None
        current = (now or datetime.now(timezone.utc)).astimezone(VIETNAM)
        minutes = (start - current).total_seconds() / 60
        if minutes <= 0:
            return {'error': 'SHOWTIME_ALREADY_STARTED', 'startsAt': start.isoformat(),
                    'instruction': 'This showtime has started. Do not select seats or claim it is available. Offer a later available session.'}
        key = (patch.get('theater', state.get('theater') or state.get('branchId')),
               patch.get('movieId', state.get('movieId')), day, time)
        if minutes >= 30:
            return None
        if key == self.approved:
            return None
        normalized = ''.join(c for c in unicodedata.normalize('NFD', text.lower())
                             if unicodedata.category(c) != 'Mn').replace('đ', 'd')
        confirms = (re.search(r'\b(van (chon|muon|lay|dat)|(?:minh|toi) dang o rap|dong y|tiep tuc)\b', normalized)
                    and not re.search(r'\b(khong|chua|dung|huy)\b', normalized))
        if self.pending and self.pending['key'] == key and self.pending['turn'] != turn_id and confirms:
            self.approved = key
            self.pending = None
            return None
        self.pending = {'key': key, 'turn': turn_id}
        return {'error': 'IMMINENT_SHOWTIME_CONFIRMATION_REQUIRED',
                'nowLocal': current.strftime('%H:%M ngày %d/%m/%Y'),
                'startsAtLocal': start.strftime('%H:%M ngày %d/%m/%Y'),
                'minutesUntilStart': math.ceil(minutes), 'planningBufferMinutes': 30,
                'instruction': 'Do not apply this selection or advance to seats. Proactively warn how many minutes remain. '
                    'Ask whether the user is already at the cinema or still wants this showtime after the warning. '
                    'Do not claim a measured travel time or that arrival is impossible without an actual route. '
                    '30 minutes is a planning buffer, not a travel estimate. Offer a later catalog showtime when available. '
                    'A confirmation must come from a later user turn, never from your own assumption.'}
