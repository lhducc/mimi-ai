import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, dayLabel, money } from '../api/client';
import type { TripLeg, TripSearchQuery } from '../api/types';
import CustomerSheet from '../components/CustomerSheet';
import Icon from '../components/CustomerIcons';
import { Alert, Empty, Spinner } from '../components/Shared';
import { TripInfoSheet } from '../customer/BusInfoSheet';
import { dayTab, type CardTrip, type LegWithTop } from '../customer/extra';
import { TripCard } from '../customer/CustomerParts';
import SearchBox, { searchUrl } from '../customer/SearchBox';
import { TIME_BUCKETS, addDays, todayStr, useLoad } from '../customer/util';

const SORTS = [
  { id: 'best', label: 'Theo gợi ý tốt nhất' },
  { id: 'depart', label: 'Giờ đi sớm nhất' },
  { id: 'price_asc', label: 'Giá thấp nhất' },
  { id: 'price_desc', label: 'Giá cao nhất' },
  { id: 'duration', label: 'Đi nhanh nhất' },
];
export default function Search() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const origin = sp.get('origin') ?? '';
  const dest = sp.get('dest') ?? '';
  const date = sp.get('date') ?? addDays(todayStr(), 1);
  const returnDate = sp.get('return_date') ?? '';
  const passengers = Number(sp.get('passengers') ?? 1) || 1;
  const busType = sp.get('bus_type') ?? '';
  const bucket = sp.get('bucket') ?? '';
  const sort = sp.get('sort') ?? 'best';
  const [sheet, setSheet] = useState<'sort' | 'filter' | null>(null);
  const [info, setInfo] = useState<CardTrip | null>(null);

  const [leg, setLeg] = useState<'out' | 'in'>('out');
  const [outId, setOutId] = useState<string | null>(null);
  const [inId, setInId] = useState<string | null>(null);

  const q: TripSearchQuery = useMemo(
    () => ({
      origin,
      dest,
      date,
      return_date: returnDate || undefined,
      passengers,
      bus_type: busType || undefined,
      depart_from: bucket ? TIME_BUCKETS[bucket]?.[0] : undefined,
      depart_to: bucket ? TIME_BUCKETS[bucket]?.[1] : undefined,
      // 'best' là mặc định của server; không gửi để chạy được cả khi backend chưa hiểu giá trị này.
      sort: sort === 'best' ? undefined : (sort as TripSearchQuery['sort']),
    }),
    [origin, dest, date, returnDate, passengers, busType, bucket, sort],
  );

  const res = useLoad(() => (origin && dest ? api.searchTrips(q) : Promise.resolve(null)), [JSON.stringify(q)]);

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
    setOutId(null);
    setInId(null);
  };
  const setDate = (d: string) => {
    const n = new URLSearchParams(sp);
    n.set('date', d);
    if (returnDate && returnDate < d) n.set('return_date', d);
    setSp(n);
    setOutId(null);
  };

  const round = !!returnDate;
  const cur: (TripLeg & LegWithTop) | undefined = leg === 'in' ? res.data?.inbound : res.data?.outbound;
  const items = (cur?.items ?? []) as CardTrip[];
  const topIds = new Set(cur?.top_picks ?? items.filter((t) => t.is_top_pick).map((t) => t.id));
  const tops = items.filter((t) => topIds.has(t.id)).slice(0, 2);
  // 5 ngày liền nhau, không lùi quá hôm nay.
  const startDay = addDays(date, -2) < todayStr() ? todayStr() : addDays(date, -2);
  const days = [0, 1, 2, 3, 4].map((n) => addDays(startDay, n));

  function go() {
    if (!outId) return;
    nav(`/chuyen/${outId}${inId ? `?ret=${inId}` : ''}`);
  }

  const card = (t: CardTrip, key: string) =>
    round ? (
      <TripCard
        key={key}
        t={t}
        selected={(leg === 'out' ? outId : inId) === t.id}
        onInfo={() => setInfo(t)}
        onSelect={() => {
          if (leg === 'out') {
            setOutId(t.id);
            setLeg('in');
          } else setInId(t.id);
        }}
        cta="Chọn chuyến này"
      />
    ) : (
      <TripCard key={key} t={t} onInfo={() => setInfo(t)} />
    );

  return (
    <div className="container c-page c-search-page">
      <SearchBox compact initial={{ origin, dest, date, return_date: returnDate, passengers }} />

      <div className="c-days" role="tablist" aria-label="Đổi ngày nhanh">
        {days.map((d) => (
          <button key={d} role="tab" aria-selected={d === date} className={'c-daytab' + (d === date ? ' active' : '')} onClick={() => setDate(d)}>
            {dayTab(d)}
          </button>
        ))}
      </div>

      {!origin || !dest ? (
        <Empty>Chọn điểm đi và điểm đến để tìm chuyến.</Empty>
      ) : (
        <div className="c-list">
          <div className="c-toolbar">
            <button type="button" className="c-toolbtn" onClick={() => setSheet('sort')} data-testid="sort-btn">
              <Icon name="sort" size={16} /> {SORTS.find((s) => s.id === sort)?.label ?? SORTS[0].label} <Icon name="down" size={14} />
            </button>
            <button type="button" className={'c-toolbtn' + (bucket || busType ? ' on' : '')} onClick={() => setSheet('filter')} data-testid="filter-btn">
              <Icon name="filter" size={16} /> Bộ lọc <Icon name="down" size={14} />
            </button>

          </div>

          <h2 className="c-route-title">
            {origin} → {dest}
          </h2>
          {round && (
            <div className="c-leg-tabs" role="tablist">
              <button className={'chip' + (leg === 'out' ? ' active' : '')} onClick={() => setLeg('out')}>
                Chiều đi {dayLabel(date)} {outId && '✓'}
              </button>
              <button className={'chip' + (leg === 'in' ? ' active' : '')} onClick={() => setLeg('in')}>
                Chiều về {dayLabel(returnDate)} {inId && '✓'}
              </button>
            </div>
          )}
          {res.loading && <Spinner label="Đang tìm chuyến…" />}
          {res.error && <Alert>{res.error}</Alert>}
          {!res.loading && !res.error && cur && items.length === 0 && (
            <Empty>Không có chuyến nào phù hợp. Thử đổi ngày hoặc bỏ bộ lọc.</Empty>
          )}

          {tops.length > 0 && (
            <section className="c-top-picks" data-testid="top-picks">
              <h3>Lựa chọn hàng đầu</h3>
              {tops.map((t) => card(t, 'top-' + t.id))}
            </section>
          )}
          {items.length > 0 && <h3 className="c-all-title">Tất cả vé</h3>}
          {items.map((t) => card(t, t.id))}

          {round && (
            <div className="c-sticky-go panel">
              <span className="small">Chọn đủ chuyến đi và chuyến về để tiếp tục chọn chỗ.</span>
              <button className="btn primary" disabled={!outId || !inId} onClick={go}>
                Tiếp tục chọn chỗ
              </button>
            </div>
          )}
        </div>
      )}

      {sheet === 'sort' && (
        <CustomerSheet title="Sắp xếp" onClose={() => setSheet(null)}>
          <ul className="c-optlist">
            {SORTS.map((s) => (
              <li key={s.id}>
                <button type="button" className={sort === s.id ? 'active' : ''} onClick={() => { set('sort', s.id === 'best' ? '' : s.id); setSheet(null); }}>
                  {s.label} {sort === s.id && <Icon name="check" size={16} />}
                </button>
              </li>
            ))}
          </ul>
        </CustomerSheet>
      )}
      {sheet === 'filter' && (
        <CustomerSheet
          title="Bộ lọc"
          onClose={() => setSheet(null)}
          footer={<button type="button" className="btn primary block" onClick={() => setSheet(null)}>Xem kết quả</button>}
        >
          <div className="field">
            <span>Giờ đi</span>
            <div className="chips">
              <button className={'chip' + (!bucket ? ' active' : '')} onClick={() => set('bucket', '')}>Tất cả</button>
              {(res.data?.outbound.filters.time_buckets ?? []).map((b) => (
                <button key={b.id} className={'chip' + (bucket === b.id ? ' active' : '')} onClick={() => set('bucket', b.id)}>
                  {b.label} ({b.count})
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Loại xe</span>
            <div className="chips">
              <button className={'chip' + (!busType ? ' active' : '')} onClick={() => set('bus_type', '')}>Tất cả</button>
              {(res.data?.outbound.filters.bus_types ?? []).map((b) => (
                <button key={b.id} className={'chip' + (busType === b.id ? ' active' : '')} onClick={() => set('bus_type', b.id)}>
                  {b.name} ({b.count})
                </button>
              ))}
            </div>
          </div>
          {res.data && (
            <p className="small muted">
              Giá từ {money(res.data.outbound.filters.price_min)} đến {money(res.data.outbound.filters.price_max)}
            </p>
          )}
        </CustomerSheet>
      )}
      {info && <TripInfoSheet trip={info} onClose={() => setInfo(null)} />}
      <p className="small muted">
        <a href={searchUrl({ origin: dest, dest: origin, date })}>Tìm chiều ngược lại</a>
      </p>
    </div>
  );
}





