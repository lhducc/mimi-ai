"""Resolve catalog names without changing the raw speech transcript."""
import re
import unicodedata
from difflib import SequenceMatcher

CITY_ALIASES = {'sai gon': 'TP. Hồ Chí Minh', 'saigon': 'TP. Hồ Chí Minh', 'hcm': 'TP. Hồ Chí Minh',
                'tp hcm': 'TP. Hồ Chí Minh', 'ho chi minh city': 'TP. Hồ Chí Minh',
                'tphcm': 'TP. Hồ Chí Minh', 'ho chi minh': 'TP. Hồ Chí Minh',
                'thanh pho ho chi minh': 'TP. Hồ Chí Minh'}


def normalized(value):
    value = ''.join(c for c in unicodedata.normalize('NFD', value.lower())
                    if unicodedata.category(c) != 'Mn').replace('đ', 'd')
    return re.sub(r'[^a-z0-9]+', ' ', value).strip()


class EntityError(ValueError):
    def __init__(self, field, candidates):
        self.field, self.candidates = field, candidates


def resolve_entity(value, choices, field):
    query = normalized(value)
    if CITY_ALIASES.get(query) in choices:
        return CITY_ALIASES[query]
    for item in choices:
        if query == normalized(item): return item
    # Keep distinctive catalog names, ignoring a misheard prefix such as "Lạc".
    matches = [item for item in choices if normalized(item).removeprefix('cinestar ') in query]
    if len(matches) == 1: return matches[0]
    if len(matches) > 1: raise EntityError(field, matches)
    scores = sorted(((SequenceMatcher(None, query, normalized(item)).ratio(), item)
                     for item in choices), reverse=True)
    if scores and scores[0][0] >= .86 and (len(scores) == 1 or scores[0][0] - scores[1][0] >= .12):
        return scores[0][1]
    raise EntityError(field, [item for score, item in scores[:3]])
