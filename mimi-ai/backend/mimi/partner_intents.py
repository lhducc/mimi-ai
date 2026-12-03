"""Resolve exact references against the current UI, never a global/default catalog."""
import re
from .catalog_entities import normalized


def bus_trip_choice(text, context):
    if context.get('service') != 'bus' or context.get('state', {}).get('step') != 'trips':
        return None
    value = normalized(text)
    value = re.sub(r'\b(?:chua|khong) chon (?:ghe|cho)\b', '', value)
    if re.search(r'\b(?:ghe|cho|tang|don|tra|doi tuyen|doi ngay)\b', value):
        return None  # Compound requests must keep their remaining operations.
    if not re.search(r'\b(?:chon|lay|dat|di chuyen)\b', value) or re.search(r'\b(?:khong|chua|dung|goi y|nen|hay)\b', value):
        return None
    trips = context['state'].get('availableTrips', [])
    index = re.search(r'\bchuyen\s+(?:so\s+)?(\d{1,3})\b(?!\s*(?:gio|h|:))', value)
    clock = re.search(r'\b(\d{1,2}):(\d{2})\b', text) or re.search(r'\b(\d{1,2})\s*(?:h|gio)\s*(\d{1,2})?\s*(?:phut)?\b', value)
    if clock:
        time = f'{int(clock[1]):02d}:{int(clock[2] or 0):02d}'
        matches = [t for t in trips if t.get('time') == time]
    elif index:
        matches = [t for t in trips if t.get('index') == int(index[1])]
    else:
        return None
    if len(matches) != 1 or matches[0].get('available', 0) <= 0:
        return None
    return {'tripId': matches[0]['id'], 'step': 'seats'}


def highlands_size_choice(text, context):
    if context.get('service') != 'highlands':
        return None
    value = normalized(text)
    if re.search(r'\b(?:khong|chua|dung|hay|gia|bao nhieu)\b', value):
        return None
    match = re.search(r'\b(?:size|co)\s+(nho|vua|lon|s|m|l)\b', value)
    if not match:
        return None
    if re.search(r'\b(?:da|duong|topping|tran chau|thach|them|bot|gio|so luong)\b', value):
        return None  # Let the normal executor apply size + other changes together.
    code = {'nho': 'S', 'vua': 'M', 'lon': 'L'}.get(match[1], match[1].upper())
    state = context.get('state', {})
    lines = state.get('lines', [])
    target = re.search(r'\bdong\s+(?:so\s+)?(\d+)\b', value)
    # Multi-cup targeting has its own unitIndex contract; leave it to that path.
    if re.search(r'\bly\b', value):
        return None
    line = next((l for l in lines if l.get('index') == int(target[1])), None) if target else lines[0] if len(lines) == 1 else None
    if not line:
        return None
    product = next((p for p in state.get('menuOptions', []) if p['id'] == line.get('productId')), None)
    if not product or not any(s.get('code') == code for s in product.get('sizes', [])):
        return None
    return {'lineIndex': line['index'], 'size': code}
