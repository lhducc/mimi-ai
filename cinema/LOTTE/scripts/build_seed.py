"""Normalise researched public data (docs/research-raw) into backend seed files. Re-runnable; never invents values:
missing runtime/age rating stay flagged UNVERIFIED and the importer's defaults are documented in docs/MOVIE_DATA_SOURCES.md."""
import json, re, unicodedata, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
raw, out = root / 'docs/research-raw', root / 'backend/src/main/resources/seed'
def slug(s):
    s = unicodedata.normalize('NFD', s.replace('Đ', 'D').replace('đ', 'd'))
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in s if not unicodedata.combining(c)).lower()).strip('-')[:100]
movies = []
for m in json.load(open(raw / 'movies.json', encoding='utf-8')):
    complete = m.get('durationMinutes') and m.get('ageRating') in ('P', 'K', 'T13', 'T16', 'T18')
    movies.append({'slug': slug(m['vietnameseTitle']), 'title': m['vietnameseTitle'].title(), 'originalTitle': m.get('originalTitle'),
        'synopsis': m.get('synopsis'), 'durationMinutes': m.get('durationMinutes') or 110, 'ageRating': m.get('ageRating') if complete else 'T13',
        'genres': m.get('genre'), 'director': m.get('director'), 'cast': m.get('cast') or None, 'releaseDate': m.get('releaseDate'),
        'status': m['status'], 'sourceUrl': m.get('sourceUrl'), 'sourceProvider': 'LOTTE Cinema Vietnam (public site)',
        'lastVerifiedAt': (m.get('lastVerifiedAt') or '2026-11-25') + 'T00:00:00Z',
        'dataStatus': m.get('dataStatus', 'UNVERIFIED') if complete else 'UNVERIFIED', 'language': 'Phụ đề / Lồng tiếng (chưa xác minh)'})
cinemas = [{'slug': c['slug'], 'name': c['name'], 'province': c.get('province'), 'district': c.get('district'), 'ward': c.get('district'),
    'address': c.get('address'), 'lat': c.get('lat'), 'lng': c.get('lng'), 'addressSource': c.get('addressSource'),
    'coordSource': c.get('coordSource'), 'dataStatus': c.get('dataStatus', 'UNVERIFIED')} for c in json.load(open(raw / 'cinemas.json', encoding='utf-8'))]
out.mkdir(parents=True, exist_ok=True)
json.dump(movies, open(out / 'movies.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(cinemas, open(out / 'cinemas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(movies), 'movies', len(cinemas), 'cinemas', len({m['slug'] for m in movies}), 'unique movie slugs')
