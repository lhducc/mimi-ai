/**
 * Sửa bản đồ nền OpenStreetMap cho đúng chủ quyền Việt Nam.
 *
 * VÌ SAO PHẢI SỬA — kiểm tra trên dữ liệu OSM thật (Overpass API, 29/11/2026):
 *   - relation/2417005 Hoàng Sa: tên chính là tiếng Trung (西沙群岛), name:en = "Paracel Islands".
 *   - relation/2833102 "Sansha" (admin_level 5) và relation/6753150 "Xisha District"
 *     (admin_level 6) là đơn vị hành chính Trung Quốc phủ lên Hoàng Sa, KHÔNG mang thẻ
 *     maritime/disputed/claimed_by — nên bản đồ vẽ chúng như ranh giới bình thường.
 *   - Vùng biển được ghi "South China Sea".
 *
 * CÁCH SỬA
 * Bản đồ vector được vẽ ngay trên máy người xem, nên trước khi vẽ ta sửa danh sách lớp:
 *   1. Ranh giới: chỉ giữ biên giới quốc gia trên đất liền (admin_level 2, không phải
 *      ranh giới trên biển, không tranh chấp). Mọi ranh giới khác bỏ — đó là chỗ chứa
 *      Sansha và Xisha District.
 *   2. Địa danh: bỏ nhãn đảo, quần đảo, cấp tỉnh và châu lục của OSM.
 *   3. Tên nước: bỏ tên biển, đại dương của OSM. Giữ tên sông, hồ.
 *   4. Mọi địa danh còn lại: ưu tiên tên tiếng Việt (name:vi).
 *   5. Thêm nhãn của ta: Biển Đông, Quần đảo Hoàng Sa (Việt Nam),
 *      Quần đảo Trường Sa (Việt Nam).
 *
 * Cách lọc dựa vào source-layer và thuộc tính, KHÔNG dựa vào tên lớp, nên đổi kiểu bản
 * đồ (positron, liberty, bright, dark, fiord) vẫn chạy đúng.
 *
 * Chỉ chạy khi dùng bản đồ nền OSM. Bản đồ của nhà cung cấp Việt Nam đã đúng sẵn,
 * xem MAP_NEEDS_SOVEREIGNTY_FIX trong src/mapTiles.ts.
 */

interface StyleLayer {
  id: string;
  type: string;
  'source-layer'?: string;
  filter?: unknown;
}

/** Chỉ dùng những gì cần, để không phải phụ thuộc kiểu của maplibre-gl. */
interface StyleMap {
  getStyle(): { layers?: StyleLayer[] } | undefined;
  removeLayer(id: string): void;
  getLayer(id: string): unknown;
  getSource(id: string): unknown;
  addSource(id: string, source: unknown): void;
  addLayer(layer: unknown): void;
  setFilter(id: string, filter: unknown): void;
  setLayoutProperty(id: string, name: string, value: unknown): void;
}

/** Tên tiếng Việt trước, rồi tên gốc, rồi tên tiếng Anh. */
const VI_NAME = ['coalesce', ['get', 'name:vi'], ['get', 'name'], ['get', 'name_en']];

/** Chỉ biên giới quốc gia trên đất liền. */
const LAND_COUNTRY_BORDER = [
  'all',
  ['==', ['get', 'admin_level'], 2],
  ['!=', ['get', 'maritime'], 1],
  ['!=', ['get', 'disputed'], 1],
  ['!', ['has', 'claimed_by']],
];

/** Nhãn địa danh của OSM không dùng: đảo, quần đảo, cấp tỉnh, châu lục. */
const DROP_PLACE_CLASSES = ['island', 'archipelago', 'state', 'province', 'continent'];

/** Tên nước của OSM không dùng: biển và đại dương. */
const DROP_WATER_CLASSES = ['ocean', 'sea'];

const SOURCE_ID = 'vn-sovereignty';
const LAYER_ID = 'vn-sovereignty-labels';

const OUR_LABELS = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { label: 'BIỂN ĐÔNG', kind: 'sea' },
      geometry: { type: 'Point', coordinates: [113.5, 14.0] },
    },
    {
      type: 'Feature',
      properties: { label: 'Quần đảo Hoàng Sa\n(Việt Nam)', kind: 'islands' },
      geometry: { type: 'Point', coordinates: [112.0, 16.5] },
    },
    {
      type: 'Feature',
      properties: { label: 'Quần đảo Trường Sa\n(Việt Nam)', kind: 'islands' },
      geometry: { type: 'Point', coordinates: [114.0, 9.6] },
    },
  ],
};

/** Giữ bộ lọc cũ của lớp và thêm điều kiện mới vào. */
const and = (existing: unknown, extra: unknown[]) =>
  existing === undefined ? ['all', ...extra] : ['all', existing, ...extra];

const notIn = (field: string, values: string[]) => [
  '!',
  ['in', ['get', field], ['literal', values]],
];

export function applySovereigntyFix(map: StyleMap): void {
  const layers = map.getStyle()?.layers ?? [];

  for (const layer of layers) {
    const src = layer['source-layer'];

    // 1. Ranh giới: chỉ giữ biên giới quốc gia trên đất liền.
    if (src === 'boundary') {
      const isCountry = /country/i.test(layer.id) || /(^|_)2$/.test(layer.id);
      if (isCountry) map.setFilter(layer.id, LAND_COUNTRY_BORDER);
      else if (map.getLayer(layer.id)) map.removeLayer(layer.id);
      continue;
    }

    if (layer.type !== 'symbol') continue;

    // 2. Địa danh: bỏ đảo, quần đảo, cấp tỉnh, châu lục. Giữ thành phố, quận, phường.
    if (src === 'place') {
      map.setFilter(layer.id, and(layer.filter, [notIn('class', DROP_PLACE_CLASSES)]));
      map.setLayoutProperty(layer.id, 'text-field', VI_NAME);
      continue;
    }

    // 3. Tên nước: bỏ biển và đại dương. Giữ sông, hồ.
    if (src === 'water_name') {
      map.setFilter(layer.id, and(layer.filter, [notIn('class', DROP_WATER_CLASSES)]));
      map.setLayoutProperty(layer.id, 'text-field', VI_NAME);
    }
  }

  // 5. Nhãn của ta.
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, { type: 'geojson', data: OUR_LABELS });
  }
  if (!map.getLayer(LAYER_ID)) {
    map.addLayer({
      id: LAYER_ID,
      type: 'symbol',
      source: SOURCE_ID,
      layout: {
        'text-field': ['get', 'label'],
        'text-size': ['case', ['==', ['get', 'kind'], 'sea'], 15, 12],
        'text-letter-spacing': ['case', ['==', ['get', 'kind'], 'sea'], 0.22, 0.02],
        'text-max-width': 12,
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': '#0b5d8f',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.6,
      },
    });
  }
}
