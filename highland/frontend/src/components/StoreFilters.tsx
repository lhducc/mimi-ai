import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { FulfillmentType, Store, StoreArea, StoreFilters } from '../api/types';

export const NO_FILTERS: StoreFilters = { q: '', city: '', district: '', openNow: false, fulfillment: '' };

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/** Lọc lại ở client: an toàn khi backend bản cũ bỏ qua tham số. */
function applyFilters(list: Store[], f: StoreFilters): Store[] {
  const q = fold(f.q.trim());
  return list.filter((s) => {
    if (q && !fold(`${s.name} ${s.address} ${s.district}`).includes(q)) return false;
    if (f.city && s.city && s.city !== f.city) return false;
    if (f.district && s.district && s.district !== f.district) return false;
    if (f.openNow && !s.is_open_now) return false;
    if (f.fulfillment === 'DELIVERY' && !s.supports_delivery) return false;
    if (f.fulfillment === 'PICKUP' && !s.supports_pickup) return false;
    return true;
  });
}

/** Tìm và lọc cửa hàng qua API (có debounce); city/district lấy từ /store-areas, thiếu thì suy ra từ danh sách. */
export function useStoreSearch(lat?: number, lng?: number, lockedFulfillment?: FulfillmentType) {
  const [filters, setFilters] = useState<StoreFilters>({ ...NO_FILTERS, fulfillment: lockedFulfillment ?? '' });
  const [stores, setStores] = useState<Store[]>([]);
  const [all, setAll] = useState<Store[]>([]);
  const [areas, setAreas] = useState<StoreArea[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.storeAreas().then(setAreas).catch(() => setAreas(null));
  }, []);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api
        .stores(lat, lng, filters)
        .then((list) => {
          if (!live) return;
          setError(null);
          setStores(applyFilters(list, filters));
          if (!filters.q && !filters.city && !filters.district && !filters.openNow) setAll(list);
        })
        .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    }, filters.q ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [lat, lng, filters]);

  const areaList = useMemo<StoreArea[]>(() => {
    if (areas) return areas;
    const m = new Map<string, Set<string>>();
    for (const s of all) {
      if (!s.city) continue;
      if (!m.has(s.city)) m.set(s.city, new Set());
      if (s.district) m.get(s.city)!.add(s.district);
    }
    return [...m].map(([city, d]) => ({ city, districts: [...d].sort() }));
  }, [areas, all]);

  return { filters, setFilters, stores, areas: areaList, error };
}

interface Props {
  filters: StoreFilters;
  onChange: (f: StoreFilters) => void;
  areas: StoreArea[];
  /** Ẩn chip Giao hàng / Tự đến lấy (VD trong bộ chọn cửa hàng nhận tại quán). */
  hideFulfillment?: boolean;
}

/** Ô tìm kiếm + thành phố + quận/huyện + "Đang mở cửa" + chip giao hàng/tự đến lấy. */
export default function StoreFiltersBar({ filters, onChange, areas, hideFulfillment }: Props) {
  const districts = areas.find((a) => a.city === filters.city)?.districts ?? [];
  const set = (p: Partial<StoreFilters>) => onChange({ ...filters, ...p });
  return (
    <div className="store-filters" data-testid="store-filters">
      <input
        className="search"
        type="search"
        aria-label="Tìm kiếm"
        placeholder="Tìm theo tên hoặc địa chỉ cửa hàng"
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
      />
      <div className="store-filters-row">
        <select aria-label="Thành phố" value={filters.city} onChange={(e) => set({ city: e.target.value, district: '' })}>
          <option value="">Tất cả thành phố</option>
          {areas.map((a) => (
            <option key={a.city} value={a.city}>
              {a.city}
            </option>
          ))}
        </select>
        <select aria-label="Quận/huyện" value={filters.district} disabled={!filters.city} onChange={(e) => set({ district: e.target.value })}>
          <option value="">Tất cả quận/huyện</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div className="chips">
        <button type="button" className={'chip' + (filters.openNow ? ' active' : '')} aria-pressed={filters.openNow} onClick={() => set({ openNow: !filters.openNow })}>
          Đang mở cửa
        </button>
        {!hideFulfillment &&
          ([
            ['DELIVERY', 'Giao hàng'],
            ['PICKUP', 'Tự đến lấy'],
          ] as const).map(([v, label]) => (
            <button
              key={v}
              type="button"
              className={'chip' + (filters.fulfillment === v ? ' active' : '')}
              aria-pressed={filters.fulfillment === v}
              onClick={() => set({ fulfillment: filters.fulfillment === v ? '' : v })}
            >
              {label}
            </button>
          ))}
      </div>
    </div>
  );
}
