"""Resolve natural seat references against the current trip, never an assumed layout."""
import re
from .catalog_entities import normalized


def lookup_seat(context, label, deck=None, row=None):
    state = context.get('state', {}) if context.get('service') == 'bus' else {}
    if not state.get('tripId'):
        return {'error': 'SELECT_TRIP_FIRST', 'matches': []}
    inventory = state.get('seatInventory') or []
    decks = state.get('seatDecks') or []
    if deck:
        by_label = [d['deck'] for d in decks if normalized(d.get('label', '')) == normalized(deck)]
        if not by_label:
            return {'error': 'DECK_NOT_FOUND', 'matches': [], 'decks': decks}
        allowed_decks = set(by_label)
    else:
        allowed_decks = {s.get('deck') for s in inventory}
    token = re.sub(r'\s+', '', label).upper()
    numeric = token.isdigit()
    named = re.fullmatch(r'([A-Z]+)(\d+)', token)
    matches = []
    for seat in inventory:
        code = str(seat.get('id', '')).upper()
        digits = re.search(r'(\d+)$', code)
        code_parts = re.fullmatch(r'([A-Z]+)(\d+)', code)
        same = (int(digits[1]) == int(token) if numeric and digits else
                named[1] == code_parts[1] and int(named[2]) == int(code_parts[2]) if named and code_parts else code == token)
        if same and seat.get('deck') in allowed_decks and (row is None or seat.get('row') == row):
            matches.append(seat)
    return {'tripId': state['tripId'], 'matches': matches,
            'error': 'SEAT_NOT_FOUND' if not matches else 'SEAT_AMBIGUOUS' if len(matches) > 1 else 'SEAT_UNAVAILABLE' if not matches[0].get('available') else None,
            'instruction': 'Use exact id from this trip only. If ambiguous, ask which deck/label; never assume A means lower deck. '
                'Unavailable seats cannot be selected. A unique available match can be selected if the user asked to select, without asking passenger count.'}


def seat_request(text, context):
    value = normalized(text)
    if context.get('service') != 'bus' or not re.search(r'\b(?:ghe|cho|giuong)\b', value):
        return None
    label = re.search(r'\b([a-z])\s*(\d{1,2})\b', value)
    number = re.search(r'\b(?:ghe|cho|giuong)\s+(?:so\s+)?(\d{1,2})\b', value)
    if not label and not number:
        return None
    deck = 'Tầng dưới' if re.search(r'\b(?:tang|hang)\s+duoi\b', value) else 'Tầng trên' if re.search(r'\b(?:tang|hang)\s+tren\b', value) else None
    return {'label': label[1].upper() + label[2] if label else number[1], 'deck': deck}


def selection_error(text, patch, context):
    request = seat_request(text, context)
    if not request or 'seats' not in patch:
        return None
    result = lookup_seat(context, **request)
    if result['error']:
        return result
    expected = result['matches'][0]['id']
    current = set(context.get('state', {}).get('seats', []))
    if expected not in patch['seats'] or set(patch['seats']) - current - {expected}:
        return {'error': 'REQUESTED_BUS_SEAT_REQUIRED', 'requestedSeat': expected,
                'instruction': 'Select only the exact resolved seat from this trip; preserve existing seats unless the user asks to replace. Do not invent a code or select a default group.'}
    return None
