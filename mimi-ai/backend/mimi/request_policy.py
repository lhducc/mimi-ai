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
