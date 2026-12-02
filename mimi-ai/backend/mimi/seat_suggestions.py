"""Rank adjacent, single-capacity seats from the active UI inventory only."""
import re


def suggest_seats(inventory, count):
    rows = inventory.get('rows', [])
    available = set(inventory.get('available', []))
    couple_rows = set(inventory.get('coupleRows', []))
    candidates = []
    for index, row in enumerate(rows):
        if row in couple_rows:
            continue
        numbers = sorted(int(s[len(row):]) for s in available
                         if re.fullmatch(re.escape(row) + r'\d{1,2}', s))
        for start in numbers:
            seats = [f'{row}{n}' for n in range(start, start + count)]
            if all(s in available for s in seats):
                score = abs(index - (len(rows) - 1) * .6) * 2 + abs(start + (count - 1) / 2 - 5.5)
                candidates.append((score, seats))
    candidates.sort(key=lambda item: (item[0], item[1]))
    return candidates[0][1] if candidates else []
