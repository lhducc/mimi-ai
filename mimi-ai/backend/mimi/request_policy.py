"""Distinguish stated preferences from permission to select a booking option."""
import re
import json
import unicodedata
from .catalog_entities import normalized


_PARTY_WORDS = {'mot': 1, 'hai': 2, 'ba': 3, 'bon': 4, 'tu': 4, 'nam': 5,
                'sau': 6, 'bay': 7, 'tam': 8, 'chin': 9, 'muoi': 10}
_PARTY_NUMBER = r'(?:\d{1,2}|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)'


def stated_cinema_party_size(text, *, answering=False):
    """Trust explicit user quantities, never model/UI suggestions or option numbers.

    Conservative local rule: ambiguous/multiple counts stay unknown. Bare numbers
    are accepted only while answering the party-size question, never generally.
    """
    value = normalized(text)
    if re.search(r'\b(?:chua biet|chua ro|chua chot|chua quyet|chua xac dinh|khong chac)\b', value):
        return None
    if re.search(r'\b(?:mot minh|di le)\b', value) and not re.search(r'\b(?:khong|chua)\s+(?:di\s+)?(?:mot minh|di le)\b', value):
        return 1
    values = []
    for match in re.finditer(rf'\b({_PARTY_NUMBER})\s*(?:nguoi|ghe|cho|ve)\b', value):
        before = value[:match.start()].strip()
        if re.search(r'\b(?:khong|chua|dung)(?:\s+(?:phai|con|chon|lay|dat|can|muon))?$', before):
            continue
        # Availability/price questions describe inventory, not the user's group.
        if re.search(r'\b(?:con|co)$', before) and re.search(r'\b(?:trong|khong|gia|bao nhieu)\b', value[match.end():]):
            continue
        if re.search(r'\bphim\s*["“\']?$', before):
            continue
        raw = match.group(1)
        values.append(int(raw) if raw.isdigit() else _PARTY_WORDS[raw])
    if not values:
        # e.g. "tụi mình đi ba", but not "phương án ba" or "thứ ba".
        match = re.search(rf'\b(?:minh|toi|tui|minh va ban|ca nhom|nhom minh|tu[i]? minh)\s+(?:di|co)\s+({_PARTY_NUMBER})\s*$', value)
        if match:
            raw = match.group(1); values.append(int(raw) if raw.isdigit() else _PARTY_WORDS[raw])
    if not values and answering:
        match = re.fullmatch(rf'({_PARTY_NUMBER})(?:\s+(?:a|nhe|nha|thoi))?[.!?]*', value)
        if match:
            raw = match.group(1); values.append(int(raw) if raw.isdigit() else _PARTY_WORDS[raw])
    if not values and cinema_couple_outing(text):
        return 2
    return values[0] if values and len(set(values)) == 1 and 1 <= values[0] <= 8 else None


def cinema_couple_outing(text):
    value = normalized(text)
    # Only a first-person pair, not a hypothetical, negated or extended group.
    match = re.search(r'\b(?:minh|toi|tui)\s+(?:(?:di\s+)?(?:voi|cung)|va)\s+(?:nguoi yeu|ban gai|ban trai|vo|chong)\b', value)
    if not match:
        return False
    if re.search(r'\b(?:khong|chua|dung|neu|gia su|co the)\b', value[:match.end()]):
        return False
    return not bool(re.search(r'\b(?:them|cung ban|ca nhom|va ban|va gia dinh)\b', value[match.end():]))


def cinema_seat_suggestion_request(text):
    value = normalized(text)
    # "Chọn giúp mình ghế H2" delegates an exact selection, not a search for a group.
    if explicit_cinema_seat_choice(text):
        return False
    return bool(re.search(r'\b(?:goi y|de xuat|tim|chon giup|chon ho|tu van)\b.{0,90}\b(?:ghe|cho ngoi)\b', value)
                or re.search(r'\bghe\b.{0,40}\b(?:lien nhau|gan giua|giua phong)\b', value)
                or re.search(r'\bphuong an khac\b', value))


def cinema_seat_preferences(text):
    value = normalized(text)
    positive = re.sub(r'\b(?:khong|chua|dung)(?:\s+(?:thich|muon|can))?\s+(?:ngoi\s+)?(?:ghe\s+)?(?:vip|thuong|ben phai|ben trai|giua(?: phong|hang)?)\b', '', value)
    result = {}
    for match in re.finditer(r'\b(?:ghe\s+)?(vip|thuong)\b', positive):
        result['seatKind'] = 'vip' if match[1] == 'vip' else 'standard'
    for match in re.finditer(r'\b(?:ben|phia)\s+(phai|trai)\b|\bgiua\s+(?:phong|hang)\b', positive):
        result['seatSide'] = {'phai': 'right', 'trai': 'left'}.get(match[1], 'center')
    if re.search(r'\bloai (?:ghe )?nao cung duoc\b', value): result['seatKind'] = 'any'
    if re.search(r'\bben nao cung duoc\b', value): result['seatSide'] = 'any'
    return result


def explicit_cinema_seat_choice(text):
    value = normalized(text)
    if not re.search(r'\b[a-z]\s*\d{1,3}\b', value):
        return False
    if re.search(r'\b(?:goi y|de xuat|tu van|nen chon|co nen|hay khong)\b', value):
        return False
    if re.search(r'\b[a-z]\s*\d{1,3}\s+hay\s+(?:ghe\s+)?[a-z]\s*\d{1,3}\b', value):
        return False
    return bool(re.search(r'\b(?:chon|lay|dat|doi)\b.{0,60}\b[a-z]\s*\d{1,3}\b', value)
                and not re.search(r'\b(?:khong|chua|dung)\b.{0,20}\b(?:chon|lay|dat|doi)\b', value))


def cinema_party_needs_confirmation(text):
    value = normalized(text)
    return bool(re.search(rf'\b{_PARTY_NUMBER}\s*(?:nguoi|ghe|cho|ve)\b', value)
                or re.search(r'\b(?:nguoi yeu|ban gai|ban trai|vo|chong)\b', value)
                or re.search(r'\b(?:chua biet|chua ro|chua chot|chua quyet|chua xac dinh|khong chac)\b.{0,35}\b(?:nguoi|ghe|so luong)\b', value))


def cinema_party_action_error(name, raw, trusted_size, context=None, text=None):
    """Authorize quantities in model-origin group actions from user evidence only."""
    try:
        args = json.loads(raw)
    except (ValueError, TypeError):
        return None  # Existing schema validator reports malformed arguments.
    if not isinstance(args, dict):
        return None
    if text and explicit_cinema_seat_choice(text) and (name == 'cinema_adjacent_seats' or
            name == 'update_ui' and args.get('service') == 'cinema' and
            (args.get('contextView') in ('seats', 'adjacent') or 'suggestedSeats' in args or 'optionIndex' in args)):
        return {'applied': False, 'error': 'EXPLICIT_SEAT_SELECTION_REQUIRED',
                'instruction': 'The user specified seat labels to select, not a request for group recommendations. Use update_ui seats with those labels, not contextView/partySize/options. No party size is required for exact seat selection; preserve any known group size.'}
    if name == 'cinema_adjacent_seats':
        counts = [args.get('count')]
    elif name == 'update_ui' and args.get('service') == 'cinema' and 'optionIndex' in args:
        options = ((context or {}).get('state', {}).get('cinemaContext') or {}).get('options', [])
        option = next((o for o in options if o.get('index') == args['optionIndex']), None)
        # Missing/stale options are handled by the surface's existing validator.
        counts = [option.get('capacity', len(option.get('seats', [])))] if option else [trusted_size]
    elif name == 'update_ui' and args.get('service') == 'cinema' and (
            args.get('contextView') in ('seats', 'adjacent') or 'partySize' in args or 'suggestedSeats' in args):
        counts = [args.get('partySize')] if 'partySize' in args or args.get('contextView') in ('seats', 'adjacent') else []
        if 'suggestedSeats' in args and isinstance(args['suggestedSeats'], list):
            counts.append(len(args['suggestedSeats']))
    else:
        return None
    if trusted_size is None:
        return {'applied': False, 'error': 'PARTY_SIZE_REQUIRED',
                'instruction': 'Ask the user how many people/seats. Do not assume a number, create seat groups, or claim suggestions were shown.'}
    if any(count != trusted_size for count in counts):
        return {'applied': False, 'error': 'PARTY_SIZE_NOT_CONFIRMED', 'confirmedPartySize': trusted_size,
                'instruction': 'Use only the quantity explicitly stated by the user; do not substitute the number of options or a default.'}
    return None


def time_preference_only(text):
    value = normalized(text)
    availability = re.search(r'\branh\b|\b(?:sau|truoc|tu|khoang|tam|som hon|muon hon)\s+(?:luc\s+)?(?:\d+(?:h\d*)?|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|buoi|sang|chieu|toi)\b', value) or re.search(r'\bbận\b', text, re.I)
    if not availability:
        return False
    if re.search(r'\b(khong|chua|dung)\s+(?:tu\s+)?chon\s+(?:suat|gio|thoi gian|voi|\d+)\b|\b(goi y|de xuat|nen chon|tu van|co suat|suat nao)\b', value):
        return True
    delegated = re.search(r'\b(tu chon|chon ho|chon giup|chon suat phu hop|suat nao cung duoc)\b', value)
    explicit = re.search(r'\b(?:chon|lay|dat|doi|cho)\s+(?:(?:minh|toi|ban|giup|sang|thanh)\s+){0,4}suat\s+(?:luc\s+)?(?:\d|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)', value)
    return not bool(delegated or explicit)


def cinema_selection_error(text, raw, context):
    """Keep comparison/recommendation questions separate from booking mutations."""
    try:
        args = json.loads(raw)
    except (ValueError, TypeError):
        return None
    if not isinstance(args, dict) or args.get('service') != 'cinema':
        return None
    value = ''.join(c for c in unicodedata.normalize('NFD', text.lower())
                    if unicodedata.category(c) != 'Mn').replace('đ', 'd')
    fields = {'theater': r'rap', 'movieId': r'phim', 'date': r'ngay',
              'time': r'suat|gio', 'seats': r'ghe|cho', 'optionIndex': r'phuong an|ghe'}
    mutations = set(fields) & args.keys()
    question = re.search(r'\b(?:suat nao|ngay nao|re nhat|thap nhat|so sanh|goi y|de xuat|con bao nhieu)\b', value)
    # Remove explicitly negated instructions before looking for a positive selection.
    positive = re.sub(r'\b(?:khong|chua|dung)\s+(?:tu\s+)?(?:chon|doi|dat|lay|bo)\b[^,;.!?]*',
                      lambda match: ' ' * len(match[0]), value)
    negative = False
    for key in mutations:
        denied = list(re.finditer(rf'\b(?:khong|chua|dung)\s+(?:tu\s+)?(?:chon|doi|dat|lay|bo)\s+(?:(?:giup|ho|minh|toi|sang)\s+){{0,3}}(?:{fields[key]})\b', value))
        allowed = list(re.finditer(rf'\b(?:chon|doi|dat|lay|bo)\s+(?:(?:giup|ho|minh|toi|sang|thanh|lai)\s+){{0,3}}(?:{fields[key]})\b', positive))
        if denied and (not allowed or denied[-1].start() > allowed[-1].start()):
            negative = True
    selected = re.search(r'\b(?:chon|doi sang|doi thanh|doi lai|dat|lay|bo ghe|bo cho)\b', positive)
    if mutations and (negative or question and not selected):
        return {'applied': False, 'error': 'CINEMA_SELECTION_NOT_AUTHORIZED',
                'instruction': 'This is a comparison, suggestion or negated selection. Preserve booking fields; use contextView/focusDate/focusTime for presentation, then ask before selecting.'}
    lens = context.get('state', {}).get('cinemaContext') or {}
    if 'suggestedSeats' in args and lens.get('options'):
        return {'applied': False, 'error': 'SEAT_OPTIONS_ACTIVE',
                'instruction': 'Numbered options already exist. Do not replace them with suggestedSeats. Preserve the list; use optionIndex only when the user chooses, or contextView=seats to request new options.'}
    return None


def fried_chicken_request(text):
    value = normalized(text)
    for match in re.finditer(r'\b(?:an|dat|mua|goi)\s+(?:mon\s+)?ga (?:ran|chien)\b', value):
        before = value[:match.start()].strip()
        if re.search(r'\b(?:khong|chua|dung|chang)(?:\s+(?:muon|can|thich))?$', before):
            continue
        # An explicit later change of mind takes precedence over the earlier appetite.
        after = value[match.end():]
        if re.search(r'\b(?:doi y|thay bang|chuyen sang|thoi)\b.*\b(?:uong|ca phe|highlands?)\b', after):
            continue
        return True
    return False


def relative_booking_day(text):
    """Guard only unambiguous today/tomorrow/day-after phrases; never mutate STT."""
    value = normalized(text)
    if re.search(r'\b(khong|chua|dung|doi y)\b', value):
        return None
    if re.search(r'\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}[/-]\d{1,2}\b', text):
        return None
    # A relative phrase may be incidental speech time (today I book for5/12).
    # Leave competing explicit/calendar expressions to the language model.
    if re.search(r'\bngay\s+\d|\bthang\s+(?:\d|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)|\bthu\s+(?:hai|ba|tu|nam|sau|bay|[2-7])\b|\bchu nhat\b', value):
        return None
    found = set()
    if re.search(r'\b(?:ngay|toi|sang|chieu) kia\b', value): found.add(2)
    if re.search(r'\b(?:ngay|toi|sang|chieu) mai\b', value): found.add(1)
    if re.search(r'\b(?:hom nay|toi nay|sang nay|chieu nay)\b', value): found.add(0)
    return next(iter(found)) if len(found) == 1 else None
