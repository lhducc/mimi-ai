import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { useCart } from '../cart/CartContext';
import { haversineKm, PRESET_PLACES } from '../geo';
import { choosePreset, requestLocation, useUserLocation } from '../userLocation';
import StoreFiltersBar, { useStoreSearch } from './StoreFilters';
import MapView, { type MapMarker } from './MapView';

interface Props {
  /** true (mặc định): chỉ quán có tự đến lấy, dùng trong giỏ. false: mọi quán, dùng ở bộ chọn trên đầu trang. */
  pickupOnly?: boolean;
  /** Gọi sau khi đổi quán xong, để đóng bộ chọn. */
  onPicked?: () => void;
}

/** Chọn cửa hàng: danh sách gần nhất trước, km, phút, mở/đóng cửa, tìm kiếm, lọc quận, bản đồ nhỏ. */
export default function StorePicker({ pickupOnly = true, onPicked }: Props = {}) {
  const { cart, storeId, setStore } = useCart();
  const { pos, status, message } = useUserLocation();
  const { filters, setFilters, stores, areas } = useStoreSearch(pos?.lat, pos?.lng, pickupOnly ? 'PICKUP' : undefined);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  // Thời điểm khách bấm "Dùng vị trí của tôi": có vị trí mới sau mốc này thì tự chọn quán gần nhất.
  // Lần tự xin vị trí khi mở trang không đặt mốc nên không đổi quán ngoài ý khách.
  const pickAfter = useRef<number | null>(null);

  const rows = useMemo(
    () =>
      stores
        .filter((s) => !pickupOnly || s.supports_pickup)
        .map((s) => ({
          ...s,
          // shortcut: haversine chỉ để hiển thị khi API không trả distance_km, bỏ khi backend luôn trả.
          km: s.distance_km ?? (pos ? haversineKm([pos.lat, pos.lng], [s.latitude, s.longitude]) : null),
        }))
        .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9)),
    [stores, pos, pickupOnly],
  );

  const markers: MapMarker[] = useMemo(
    () => [
      ...rows.map((s) => ({
        id: s.id,
        lat: s.latitude,
        lng: s.longitude,
        kind: 'store' as const,
        label: s.name,
        onClick: () => setFocus([s.latitude, s.longitude]),
      })),
      ...(pos ? [{ id: 'me', lat: pos.lat, lng: pos.lng, kind: 'me' as const, label: 'Vị trí của bạn' }] : []),
    ],
    [rows, pos],
  );

  /** Chọn quán gần nhất đang mở, hỗ trợ cách nhận hiện tại của giỏ; đổi quán qua setStore như khi khách tự chọn. */
  async function pickNearest(lat: number, lng: number) {
    setNotice(null);
    setError(null);
    try {
      const type = pickupOnly ? 'PICKUP' : cart?.fulfillment_type;
      const best = (await api.stores(lat, lng))
        .filter((s) => s.is_open_now && s.distance_km != null)
        .filter((s) => (type === 'DELIVERY' ? s.supports_delivery : type === 'PICKUP' ? s.supports_pickup : true))
        .sort((a, b) => a.distance_km! - b.distance_km!)[0];
      if (!best) {
        setNotice({ ok: false, text: 'Không có quán nào đang mở phù hợp gần bạn, vẫn giữ quán đang chọn.' });
        return;
      }
      if (best.id !== storeId) {
        setBusyId(best.id);
        await setStore(best.id);
      }
      setNotice({ ok: true, text: `Đã chọn quán gần nhất: ${best.name.replace('Bamboo Bean ', '')} · ${best.distance_km!.toFixed(1)} km` });
      setFocus([best.latitude, best.longitude]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không đổi được cửa hàng.');
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    if (pickAfter.current == null) return;
    if (status === 'denied' || status === 'unavailable') pickAfter.current = null;
    else if (status === 'ok' && pos && pos.ts >= pickAfter.current) {
      pickAfter.current = null;
      void pickNearest(pos.lat, pos.lng);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, status]);

  function handleUseMyLocation() {
    pickAfter.current = Date.now();
    setNotice(null);
    requestLocation(true);
  }

  function handlePreset(index: number) {
    choosePreset(index);
    const p = PRESET_PLACES[index];
    if (p) void pickNearest(p.latitude, p.longitude);
  }

  async function choose(id: string) {
    if (id === storeId) {
      onPicked?.();
      return;
    }
    setError(null);
    setBusyId(id);
    try {
      await setStore(id);
      onPicked?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không đổi được cửa hàng.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="store-pick" data-testid="store-picker">
      <div className="store-pick-head">
        <button type="button" className="btn small" onClick={handleUseMyLocation} disabled={status === 'asking'} data-testid="use-my-location">
          {status === 'asking' ? 'Đang định vị…' : '📍 Dùng vị trí của tôi'}
        </button>
        <span className="muted small">
          {pos
            ? pos.source === 'gps'
              ? 'Khoảng cách tính từ vị trí của bạn'
              : `Khoảng cách tính từ ${pos.label ?? 'địa điểm mẫu'}`
            : 'Chưa có vị trí, chưa sắp xếp theo khoảng cách'}
        </span>
      </div>
      {(status === 'denied' || status === 'unavailable') && (
        <div className="alert" role="status" data-testid="location-message">
          {message}
        </div>
      )}
      {notice && (
        <div className={'alert' + (notice.ok ? '' : ' error')} role="status" data-testid="nearest-message">
          {notice.text}
        </div>
      )}
      <label className="field small">
        <span>Hoặc chọn địa điểm gần bạn</span>
        <select
          value={pos?.source === 'preset' ? PRESET_PLACES.findIndex((p) => p.label === pos.label) : ''}
          onChange={(e) => e.target.value !== '' && handlePreset(Number(e.target.value))}
          data-testid="preset-location"
        >
          <option value="">Chọn địa điểm…</option>
          {PRESET_PLACES.map((p, i) => (
            <option key={p.label} value={i}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <StoreFiltersBar filters={filters} onChange={setFilters} areas={areas} hideFulfillment={pickupOnly} />
      {error && <div className="alert error">{error}</div>}
      <MapView className="map-mini" markers={markers} focus={focus} fitKey={`${rows.length}-${pos?.lat}-${pos?.lng}`} testId="pickup-map" />
      {rows.length === 0 && <p className="muted small">Không có cửa hàng phù hợp bộ lọc.</p>}
      <ul className="store-pick-list">
        {rows.map((s) => {
          const selected = s.id === storeId;
          return (
            <li key={s.id}>
              <button
                type="button"
                className={'store-pick-row' + (selected ? ' selected' : '')}
                aria-pressed={selected}
                disabled={busyId != null}
                onClick={() => choose(s.id)}
                data-testid={`pick-store-${s.id}`}
              >
                <span className="store-pick-main">
                  <strong>{s.name.replace('Bamboo Bean ', '')}</strong>
                  <span className="small muted">{s.address}, {s.district}</span>
                </span>
                <span className="store-pick-meta">
                  <span className="store-pick-dist">
                    {s.km != null && <b>{s.km.toFixed(1)} km</b>}
                    {s.duration_minutes != null && <span className="small">{s.km != null ? ' · ' : ''}{Math.round(s.duration_minutes)} phút</span>}
                  </span>
                  <span className={'small ' + (s.is_open_now ? 'ok-text' : 'error-text')}>{s.is_open_now ? 'Đang mở cửa' : 'Đóng cửa'}</span>
                </span>
                {selected && <span className="store-pick-check" aria-hidden>✓</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
