import MapView, { type MapMarker } from '../../components/MapView';
import Crud from '../Crud';

const KINDS: [string, string][] = [
  ['BUS_STATION', 'Bến xe'],
  ['OFFICE', 'Văn phòng'],
  ['TRANSFER', 'Trạm trung chuyển'],
];

export default function Stations() {
  return (
    <Crud
      title="Bến xe và điểm đón"
      path="/stations"
      searchable
      defaults={{ kind: 'BUS_STATION', is_active: true, latitude: 10.7769, longitude: 106.7009 }}
      columns={[
        { key: 'id', label: 'Mã' },
        { key: 'name', label: 'Tên' },
        { key: 'kind', label: 'Loại', render: (r) => KINDS.find((k) => k[0] === r.kind)?.[1] ?? r.kind },
        { key: 'city', label: 'Thành phố' },
        { key: 'latlng', label: 'Tọa độ', render: (r) => `${r.latitude}, ${r.longitude}` },
        { key: 'is_active', label: 'Hoạt động', render: (r) => (r.is_active ? 'Có' : 'Không') },
      ]}
      fields={[
        { key: 'id', label: 'Mã bến (vd st-sg-mien-dong)', createOnly: true, required: true },
        { key: 'name', label: 'Tên bến', required: true },
        { key: 'kind', label: 'Loại', type: 'select', options: KINDS, required: true },
        { key: 'city', label: 'Thành phố', required: true },
        { key: 'district', label: 'Quận / huyện' },
        { key: 'ward', label: 'Phường / xã' },
        { key: 'address', label: 'Địa chỉ', required: true },
        { key: 'phone', label: 'Điện thoại' },
        { key: 'latitude', label: 'Vĩ độ', type: 'number', required: true },
        { key: 'longitude', label: 'Kinh độ', type: 'number', required: true },
        { key: 'is_active', label: 'Đang hoạt động', type: 'bool' },
      ]}
      extraForm={(v, set) => {
        const lat = Number(v.latitude);
        const lng = Number(v.longitude);
        const ok = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
        const markers: MapMarker[] = ok ? [{ id: 'pick', lat, lng, kind: 'pick', label: v.name || 'Vị trí đã chọn' }] : [];
        return (
          <div>
            <p className="muted small">Bấm lên bản đồ để chọn vị trí. Tọa độ sẽ tự điền vào hai ô trên.</p>
            <MapView
              markers={markers}
              center={ok ? [lat, lng] : undefined}
              zoom={ok ? 14 : 6}
              focus={ok ? [lat, lng] : null}
              onPick={(la, ln) => set({ latitude: Number(la.toFixed(6)), longitude: Number(ln.toFixed(6)) })}
              testId="station-map"
            />
          </div>
        );
      }}
    />
  );
}
