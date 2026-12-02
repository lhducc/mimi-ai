"""Catalog-grounded reading hints; never rewrite STT or infer a booking selection."""
import re
from difflib import SequenceMatcher
from .catalog_entities import CITY_ALIASES, normalized


def vocabulary(catalog):
    names = [('assistant', 'MiMi', ['mimi', 'mi mi'])]
    for theater in catalog.get('theaters', []):
        short = re.sub(r'^cinestar\s+', '', normalized(theater))
        names.append(('cinema', theater, sorted({normalized(theater), short}, key=len, reverse=True)))
    for movie in catalog.get('movies', []):
        title = normalized(movie['title'])
        # A spoken sequel number is a spelling variant of this exact catalog title.
        names.append(('cinema', movie['title'], list(dict.fromkeys([title, re.sub(r'\b2\b', 'hai', title)]))))
    for product in catalog.get('products', []):
        title = normalized(product['title'])
        names.append(('highlands', product['title'], sorted({title, title.removesuffix(' da')}, key=len, reverse=True)))
        brand = product.get('brand')
        if brand and not any(name == brand for _, name, _ in names):
            names.append(('highlands', brand, [normalized(brand)]))
    for city in catalog.get('busCities', []):
        names.append(('bus', city, [normalized(city)] + [alias for alias, canonical in CITY_ALIASES.items() if canonical == city]))
    return names[:200]


def contains(text, phrase):
    return bool(phrase and f' {phrase} ' in f' {text} ')


def entity_hints(text, catalog, service=None):
    value = normalized(text[:2000])
    tokens = value.split()
    cinema = service == 'cinema' or bool(re.search(r'\b(phim|rap|cinestar|suat|ve phim)\b', value))
    coffee = service == 'highlands' or bool(re.search(r'\b(ly|ca phe|bac xiu|ban xiu|phin|tra|gio)\b', value))
    bus = service == 'bus' or bool(re.search(r'\b(xe|chuyen|tuyen|diem di|diem den|hanh trinh)\b', value))
    hints = []
    for kind, name, variants in vocabulary(catalog):
        exact = next((variant for variant in variants if contains(value, variant)), None)
        if kind == 'cinema' and name in catalog.get('theaters', []) and exact != normalized(name) and not cinema:
            exact = None
        if exact:
            hints.append({'heard': exact, 'candidates': [name], 'evidence': 'catalog-exact', 'requiresConfirmation': False})
            continue
        # Observed errors with context gates; user-confirmed regressions are explicit below.
        if kind == 'assistant':
            # User confirmed this exact short STT result for "hello MiMi".
            # Do not extend it to sentences where "nghe mày" carries its own meaning.
            if re.fullmatch(r'hello nghe may', value):
                hints.append({'heard': value, 'candidates': [name], 'evidence': 'user-confirmed-greeting', 'requiresConfirmation': False})
                continue
            match = re.search(r'\b(?:my|mi)\b', value)
            if match:
                before, after = value[:match.start()].strip(), value[match.end():].strip()
                vocative = (not before and re.match(r'^(oi|nhe|giup|nhac|ban)\b', after)) or re.search(r'(?:^|\s)(chao|hello|hi|a lo|alo|cam on|noi chuyen voi)$', before)
                if vocative:
                    hints.append({'heard': match[0], 'candidates': [name], 'evidence': 'train-vocative', 'requiresConfirmation': False})
            continue
        if kind == 'highlands' and name == 'Highlands':
            alias = next((alias for alias in ('hai lan', 'hai len') if contains(value, alias)), None)
            repeated = re.search(r'\b(?:noi|nhac|thu|lam)\s+(?:lai\s+)?hai lan\b|\bda\b.*\bhai lan\b.*\broi\b', value)
            if repeated:
                continue
            if alias and (coffee or re.search(r'\bdat\b', value)):
                hints.append({'heard': alias, 'candidates': [name], 'evidence': 'train-brand', 'requiresConfirmation': not coffee})
            continue
        if kind == 'cinema' and name == 'Cinestar Quốc Thanh' and cinema and contains(value, 'xin thanh'):
            hints.append({'heard': 'xin thanh', 'candidates': [name], 'evidence': 'train-name-loss', 'requiresConfirmation': True})
            continue
        if not {'cinema': cinema, 'highlands': coffee, 'bus': bus}.get(kind):
            continue
        best = (0, '')
        for variant in variants:
            length = len(variant.split())
            if len(variant) < 6:
                continue
            for at in range(max(0, len(tokens) - length + 1)):
                heard = ' '.join(tokens[at:at + length])
                score = SequenceMatcher(None, variant, heard).ratio()
                if score > best[0]:
                    best = (score, heard)
        if best[0] >= .84:
            if kind == 'bus':
                # A city-like fragment in ordinary comparison language (e.g.
                # "rẻ nhất trong" ~= "Nha Trang") is not a location request.
                # Fuzzy city reading is scoped to an explicit route slot.
                before = value[:value.find(best[1])].strip()
                if not re.search(r'\b(?:di|den|tu|ve|toi|tuyen|diem di|diem den)$', before):
                    continue
            hints.append({'heard': best[1], 'candidates': [name], 'evidence': 'catalog-similarity', 'requiresConfirmation': True})
    # A shared short name must remain ambiguous even when either full name looks valid.
    grouped = {}
    for hint in hints:
        previous = grouped.get(hint['heard'])
        if previous:
            previous['candidates'] = sorted(set(previous['candidates'] + hint['candidates']))
            previous['requiresConfirmation'] |= hint['requiresConfirmation'] or len(previous['candidates']) > 1
        else:
            grouped[hint['heard']] = hint
    return list(grouped.values())[:12]
