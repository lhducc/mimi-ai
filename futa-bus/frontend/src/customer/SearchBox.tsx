import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { City } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import Icon from '../components/CustomerIcons';
import { dateMomo } from './extra';
import { addDays, todayStr } from './util';

export interface SearchValue {
  origin: string;
  dest: string;
  date: string;
  return_date: string;
  passengers: number;
}

export function searchUrl(v: Partial<SearchValue>): string {
  const p = new URLSearchParams();
  if (v.origin) p.set('origin', v.origin);
  if (v.dest) p.set('dest', v.dest);
  if (v.date) p.set('date', v.date);
  if (v.return_date) p.set('return_date', v.return_date);
  if (v.passengers) p.set('passengers', String(v.passengers));
  return `/tim-chuyen?${p.toString()}`;
}

/** Ô tìm chuyến: dùng ở trang chủ và đầu trang kết quả. */
export default function SearchBox({ initial, compact }: { initial?: Partial<SearchValue>; compact?: boolean }) {
  const nav = useNavigate();
  const { user } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [v, setV] = useState<SearchValue>({
    origin: initial?.origin ?? '',
    dest: initial?.dest ?? '',
    date: initial?.date ?? addDays(todayStr(), 1),
    return_date: initial?.return_date ?? '',
    passengers: initial?.passengers ?? 1,
  });
  const [round, setRound] = useState(!!initial?.return_date);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.cities().then(setCities).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (initial) setV((o) => ({ ...o, ...initial, return_date: initial.return_date ?? '' }));
    if (initial?.return_date) setRound(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.origin, initial?.dest, initial?.date, initial?.return_date, initial?.passengers]);

  // Nhớ lần tìm gần nhất cho khách đã đăng nhập để điền sẵn.
  useEffect(() => {
    if (!user || initial?.origin) return;
    api
      .recentSearches()
      .then((r) => {
        if (r[0]) setV((o) => (o.origin ? o : { ...o, origin: r[0].origin, dest: r[0].dest }));
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const set = <K extends keyof SearchValue>(k: K, val: SearchValue[K]) => setV((o) => ({ ...o, [k]: val }));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.origin || !v.dest) return setErr('Chọn điểm đi và điểm đến giúp mình.');
    if (v.origin === v.dest) return setErr('Điểm đi và điểm đến phải khác nhau.');
    if (round && v.return_date && v.return_date < v.date) return setErr('Ngày về phải sau ngày đi.');
    setErr('');
    nav(searchUrl({ ...v, return_date: round ? v.return_date || addDays(v.date, 2) : '' }));
  }

  const swap = () => setV((o) => ({ ...o, origin: o.dest, dest: o.origin }));
  const loc = (key: 'origin' | 'dest', label: string, ph: string) => (
    <label className="c-loc">
      <span className="c-loc-label">{label}</span>
      <span className="c-loc-line">
        <input
          list="c-cities"
          value={v[key]}
          onChange={(e) => set(key, e.target.value)}
          placeholder={ph}
          style={{ width: `${(Math.max(v[key].length, v[key] ? 1 : ph.length) + 1) * 1.1}ch` }}
        />
        {v[key] && <span className="c-loc-suffix">- Việt Nam</span>}
      </span>
    </label>
  );

  return (
    <form className={'c-searchbox panel' + (compact ? ' compact' : '')} onSubmit={submit} data-testid="search-form">
      <div className="c-locs">
        {loc('origin', 'Điểm đi', 'TP. Hồ Chí Minh')}
        <span className="c-locs-rule" aria-hidden />
        <button type="button" className="c-swap" onClick={swap} aria-label="Đổi chiều" title="Đổi chiều">
          <Icon name="swap" size={18} />
        </button>
        {loc('dest', 'Điểm đến', 'Đà Lạt')}
      </div>

      <div className="c-dates">
        <label className="c-datebox">
          <span className="c-loc-label">Ngày đi</span>
          <b>{dateMomo(v.date)}</b>
          <input type="date" min={todayStr()} value={v.date} onChange={(e) => e.target.value && set('date', e.target.value)} aria-label="Ngày đi" />
        </label>
        <div className="c-round">
          <span className="c-loc-label">Khứ hồi</span>
          <button
            type="button"
            role="switch"
            aria-checked={round}
            aria-label="Khứ hồi"
            className={'c-switch' + (round ? ' on' : '')}
            onClick={() => setRound((r) => !r)}
          >
            <i />
          </button>
        </div>
        <label className="c-pax-sel">
          <span className="c-loc-label">Số khách</span>
          <select value={v.passengers} onChange={(e) => set('passengers', Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} khách
              </option>
            ))}
          </select>
        </label>
      </div>
      {round && (
        <label className="c-datebox c-return">
          <span className="c-loc-label">Ngày về</span>
          <b>{dateMomo(v.return_date || addDays(v.date, 2))}</b>
          <input type="date" min={v.date} value={v.return_date || addDays(v.date, 2)} onChange={(e) => e.target.value && set('return_date', e.target.value)} aria-label="Ngày về" />
        </label>
      )}

      <button className="btn primary block c-search-go" type="submit">
        Tìm chuyến
      </button>
      {!compact && (
        <ul className="c-trust">
          <li><Icon name="headset" size={16} /> Hỗ trợ 24/7</li>
          <li><Icon name="bus" size={16} /> 18 bến toàn quốc</li>
          <li><Icon name="shield" size={16} /> Mua trước trả sau</li>
        </ul>
      )}
      <datalist id="c-cities">
        {cities.map((c) => (
          <option key={c.city} value={c.city} />
        ))}
      </datalist>
      {err && <div className="alert error">{err}</div>}
    </form>
  );
}

