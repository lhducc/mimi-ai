import type { Page, Route } from '@playwright/test';

/** Deterministic stand-ins for external providers. Results are fixtures, never evidence that live providers work. */
export const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQAY3Y2wAAAAAElFTkSuQmCC', 'base64');
export const TEST_POINT = { latitude: 10.8000, longitude: 106.6200 };   // fixture position (western HCMC), not a real user
export const FPT = { lat: 10.841123, lng: 106.809876 };                  // fixture result for "Đại học FPT"

export type RouteMode = 'ok' | 'fail';
export interface GeoMockState { routeMode: RouteMode; lastRouteBody?: Record<string, unknown>; searchCalls: number }

export async function mockTiles(page: Page) {
  await page.route('**/api/geo/tiles/**', (r) => r.fulfill({ contentType: 'image/png', body: BLANK_PNG }));
}

const json = (r: Route, status: number, body: unknown) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** Mocks our backend's /api/geo/search|reverse|route (the browser never calls third parties directly). */
export async function mockGeo(page: Page, routeMode: RouteMode = 'ok'): Promise<GeoMockState> {
  const st: GeoMockState = { routeMode, searchCalls: 0 };
  await page.route('**/api/geo/search', async (r) => {
    st.searchCalls++;
    const q = (r.request().postDataJSON() as { q: string }).q;
    if (/khong co/i.test(q)) return json(r, 200, []);
    if (/cham/i.test(q)) return json(r, 504, { status: 504, code: 'GEO_PROVIDER_TIMEOUT', message: 'Dịch vụ bản đồ phản hồi quá chậm, vui lòng thử lại.' });
    return json(r, 200, [
      { label: 'Đại học FPT, Đường D1, Tăng Nhơn Phú, Thành phố Hồ Chí Minh', name: 'Đại học FPT', detail: 'Đường D1, Tăng Nhơn Phú, Thành phố Hồ Chí Minh', kind: 'university', ...FPT, osmRef: 'W1' },
      { label: 'Đại học FPT, Thạch Hòa, Hà Nội', name: 'Đại học FPT', detail: 'Thạch Hòa, Hà Nội', kind: 'university', lat: 21.013, lng: 105.527, osmRef: 'W2' },
    ]);
  });
  await page.route('**/api/geo/reverse', (r) => json(r, 200, { place: { label: 'Khu vực thử nghiệm, Thành phố Hồ Chí Minh', name: 'Khu vực thử nghiệm', detail: '', kind: null, lat: 0, lng: 0, osmRef: null }, approximate: true }));
  await page.route('**/api/geo/route', async (r) => {
    const body = r.request().postDataJSON() as { from: { lat: number; lng: number }; profile: string };
    st.lastRouteBody = body;
    if (st.routeMode === 'fail') return json(r, 502, { status: 502, code: 'GEO_PROVIDER_ERROR', message: 'Dịch vụ bản đồ tạm thời không khả dụng.' });
    const a = [body.from.lat, body.from.lng] as [number, number];
    const b = [10.875167, 106.800719] as [number, number];
    const foot = body.profile === 'foot';
    return json(r, 200, {
      provider: 'osrm', profile: body.profile, straightLineKm: 4.1,
      routes: [
        { distanceKm: foot ? 5.2 : 7.3, durationMin: foot ? 70 : 21, coords: [a, [a[0], b[1]], b],
          steps: [{ instruction: 'Xuất phát trên Đường D1', distanceM: 2000, durationS: 200 }, { instruction: 'Rẽ phải vào Lưu Hữu Phước', distanceM: 5300, durationS: 900 }, { instruction: 'Đến nơi', distanceM: 0, durationS: 0 }] },
        { distanceKm: 8.9, durationMin: 25, coords: [a, [b[0], a[1]], b], steps: [] },
      ],
    });
  });
  return st;
}
