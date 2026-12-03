"""Conservative selection guards for Highlands/FUTA context-aware turns.

Questions authorize reading/highlighting, not picking a trip, seats or changing
a drink. This is a bounded Vietnamese rule, not a general language parser.
"""
import json
import re
from .catalog_entities import normalized


def required_partner_view(text, ui_context):
    state = (ui_context or {}).get('state', {})
    service = (ui_context or {}).get('service')
    if state.get('source') != 'partner-sandbox':
        return None
    value = normalized(text)
    if service == 'bus':
        if re.search(r'\b(?:re nhat|gia thap nhat|so sanh gia)\b', value): return 'price'
        if re.search(r'\b(?:nhanh nhat|thoi gian ngan nhat)\b', value): return 'duration'
        if re.search(r'\b(?:den som nhat|den truoc)\b', value): return 'arrival'
        if re.search(r'\bgoi y\b.*\b(?:cho|ghe)\b', value) and state.get('tripId'): return 'seats'
    if service == 'highlands' and re.search(r'\b(?:so sanh|gia cac|gia tung)\b.*\bsize\b', value):
        return 'sizes'
    return None


def partner_presentation_error(text, ui_context):
    required = required_partner_view(text, ui_context)
    if not required:
        return None
    context = ui_context.get('state', {}).get('partnerContext', {})
    actual = context.get('view') if ui_context['service'] == 'bus' else 'sizes' if context.get('sizes') else None
    if actual != required:
        return {'error': 'PARTNER_PRESENTATION_REQUIRED', 'view': required,
                'instruction': 'Before the final reply, call update_ui with partnerView to display this comparison/suggestion from UI data. Do not change booking selections. Then answer from partnerContext, including all ties.'}
    return None


def partner_selection_error(text, raw, ui_context):
    try:
        args = json.loads(raw)
    except (ValueError, TypeError):
        return None  # Typed validator reports malformed arguments.
    if not isinstance(args, dict):
        return None
    service = args.get('service')
    if service not in ('bus', 'highlands'):
        return None
    value = normalized(text)
    question = bool(re.search(r'\b(?:so sanh|re nhat|nhanh nhat|som nhat|chuyen nao|mon nao|size nao|bao nhieu|goi y|co gi|cho xem|xem thu|co nhung|khac nhau|tim hieu)\b', value))
    explicit = bool(re.search(r'\b(?:chon|lay|doi|sua|bo|xoa|them|tang|giam|dat)\b', value))
    negated = bool(re.search(r'\b(?:chua|khong|dung)\s+(?:tu\s+)?(?:chon|dat|doi|sua|them|xoa)\b', value))
    if service == 'bus' and set(args) & {'tripId', 'referenceIndex'} and not set(args) & {'seats', 'seatOptionIndex'}:
        # "Chọn chuyến 2, chưa chọn ghế" authorizes only the trip.
        trip_permission = re.sub(r'\b(?:chua|khong|dung)\s+(?:tu\s+)?(?:chon|dat|doi)\s+(?:ghe|cho)\b', '', value)
        negated = bool(re.search(r'\b(?:chua|khong|dung)\s+(?:tu\s+)?(?:chon|dat|doi|sua|them|xoa)\b', trip_permission))
    permission = explicit and not negated and not re.search(r'\b(?:chon|doi|lay|dat|them).{0,25}\b(?:nao|khong|bao nhieu)\b', value)
    mutation = {'tripId', 'referenceIndex', 'seatOptionIndex', 'seats', 'pickup', 'dropoff'} if service == 'bus' else {'productId', 'quantity', 'size', 'ice', 'sugar', 'options', 'storeId', 'fulfillment'}
    # A lineIndex used only to present the cart/size comparison is read-only.
    changes = bool(set(args) & mutation) or (bool(set(args) & {'lineIndex', 'unitIndex'}) and 'partnerView' not in args)
    if (question or negated) and not permission and changes:
        return {'error': 'PARTNER_SELECTION_REQUIRED', 'instruction': 'This turn asks for comparison/suggestions or explicitly withholds selection. Use partnerView only (route search fields may be set when explicitly stated), preserve booking/cart selections and ask for a choice.'}
    if args.get('seatOptionIndex') and not re.search(r'\b(?:chon|lay|dong y|phuong an|goi y thu)\b', value):
        return {'error': 'SEAT_OPTION_CONFIRMATION_REQUIRED', 'instruction': 'A numbered seat option needs an explicit user choice in this turn.'}
    state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == service else {}
    if service == 'bus' and state.get('passengerCountMode') == 'seats' and 'count' in args:
        return {'error': 'PASSENGERS_DERIVED_FROM_SEATS', 'instruction': 'This fixture surface derives passenger count from selected seats. Do not claim to fill a passenger field or retry count. Ask the user to choose seats, or select only the seats explicitly requested.'}
    if service == 'bus' and state.get('passengerCountMode') != 'seats' and state.get('source') == 'partner-sandbox' and isinstance(args.get('seats'), list) and len(args['seats']) != state.get('count', len(args['seats'])):
        return {'error': 'PASSENGER_SEAT_COUNT_MISMATCH', 'instruction': 'Select exactly the passenger count explicitly recorded in the active form. Do not change count to fit your suggestion.'}
    return None
