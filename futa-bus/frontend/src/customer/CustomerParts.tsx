import { Link } from 'react-router-dom';
import { duration, hhmm, money } from '../api/client';
import type { Promotion, Route } from '../api/types';
import { Img, promoImg, routeImg } from '../components/Shared';
import Icon from '../components/CustomerIcons';
import { TAG_LABEL, knownTags, type CardTrip } from './extra';

export function RouteCard({ r, onPick }: { r: Route; onPick: (r: Route) => void }) {
  const from = r.price_from ?? r.base_price;
  return (
    <button type="button" className="c-route-card" onClick={() => onPick(r)}>
      <div className="c-route-img">
        <Img srcs={routeImg(r.id, r.image_url)} alt={`${r.origin_city} đi ${r.dest_city}`} fallbackLabel={r.dest_city} />
      </div>
      <div className="c-route-body">
        <strong>
          {r.origin_city} → {r.dest_city}
        </strong>
        <span className="muted small">
          {r.distance_km} km · {duration(r.duration_minutes)}
        </span>
        <span className="price">Từ {money(from)}</span>
      </div>
    </button>
  );
}

export function PromoCard({ p, onCopy }: { p: Promotion; onCopy?: (code: string) => void }) {
  const stateTag: Record<string, [string, string]> = {
    ACTIVE: ['Đang áp dụng', 'ok'],
    UPCOMING: ['Sắp diễn ra', 'warn'],
    EXPIRED: ['Hết hạn', 'danger'],
    EXHAUSTED: ['Hết lượt', 'danger'],
  };
  const [text, cls] = stateTag[p.state] ?? [p.state, ''];
  return (
    <div className={'c-promo' + (p.state !== 'ACTIVE' ? ' off' : '')}>
      <div className="c-promo-img">
        <Img srcs={promoImg(p.code, p.image_url)} alt={p.label} fallbackLabel={p.code} />
      </div>
      <div className="c-promo-body">
        <div className="row spread">
          <code className="c-code">{p.code}</code>
          <span className={`tag ${cls}`}>{text}</span>
        </div>
        <strong>{p.label}</strong>
        {p.description && <span className="muted small">{p.description}</span>}
        {p.min_total ? <span className="small">Đơn từ {money(p.min_total)}</span> : null}
        {p.ends_at && <span className="small muted">Hạn dùng: {new Date(p.ends_at).toLocaleDateString('vi-VN')}</span>}
        {onCopy && p.state === 'ACTIVE' && (
          <button className="btn small" onClick={() => onCopy(p.code)}>
            Sao chép mã
          </button>
        )}
      </div>
    </div>
  );
}

export function TripCard({
  t,
  to,
  selected,
  onSelect,
  onInfo,
  cta = 'Chọn chỗ',
}: {
  t: CardTrip;
  to?: string;
  selected?: boolean;
  onSelect?: () => void;
  onInfo?: () => void;
  cta?: string;
}) {
  const full = t.seats_available <= 0;
  const tags = knownTags(t);
  const corner = tags[0] ? TAG_LABEL[tags[0]] : undefined;
  const opName = t.operator?.name ?? 'Phương Trang';
  const rating = t.operator?.rating ?? t.rating;
  return (
    <article className={'c-trip panel' + (selected ? ' selected' : '') + (corner ? ' has-corner' : '')} data-testid="trip-card">
      {corner && <span className={'c-corner ' + (tags[0] === 'LAST_MINUTE' ? 'hot' : '')}>{corner}</span>}
      <div className="c-trip-main">
        <div className="c-trip-times">
          <div>
            <b className="c-time">{t.depart_local || hhmm(t.depart_at)}</b>
            <span className="muted small c-place">{t.pickup_name ?? t.route.origin_city}</span>
          </div>
          <div className="c-trip-dur muted small">
            <span>{duration(t.duration_minutes)}</span>
            <hr />
          </div>
          <div>
            <b className="c-time">{t.arrive_local || hhmm(t.arrive_at)}</b>
            <span className="muted small c-place">{t.dropoff_name ?? t.route.dest_city}</span>
          </div>
        </div>
        <div className="c-trip-op">
          <b>{opName}</b>
          {rating ? (
            <span className="c-stars">
              <Icon name="star" size={13} /> {rating.toFixed(1)}/5
            </span>
          ) : null}
          <span className="muted small">· {t.bus_type.name}</span>
        </div>
        <div className="c-badges">
          {t.refund_badge && <span className="c-badge-refund">{t.refund_badge}</span>}
          {t.points_earn ? <span className="c-badge-xu">+{t.points_earn} Xu</span> : null}
          {t.promo_badge && (
            <span className="c-badge-promo">
              Nhập <b>{t.promo_badge.code}</b> {t.promo_badge.label}
            </span>
          )}
          {tags.slice(1).map((x) => (
            <span key={x} className="tag">
              {TAG_LABEL[x]}
            </span>
          ))}
        </div>
      </div>
      <div className="c-trip-side">
        <span className="price c-trip-price">{money(t.price)}</span>
        <span className={'small ' + (t.seats_available <= 5 ? 'warn-text' : 'muted')}>
          {full ? 'Hết chỗ' : `Còn ${t.seats_available} chỗ`}
        </span>
        {onSelect ? (
          <button className={'btn ' + (selected ? 'navy' : 'primary')} disabled={full} onClick={onSelect}>
            {selected ? 'Đã chọn' : cta}
          </button>
        ) : (
          <Link className={'btn primary' + (full ? ' disabled' : '')} to={to ?? `/chuyen/${t.id}`} aria-disabled={full}>
            {cta}
          </Link>
        )}
      </div>
      {onInfo && (
        <button type="button" className="c-info-btn" onClick={onInfo} aria-label="Thông tin xe" title="Thông tin xe">
          <Icon name="info" size={20} />
        </button>
      )}
    </article>
  );
}
