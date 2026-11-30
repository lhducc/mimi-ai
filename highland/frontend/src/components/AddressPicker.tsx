import { useEffect, useMemo, useState } from 'react';
import { PRESET_PLACES, reverseGeocode, searchPlaces, type Place } from '../geo';
import MapView, { HCMC, type MapMarker } from './MapView';

export interface PickedAddress {
  address_line: string;
  latitude: number;
  longitude: number;
}

interface Props {
  value: PickedAddress | null;
  onChange: (v: PickedAddress) => void;
}

const norm = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Chọn địa chỉ: tìm bằng Nominatim (debounce 600ms), danh sách mẫu khi lỗi, hoặc bấm lên bản đồ. */
export default function AddressPicker({ value, onChange }: Props) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 3) {
      setResults([]);
      setFallback(false);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchPlaces(term, ctrl.signal);
        if (found.length) {
          setResults(found);
          setFallback(false);
        } else {
          throw new Error('empty');
        }
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        const n = norm(term);
        const local = PRESET_PLACES.filter((p) => norm(p.label + ' ' + p.address_line).includes(n));
        setResults(local.length ? local : PRESET_PLACES.slice(0, 5));
        setFallback(true);
      } finally {
        setSearching(false);
      }
    }, 600);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const markers: MapMarker[] = useMemo(
    () => (value ? [{ id: 'pick', lat: value.latitude, lng: value.longitude, kind: 'pick' }] : []),
    [value],
  );

  function choose(p: Place) {
    onChange({ address_line: p.address_line, latitude: p.latitude, longitude: p.longitude });
    setResults([]);
    setQ('');
  }

  async function pickOnMap(lat: number, lng: number) {
    onChange({ address_line: `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`, latitude: lat, longitude: lng });
    const line = await reverseGeocode(lat, lng);
    onChange({ address_line: line, latitude: lat, longitude: lng });
  }

  function useMyLocation() {
    setGeoError(null);
    if (!navigator.geolocation) return setGeoError('Trình duyệt không hỗ trợ định vị.');
    navigator.geolocation.getCurrentPosition(
      (pos) => void pickOnMap(pos.coords.latitude, pos.coords.longitude),
      () => setGeoError('Không lấy được vị trí hiện tại.'),
    );
  }

  return (
    <div className="address-picker">
      <div className="chips" aria-label="Địa chỉ gợi ý">
        {PRESET_PLACES.slice(0, 6).map((p) => (
          <button type="button" key={p.label} className="chip" onClick={() => choose(p)}>
            {p.label}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Tìm địa chỉ</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nhập tên đường, tòa nhà…"
          aria-label="Tìm địa chỉ"
        />
      </label>
      {searching && <p className="muted small">Đang tìm…</p>}
      {fallback && results.length > 0 && (
        <p className="muted small">Dịch vụ tìm địa chỉ chưa phản hồi, đây là các địa chỉ mẫu gần khớp.</p>
      )}
      {results.length > 0 && (
        <ul className="place-results">
          {results.map((p, i) => (
            <li key={i}>
              <button type="button" onClick={() => choose(p)}>
                <strong>{p.label}</strong>
                <span className="muted small">{p.address_line}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button type="button" className="btn small" onClick={useMyLocation}>
          Dùng vị trí hiện tại
        </button>
        <span className="muted small">hoặc bấm lên bản đồ để ghim vị trí</span>
      </div>
      {geoError && <div className="alert error">{geoError}</div>}
      <MapView
        className="map-picker"
        markers={markers}
        center={value ? [value.latitude, value.longitude] : HCMC}
        focus={value ? [value.latitude, value.longitude] : null}
        onPick={(lat, lng) => void pickOnMap(lat, lng)}
        testId="address-map"
      />
      {value && (
        <p className="small selected-address" data-testid="picked-address">
          <strong>Đã chọn:</strong> {value.address_line}
        </p>
      )}
    </div>
  );
}
