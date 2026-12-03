"""Check concrete cinema claims against the final UI snapshot before speech.

This is a conservative numeric/seat/weekday check, not a general language judge.
Benchmark scoring must retain human review for claims this parser cannot verify.
"""
import re
import unicodedata
from datetime import date, datetime, timezone
from .request_policy import explicit_cinema_seat_choice


def cinema_calendar(context):
    state = context.get('state', {})
    days = {state.get('date')}
    days.update(s.get('date') for s in (state.get('cinemaContext') or {}).get('sessions', []))
    labels = ('thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy', 'Chủ nhật')
    result = {}
    for day in sorted(d for d in days if isinstance(d, str)):
        try:
            result[day] = labels[date.fromisoformat(day).weekday()]
        except ValueError:
            continue
    return result


def cinema_seating_facts(context, party_size):
    """Keep physical cells and the number of people they accommodate distinct."""
    state = context.get('state', {})
    selected = state.get('seats') or []
    details = state.get('selectedSeatDetails') or []
    by_id = {s.get('id'): s for s in details if isinstance(s, dict)}
    known = bool(selected) and all(
        seat in by_id and type(by_id[seat].get('capacity')) is int and by_id[seat]['capacity'] > 0
        for seat in selected)
    capacity = sum(by_id[seat]['capacity'] for seat in selected) if known else None
    return {'selectedCells': len(selected), 'selectedPeopleCapacity': capacity,
            'partySize': party_size,
            'enoughForParty': capacity >= party_size if capacity is not None and party_size is not None else None,
            'additionalPeopleCapacityNeeded': max(0, party_size - capacity) if capacity is not None and party_size is not None else None}


def cinema_response_errors(text, context, party_size=None, request_text=None, seat_constraints=None):
    if context.get('service') != 'cinema':
        return []
    state = context.get('state', {})
    lens = state.get('cinemaContext') or {}
    options = lens.get('options', [])
    sessions = lens.get('sessions', [])
    value = ''.join(c for c in unicodedata.normalize('NFD', text.lower())
                    if unicodedata.category(c) != 'Mn').replace('đ', 'd')
    errors = []
    if seat_constraints and state.get('sessionId') and any(lens.get(key) != val for key, val in seat_constraints.items()):
        errors.append('SEAT_PREFERENCE_NOT_APPLIED_TO_CURRENT_OPTIONS')
    if party_size is not None and (
        re.search(r'\b(?:he thong|phien)\b.{0,35}\b(?:chua|khong)\b.{0,20}\b(?:ghi nhan|cap nhat|xac nhan)\b.{0,30}\bso (?:nguoi|ghe)\b', value)
        or re.search(r'\b(?:xac nhan|cho minh biet|can|di)\b.{0,20}\b(?:may|bao nhieu)\s+(?:nguoi|ghe)\b', value)
        or re.search(r'\bban\s+xac nhan\b.{0,25}\bdi\s+(?:\d+|mot|hai|ba|bon|nam)\s+nguoi\b', value)
    ):
        errors.append('KNOWN_PARTY_SIZE_MUST_NOT_BE_REQUESTED_AGAIN')
    if request_text and explicit_cinema_seat_choice(request_text) and re.search(r'\b(?:may|bao nhieu)\s+(?:nguoi|ghe)\b', value):
        errors.append('EXACT_SEAT_SELECTION_DOES_NOT_REQUIRE_PARTY_SIZE')
    seating = cinema_seating_facts(context, party_size)
    if seating['enoughForParty']:
        for clause in re.split(r'[.!?;\n]', value):
            if re.search(r'\b(?:khong|chang|khoi)\s+(?:can\s+|phai\s+)?(?:chon\s+|dat\s+|lay\s+)?them\b', clause):
                continue
            if re.search(r'\bthem\b.{0,35}\b(?:ghe|[a-z]\d{1,3})\b', clause):
                errors.append('EXTRA_SEATS_WHEN_PARTY_ALREADY_FITS')
        selected = {seat.lower() for seat in state.get('seats', [])}
        mentions = set(re.findall(r'\b[a-z]\d{1,3}\b', value))
        if mentions - selected and re.search(r'\b(?:muon|nen|can)\b.{0,35}\b(?:chon|ngoi)\b.{0,50}\b(?:canh|lien ke)\b', value):
            errors.append('EXTRA_SEATS_WHEN_PARTY_ALREADY_FITS')
    option_claim = re.search(r'\b(?:co|hien|goi y|gom)\s+(?:cho ban\s+)?(\d|mot|hai|ba)\s+phuong an\b', value)
    if option_claim:
        count = {'mot': 1, 'hai': 2, 'ba': 3}.get(option_claim[1], option_claim[1])
        if int(count) != len(options):
            errors.append('SEAT_OPTIONS_NOT_CURRENT')
    transaction_claims = re.findall(r'\b(?:da|dang)\s+(giu cho|giu(?:\s+(?:\d+|mot|hai|ba|bon))?\s+ghe|thanh toan|phat hanh ve)\b', value)
    if transaction_claims:
        # A successful hold is not a payment or an issued ticket.
        reservation = state.get('reservation') or {}
        try:
            live_hold = (reservation.get('status') == 'PENDING_PAYMENT' and
                         datetime.fromisoformat(reservation['expiresAt'].replace('Z', '+00:00')) > datetime.now(timezone.utc))
        except (KeyError, ValueError, TypeError):
            live_hold = False
        if any(claim in ('thanh toan', 'phat hanh ve') for claim in transaction_claims) or not live_hold:
            errors.append('TRANSACTION_NOT_CONFIRMED')
    couple_claim = re.sub(r'\b(?:khong|chua)\s+(?:co\s+|con\s+|tim duoc\s+)?ghe doi\b', '', value)
    couple_evidence = [*options, *(state.get('selectedSeatDetails') or [])]
    if options and 'ghe doi' in couple_claim and not any(o.get('kind') == 'couple' and o.get('capacity') == 2 for o in couple_evidence):
        errors.append('ADJACENT_IS_NOT_COUPLE')
    allowed_seats = set(state.get('seats') or []) | set(state.get('suggestedSeats') or [])
    for option in options:
        allowed_seats.update(option.get('seats', []))
    if options or re.search(r'\b(?:dang chon|da chon|con lai|phuong an)\b', value):
        mentioned = re.findall(r'\b[A-Z]\d{1,3}\b', text.upper())
        if any(seat not in allowed_seats for seat in mentioned):
            errors.append('SEAT_NOT_IN_CURRENT_SELECTION_OR_OPTIONS')
    # Verify each explicit weekday/date pair, using the snapshot year.
    year = (state.get('date') or '')[:4]
    for match in re.finditer(r'\b(?:thu\s+(hai|ba|tu|nam|sau|bay|[2-7])|chu nhat)\s*(?:ngay\s*)?(\d{1,2})/(\d{1,2})(?:/(\d{4}))?', value):
        weekday = {'hai': 0, 'ba': 1, 'tu': 2, 'nam': 3, 'sau': 4, 'bay': 5,
                   '2': 0, '3': 1, '4': 2, '5': 3, '6': 4, '7': 5}.get(match[1], 6)
        try:
            actual = date(int(match[4] or year), int(match[3]), int(match[2])).weekday()
        except (ValueError, TypeError):
            errors.append('INVALID_CALENDAR_DATE')
        else:
            if actual != weekday:
                errors.append('WRONG_WEEKDAY')
    if lens.get('view') == 'price':
        # Split sentences without splitting thousands separators or clock times.
        for clause in re.split(r'[;!\n]|\.(?=\s+[^\d])', value):
            prices = re.findall(r'\b(\d{1,3}(?:[.,]\d{3})+|\d{4,9})\s*(?:dong|d|vnd)\b', clause)
            amounts = {int(re.sub(r'\D', '', price)) for price in prices}
            dates = [(m.start(), int(m[1]), int(m[2])) for m in re.finditer(r'\b(\d{1,2})/(\d{1,2})\b', clause)]
            cheapest = bool(re.search(r'\b(?:re nhat|thap nhat|dong gia)\b', clause))
            for time in re.finditer(r'\b(?:[01]?\d|2[0-3]):[0-5]\d\b', clause):
                # Statements explicitly preserving the selected showtime are not recommendations.
                if re.search(r'\b(?:van giu|giu nguyen|dang chon|suat hien tai)\b', clause) and not amounts and not cheapest:
                    continue
                candidates = [s for s in sessions if s.get('time') == time[0].zfill(5)]
                if dates:
                    following = re.match(r'\s*(?:(?:vao\s+)?ngay\s+)?(\d{1,2})/(\d{1,2})', clause[time.end():])
                    preceding = re.search(r'(\d{1,2})/(\d{1,2})\s*(?:(?:luc|suat|vao)\s+)?$', clause[:time.start()])
                    if following or preceding:
                        bound = following or preceding
                        day, month = int(bound[1]), int(bound[2])
                    else:
                        _, day, month = min(dates, key=lambda item: abs(item[0] - time.start()))
                    candidates = [s for s in candidates if s.get('date', '')[5:10] == f'{month:02}-{day:02}']
                elif lens.get('focusDate'):
                    candidates = [s for s in candidates if s.get('date') == lens['focusDate']]
                if (amounts or cheapest) and not candidates:
                    errors.append('SHOWTIME_NOT_IN_COMPARISON')
                elif len(amounts) == 1 and not any(s.get('price') in amounts for s in candidates):
                    errors.append('WRONG_SHOWTIME_PRICE')
                elif cheapest and not any(s.get('recommended') for s in candidates):
                    errors.append('SHOWTIME_NOT_CHEAPEST')
            known_prices = {s.get('price') for s in sessions if s.get('known')}
            if amounts and not amounts.issubset(known_prices):
                errors.append('PRICE_NOT_IN_COMPARISON')
    return list(dict.fromkeys(errors))
