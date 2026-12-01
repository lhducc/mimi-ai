import { useState } from 'react';
import { api } from '../api/client';
import type { Review } from '../api/types';
import { Img, Spinner } from '../components/Shared';
import CustomerSheet from '../components/CustomerSheet';
import Icon from '../components/CustomerIcons';
import {
  AMENITY_FALLBACK,
  REFUND_TABLE,
  type AmenityDef,
  type OperatorDetail,
  type OperatorLite,
  type Stop,
} from './extra';
import { feeText, minText } from './StopSheet';
import { useLoad } from './util';

const GUIDE_FALLBACK = [
  'Quét mã QR trong vé điện tử để lên xe.',
  'Hoặc dùng mã đặt vé để đổi vé tại quầy.',
  'Liên hệ 1900 6067 nếu có nhu cầu trung chuyển.',
];
const TABS = ['Nhà xe', 'Đánh giá', 'Chính sách huỷ', 'Điểm đón/trả'] as const;
type Tab = (typeof TABS)[number];

interface Props {
  operator?: OperatorLite;
  routeId: string;
  /** Mã tiện ích của loại xe, dùng khi nhà xe chưa trả danh sách tiện ích. */
  amenityCodes: string[];
  cancelText?: string;
  pickups: Stop[];
  dropoffs: Stop[];
  initialTab?: Tab;
  onClose: () => void;
}

function Stars({ n }: { n: number }) {
  return (
    <span className="c-stars" aria-label={`${n.toFixed(1)} trên 5`}>
      <Icon name="star" size={14} /> {n.toFixed(1)}
    </span>
  );
}

function Logo({ op }: { op?: OperatorLite }) {
  const name = op?.name ?? 'Phương Trang';
  return (
    <span className="c-op-logo" aria-hidden>
      {op?.logo_url ? <Img srcs={[op.logo_url]} alt={name} fallbackLabel={(op.short_name ?? name).slice(0, 4)} /> : (op?.short_name ?? 'FUTA').slice(0, 4)}
    </span>
  );
}
export { Logo as OperatorLogo, Stars };

export default function BusInfoSheet({ operator, routeId, amenityCodes, cancelText, pickups, dropoffs, initialTab = 'Nhà xe', onClose }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [sub, setSub] = useState<'pick' | 'drop'>('pick');
  const [allAmen, setAllAmen] = useState(false);

  const opId = operator?.id;
  const detail = useLoad<OperatorDetail | null>(
    () => (opId ? api.raw<OperatorDetail>(`/bus/operators/${opId}`).catch(() => null) : Promise.resolve(null)),
    [opId],
  );
  const amenDefs = useLoad<AmenityDef[]>(
    () =>
      api
        .raw<{ items: AmenityDef[] }>('/bus/amenities')
        .then((r) => r.items)
        .catch(() => AMENITY_FALLBACK),
    [],
  );
  type Rev = { items: Review[]; average?: number; count?: number; total?: number };
  const reviews = useLoad<{ items: Review[]; average: number; count: number } | null>(async () => {
    let r: Rev | null = null;
    if (opId) r = await api.raw<Rev>(`/bus/operators/${opId}/reviews`).catch(() => null);
    if (!r) r = await api.routeReviews(routeId).catch(() => null);
    if (!r) return null;
    const items = r.items ?? [];
    return { items, average: r.average ?? 0, count: r.count ?? r.total ?? items.length };
  }, [opId, routeId]);
  const op: OperatorLite | undefined = { ...operator, ...detail.data } as OperatorLite | undefined;
  const defs = amenDefs.data ?? AMENITY_FALLBACK;
  const have = (detail.data?.amenities?.length ? detail.data.amenities.map((a) => a.code) : amenityCodes) ?? [];
  const mine = have.map((c) => defs.find((d) => d.code === c) ?? { code: c, label: c, icon: c });
  const shown = allAmen ? mine : mine.slice(0, 4);
  const guide = op?.boarding_guide?.length ? op.boarding_guide : GUIDE_FALLBACK;
  const gallery = (op?.gallery ?? []).slice(0, 4);
  const rev = reviews.data;
  const subList = sub === 'pick' ? pickups : dropoffs;

  return (
    <CustomerSheet title="Thông tin xe" onClose={onClose} testid="businfo-sheet">
      <div className="c-subtabs scroll" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Nhà xe' && (
        <div>
          <div className="c-op-row">
            <Logo op={op} />
            <div className="grow">
              <b>{op?.name ?? 'Phương Trang'}</b>
              <div className="small">{op?.rating ? <Stars n={op.rating} /> : null} {op?.review_count ? <span className="muted">({op.review_count} đánh giá)</span> : null}</div>
            </div>
          </div>
          {gallery.length > 0 && (
            <div className="c-gallery">
              {gallery.map((g, i) => (
                <Img key={g} srcs={[g]} alt={`Ảnh nhà xe ${i + 1}`} fallbackLabel="Ảnh xe" />
              ))}
            </div>
          )}
          <div className="c-guide">
            <b>Hướng dẫn lên xe</b>
            <ul>
              {guide.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <h3>Tiện ích</h3>
          {amenDefs.loading && <Spinner />}
          <ul className="c-amenities">
            {shown.map((a) => (
              <li key={a.code}>
                <span className="c-amen-ico"><Icon name={a.icon} size={18} /></span> {a.label}
              </li>
            ))}
          </ul>
          {mine.length > 4 && (
            <button type="button" className="btn block ghost" onClick={() => setAllAmen((o) => !o)}>
              {allAmen ? 'Thu gọn' : `Xem thêm ${mine.length - 4} tiện ích`}
            </button>
          )}
        </div>
      )}

      {tab === 'Đánh giá' && (
        <div>
          {reviews.loading && <Spinner />}
          <div className="c-rate-big">
            <b>{(rev?.average || op?.rating || 0).toFixed(1)}</b>
            <span className="muted">{rev?.count ?? op?.review_count ?? 0} lượt đánh giá</span>
          </div>
          {(rev?.items ?? []).length === 0 && !reviews.loading && <p className="muted">Chưa có đánh giá nào.</p>}
          <ul className="c-reviews">
            {(rev?.items ?? []).slice(0, 20).map((r) => (
              <li key={r.id}>
                <div className="row spread">
                  <b>{r.author_name ?? 'Hành khách'}</b>
                  <Stars n={r.rating} />
                </div>
                {r.comment && <p>{r.comment}</p>}
                <span className="small muted">{new Date(r.created_at).toLocaleDateString('vi-VN')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Chính sách huỷ' && (
        <div>
          <table className="c-refund-table">
            <tbody>
              {REFUND_TABLE.map(([a, b]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td><b>{b}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          {(op?.cancel_policy ?? cancelText) && <p className="small muted">{op?.cancel_policy ?? cancelText}</p>}
          {op?.hotline && <p className="small">Hotline: <b>{op.hotline}</b></p>}
        </div>
      )}

      {tab === 'Điểm đón/trả' && (
        <div>
          <div className="c-subtabs" role="tablist">
            <button role="tab" aria-selected={sub === 'pick'} className={sub === 'pick' ? 'active' : ''} onClick={() => setSub('pick')}>Điểm đón</button>
            <button role="tab" aria-selected={sub === 'drop'} className={sub === 'drop' ? 'active' : ''} onClick={() => setSub('drop')}>Điểm trả</button>
          </div>
          {subList.length === 0 && <p className="muted">Chưa có điểm.</p>}
          <ul className="c-pointlist">
            {subList.map((p) => (
              <li key={p.station_id}>
                <b>{p.time_local} · {p.name}</b>
                <span className="small muted block-text">{p.full_address ?? p.address ?? ''}</span>
                <span className="small"><span className={!p.fee ? 'c-free' : 'c-fee'}>{feeText(p)}</span> · <span className="c-minpax">{minText(p)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </CustomerSheet>
  );
}

/** M? b?ng "Th�ng tin xe" t? th? chuy?n: t?i chi ti?t chuy?n d? c� di?m d�n/tr?. */
export function TripInfoSheet({ trip, onClose }: { trip: { id: string; operator?: OperatorLite; route: { id: string }; bus_type: { amenities?: string[] } }; onClose: () => void }) {
  const d = useLoad(() => api.trip(trip.id), [trip.id]);
  const pol = d.data?.policy?.cancel;
  return (
    <BusInfoSheet
      operator={trip.operator}
      routeId={trip.route.id}
      amenityCodes={trip.bus_type.amenities ?? []}
      cancelText={pol}
      pickups={(d.data?.pickup_points ?? []) as Stop[]}
      dropoffs={(d.data?.dropoff_points ?? []) as Stop[]}
      onClose={onClose}
    />
  );
}

