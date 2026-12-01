import { useState } from 'react';
import { money } from '../api/client';
import CustomerSheet from '../components/CustomerSheet';
import Icon from '../components/CustomerIcons';
import MapView from '../components/MapView';
import type { Stop } from './extra';

export const feeText = (p: Stop) =>
  p.fee_label ?? (p.fee && p.fee > 0 ? `Phí ${money(p.fee)}` : 'Miễn phí');
export const minText = (p: Stop) =>
  p.min_passengers_label ?? `Đón từ ${p.min_passengers ?? 1} hành khách trở lên`;

function PointCard({ p, kind, active, onPick }: { p: Stop; kind: 'pick' | 'dropoff'; active: boolean; onPick: () => void }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const free = !p.fee || p.fee <= 0;
  return (
    <div className={'c-point' + (active ? ' active' : '')} data-testid="stop-point">
      <button type="button" className="c-point-main" onClick={onPick} aria-pressed={active}>
        <span className="c-radio" aria-hidden>{active && <i />}</span>
        <span className="grow">
          <b className="c-point-name">{p.time_local} · {p.name}</b>
          <span className="small muted block-text">{p.full_address ?? p.address ?? ''}</span>
        </span>
      </button>
      <div className="c-point-meta">
        <span className={free ? 'c-free' : 'c-fee'}>{feeText(p)}</span>
        <span className="c-minpax">{minText(p)}</span>
      </div>
      <div className="c-point-actions">
        {p.note && (
          <button type="button" className="c-linkbtn" onClick={() => setNoteOpen((o) => !o)} aria-expanded={noteOpen}>
            <Icon name="info" size={15} /> Lưu ý quan trọng <Icon name="down" size={14} className={noteOpen ? 'flip' : ''} />
          </button>
        )}
        {p.latitude && p.longitude ? (
          <button type="button" className="c-linkbtn" onClick={() => setMapOpen((o) => !o)} aria-expanded={mapOpen}>
            <Icon name="pin" size={15} /> Bản đồ
          </button>
        ) : null}
      </div>
      {noteOpen && p.note && <p className="c-note-box">{p.note}</p>}
      {mapOpen && (
        <MapView
          className="map-mini"
          fitKey={p.station_id}
          center={[p.latitude, p.longitude]}
          markers={[{ id: p.station_id, lat: p.latitude, lng: p.longitude, kind, label: `${p.name} (${p.time_local})` }]}
        />
      )}
    </div>
  );
}

/** Bảng "Chọn điểm đón/trả" với 2 tab. */
export default function StopSheet({
  pickups,
  dropoffs,
  pickup,
  dropoff,
  initialTab = 'pick',
  onConfirm,
  onClose,
}: {
  pickups: Stop[];
  dropoffs: Stop[];
  pickup?: string;
  dropoff?: string;
  initialTab?: 'pick' | 'drop';
  onConfirm: (pickup?: string, dropoff?: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'pick' | 'drop'>(initialTab);
  const [pk, setPk] = useState(pickup);
  const [dr, setDr] = useState(dropoff);
  const list = tab === 'pick' ? pickups : dropoffs;
  return (
    <CustomerSheet
      title="Chọn điểm đón/trả"
      onClose={onClose}
      testid="stop-sheet"
      footer={
        <button type="button" className="btn primary block" onClick={() => onConfirm(pk, dr)}>
          {tab === 'pick' ? 'Xác nhận điểm đón' : 'Xác nhận điểm trả'}
        </button>
      }
    >
      <div className="c-subtabs" role="tablist">
        <button role="tab" aria-selected={tab === 'pick'} className={tab === 'pick' ? 'active' : ''} onClick={() => setTab('pick')}>
          Điểm đón
        </button>
        <button role="tab" aria-selected={tab === 'drop'} className={tab === 'drop' ? 'active' : ''} onClick={() => setTab('drop')}>
          Điểm trả
        </button>
      </div>
      {list.length === 0 && <p className="muted">Chưa có điểm.</p>}
      {list.map((p) => (
        <PointCard
          key={p.station_id}
          p={p}
          kind={tab === 'pick' ? 'pick' : 'dropoff'}
          active={(tab === 'pick' ? pk : dr) === p.station_id}
          onPick={() => (tab === 'pick' ? setPk(p.station_id) : setDr(p.station_id))}
        />
      ))}
    </CustomerSheet>
  );
}
