"""Fill cinema coordinates from OpenStreetMap via the Photon geocoder (ODbL). 1 request/second.
Accepts only an OSM object whose name contains 'lotte' and which is a cinema/mall/building inside Vietnam,
so a coordinate is never guessed; otherwise the cinema stays lat/lng null + UNVERIFIED. Re-runnable."""
import json, time, urllib.parse, urllib.request, pathlib, sys, unicodedata, collections
def norm(x):
    x = unicodedata.normalize('NFD', (x or '').replace('Đ', 'D').replace('đ', 'd'))
    return ''.join(ch for ch in x if not unicodedata.combining(ch)).lower()
f = pathlib.Path(__file__).resolve().parents[1] / 'docs/research-raw/cinemas.json'
cs = json.load(open(f, encoding='utf-8'))
def photon(q):
    url = 'https://photon.komoot.io/api/?' + urllib.parse.urlencode({'q': q, 'limit': 5, 'lang': 'default'})
    req = urllib.request.Request(url, headers={'User-Agent': 'LOTTE-research-sandbox/0.1 (local research)'})
    return json.load(urllib.request.urlopen(req, timeout=15)).get('features', [])
ok = 0
for c in cs:
    c['lat'] = c['lng'] = c['coordSource'] = None; c['coordStatus'] = 'UNVERIFIED'
    short = c['name'].replace('LOTTE Cinema', '').strip()
    hit = None
    for q in (f"Lotte Cinema {short}", f"Lotte Cinema {short} {c.get('province') or ''}"):
        for ft in photon(q):
            p = ft['properties']; lng, lat = ft['geometry']['coordinates']
            place = norm(' '.join(str(p.get(k) or '') for k in ('state', 'city', 'county', 'district', 'name')))
            prov = norm(c.get('province')).replace('thanh pho ', '').strip()
            named = norm(short) and norm(short) in norm(p.get('name'))
            kind = norm(p.get('name'))
            if ('cinema' in kind or 'mart' in kind) and p.get('countrycode') == 'VN' and (named or (prov and prov in place)):
                hit = (lat, lng, f"OpenStreetMap {p.get('osm_type')}/{p.get('osm_id')} ({p.get('name')}) via Photon 2026-11-25"); break
        time.sleep(1.1)
        if hit: break
    if hit:
        c['lat'], c['lng'], c['coordSource'], c['coordStatus'] = round(hit[0], 6), round(hit[1], 6), hit[2], 'OSM_MATCH'; ok += 1
    print(('OK  ' if hit else 'MISS') + ' ' + c['name'], file=sys.stderr)
# A coordinate shared by two cinemas means an ambiguous match: drop all of them.
seen = collections.Counter((c['lat'], c['lng']) for c in cs if c['lat'] is not None)
for c in cs:
    if c['lat'] is not None and seen[(c['lat'], c['lng'])] > 1:
        c['lat'] = c['lng'] = c['coordSource'] = None; c['coordStatus'] = 'AMBIGUOUS'; ok -= 1
json.dump(cs, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(ok, '/', len(cs), 'located')
