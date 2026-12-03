"""Deterministic interval facts for the selected service, expressed in Vietnam time."""
from datetime import datetime, timedelta, timezone


def calendar_conflicts(items, context):
    window = context.get('state', {}).get('scheduleWindow')
    if not isinstance(window, dict) or not window.get('at'):
        return None
    try:
        start = datetime.fromisoformat(window['at'].replace('Z', '+00:00'))
        end = datetime.fromisoformat((window.get('endAt') or window['at']).replace('Z', '+00:00'))
        if start.utcoffset() is None or end.utcoffset() is None or end < start:
            return None
        result = []
        for item in items:
            event_start = datetime.fromisoformat(item['at'])
            event_end = datetime.fromisoformat(item.get('endAt') or item['at'])
            if event_start < end + timedelta(minutes=30) and event_end > start - timedelta(minutes=30):
                overlap = event_start < end and event_end > start
                gap = max(event_start - end, start - event_end, timedelta())
                result.append({'event': item['text'], 'atLocal': item['atLocal'],
                    'endLocal': item.get('endLocal'), 'status': 'overlap' if overlap else 'insufficient_buffer',
                    'gapMinutes': int(gap.total_seconds() / 60), 'requiredBufferMinutes': 30})
        vietnam = timezone(timedelta(hours=7))
        return {'selectedAtLocal': start.astimezone(vietnam).strftime('%H:%M ngày %d/%m/%Y'),
                'selectedEndLocal': end.astimezone(vietnam).strftime('%H:%M ngày %d/%m/%Y'),
                'conflicts': result, 'scope': 'selected service versus the supplied calendar snapshot'}
    except (KeyError, TypeError, ValueError):
        return None
