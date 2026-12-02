"""Distinguish stated preferences from permission to select a booking option."""
import re
from .catalog_entities import normalized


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
