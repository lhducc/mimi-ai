"""HTTP boundary to the Highlands and FUTA sandboxes; never falls back to fixtures."""
import os
from urllib.parse import quote, urljoin, urlsplit
import httpx
from .config import local_environment

MAX_BUS_PASSENGERS = 5


class PartnerError(Exception):
    def __init__(self, code, status=503):
        self.code, self.status = code, status
        super().__init__(code)


def live_services_enabled():
    mode = local_environment().get('MIMI_PARTNER_MODE')
    if os.environ.get('PYTEST_CURRENT_TEST') and mode is None:
        return False
    return mode != 'fixture'


class PartnerServices:
    def __init__(self, transport=None):
        env = {**local_environment(), **os.environ}
        self.bases = {'highlands': env.get('MIMI_HIGHLANDS_URL', 'http://127.0.0.1:8080'),
                      'futa': env.get('MIMI_FUTA_URL', 'http://127.0.0.1:8081')}
        self.webs = {'highlands': env.get('MIMI_HIGHLANDS_WEB_URL', 'http://localhost:5175'),
                     'futa': env.get('MIMI_FUTA_WEB_URL', 'http://localhost:5174')}
        self.client = httpx.Client(timeout=12, follow_redirects=False, trust_env=False, transport=transport)

    def close(self):
        self.client.close()

    def request(self, partner, method, path, **kwargs):
        # Paths are constructed by controllers, never taken from an arbitrary tool URL.
        try:
            with self.client.stream(method, self.bases[partner].rstrip('/') + path, **kwargs) as reply:
                data = bytearray()
                for chunk in reply.iter_bytes():
                    data.extend(chunk)
                    if len(data) > 2_000_000:
                        raise PartnerError('PARTNER_RESPONSE_TOO_LARGE', 502)
                if not reply.is_success:
                    try:
                        import json
                        raw = json.loads(data)
                        code = raw.get('code') or raw.get('error', {}).get('code') or 'PARTNER_REJECTED'
                    except (ValueError, AttributeError, TypeError):
                        code = 'PARTNER_REJECTED'
                    status = reply.status_code if reply.status_code in (400, 401, 403, 404, 409, 422, 429) else 502
                    raise PartnerError(str(code)[:80], status)
                if not data:
                    return None
                import json
                result = json.loads(data)
                if not isinstance(result, (dict, list)):
                    raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
                return result
        except (httpx.HTTPError, ValueError):
            raise PartnerError('PARTNER_UNAVAILABLE') from None

    @staticmethod
    def identifier(value):
        return quote(str(value), safe='')

    def highlands_catalog(self):
        products = self.request('highlands', 'GET', '/api/v1/beverage/products')
        stores = self.request('highlands', 'GET', '/api/v1/beverage/stores')
        categories = self.request('highlands', 'GET', '/api/v1/beverage/categories')
        if not all(isinstance(v, list) for v in (products, stores, categories)):
            raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
        return {'products': products, 'stores': stores, 'categories': categories, 'source': 'partner-sandbox'}

    def cities(self):
        raw = self.request('futa', 'GET', '/api/v1/bus/cities')
        if isinstance(raw, dict):
            raw = raw.get('items')
        if not isinstance(raw, list):
            raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
        names = [c if isinstance(c, str) else c.get('city') if isinstance(c, dict) else None for c in raw]
        if any(not isinstance(name, str) or not name.strip() for name in names):
            raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
        return names

    def trips(self, origin, destination, date, count=1):
        raw = self.request('futa', 'GET', '/api/v1/bus/trips', params={
            'origin': origin, 'dest': destination, 'date': date, 'passengers': count, 'sort': 'depart'})
        outbound = raw.get('outbound') if isinstance(raw, dict) else None
        if not isinstance(outbound, dict) or not isinstance(outbound.get('items'), list):
            raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
        return outbound['items']

    def trip(self, trip_id):
        raw = self.request('futa', 'GET', '/api/v1/bus/trips/' + self.identifier(trip_id))
        if not isinstance(raw, dict) or not isinstance(raw.get('decks'), list):
            raise PartnerError('INVALID_PARTNER_RESPONSE', 502)
        return raw

    def checkout_url(self, partner, value):
        if not isinstance(value, str):
            return None
        expected = urlsplit(self.webs[partner])
        url = urlsplit(urljoin(self.webs[partner], value))
        if (url.scheme, url.netloc) != (expected.scheme, expected.netloc) or url.username or url.password:
            raise PartnerError('INVALID_CHECKOUT_URL', 502)
        if not url.path.startswith(('/checkout/', '/thanh-toan/')):
            raise PartnerError('INVALID_CHECKOUT_URL', 502)
        return url.geturl()


PARTNERS = PartnerServices()


def service_catalog(service, ui_context=None):
    """Compact public catalog shared by voice discovery and its validators."""
    try:
        if service == 'bus':
            return {'busCities': PARTNERS.cities(), 'maxPassengers': MAX_BUS_PASSENGERS,
                    'livePartnerCatalog': True, 'availabilityScope': 'partner-sandbox'}
        raw = PARTNERS.highlands_catalog()
        state = (ui_context or {}).get('state', {}) if (ui_context or {}).get('service') == 'highlands' else {}
        return {'products': [{'id': p['id'], 'title': p['name'], 'price': p['price_from'],
                              'sizes': p['sizes'], 'available': p['available']} for p in raw['products']],
                'stores': [{'id': s['id'], 'name': s['name']} for s in raw['stores']],
                'menuOptions': state.get('menuOptions', []),
                'livePartnerCatalog': True, 'availabilityScope': 'partner-sandbox'}
    except (PartnerError, KeyError, TypeError):
        return {'products': [], 'stores': [], 'busCities': [], 'livePartnerCatalog': True,
                'error': 'PARTNER_UNAVAILABLE', 'instruction': 'Sandbox unavailable. Do not use fixture IDs, prices or invented data. Ask the user to retry.'}
