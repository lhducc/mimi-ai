/**
 * Thêm bản đồ nền vector vào một bản đồ Leaflet, rồi sửa cho đúng chủ quyền Việt Nam.
 * Dùng chung cho cả 3 khu vực: khách, admin, shipper.
 */
import L from 'leaflet';
import '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { MAP_ATTRIBUTION, MAP_NEEDS_SOVEREIGNTY_FIX, MAP_STYLE_URL } from './mapTiles';
import { applySovereigntyFix } from './mapSovereignty';

// maplibre-gl tự ghép tên file worker lúc chạy, nên khi build Vite không xuất file đó → bản đồ
// trắng ở bản production. Import bằng ?url để Vite xuất file worker, rồi chỉ cho maplibre.
setWorkerUrl(maplibreWorkerUrl);

type MaplibreGLLayer = L.Layer & { getMaplibreMap(): unknown };

/** maplibre-gl-leaflet gắn hàm maplibreGL vào L lúc import, không có kiểu sẵn. */
const makeLayer = (L as unknown as {
  maplibreGL(opts: { style: string; attribution: string }): MaplibreGLLayer;
}).maplibreGL;

export function addBaseMap(map: L.Map): MaplibreGLLayer {
  const layer = makeLayer({ style: MAP_STYLE_URL, attribution: MAP_ATTRIBUTION });
  layer.addTo(map);

  if (MAP_NEEDS_SOVEREIGNTY_FIX) {
    const gl = layer.getMaplibreMap() as {
      isStyleLoaded(): boolean;
      once(ev: string, cb: () => void): void;
    } & Parameters<typeof applySovereigntyFix>[0];

    const run = () => {
      try {
        applySovereigntyFix(gl);
      } catch {
        // Lớp của nhà cung cấp đổi tên thì bỏ qua, bản đồ vẫn chạy.
      }
    };
    if (gl.isStyleLoaded()) run();
    else gl.once('styledata', run);
  }

  return layer;
}
