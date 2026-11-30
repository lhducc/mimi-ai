import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Forbidden from '../shared/Forbidden';
import { redirectToLogin } from '../shared/session';
import { api, ApiError, getToken, setToken, setUnauthorizedHandler, type ProductRow, type Scope, type StoreMe, type StoreOrder, type User } from './api';
import { alertNewOrder, hhmm, money, unlockAudio, waitText } from './format';

const POLL_MS = 4000;
const MUTE_KEY = 'store.mute';
const REASONS = ['Hết món', 'Quá tải', 'Sắp đóng cửa', 'Lý do khác'] as const;

type Cols = Record<Scope, StoreOrder[]>;
const EMPTY: Cols = { new: [], preparing: [], ready: [] };

const COLUMNS: { scope: Scope; title: string; empty: string }[] = [
  { scope: 'new', title: 'Đơn mới', empty: 'Chưa có đơn mới' },
  { scope: 'preparing', title: 'Đang pha', empty: 'Không có đơn đang pha' },
  { scope: 'ready', title: 'Chờ lấy', empty: 'Không có đơn chờ lấy' },
];

function errText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'STORE_NOT_ON_DUTY') return 'Quán đang nghỉ. Bật "Đang trực" để xử lý đơn.';
    if (e.code === 'ORDER_INVALID_STATE') return 'Đơn đã đổi trạng thái, đang làm mới danh sách.';
    if (e.code === 'ORDER_NOT_IN_THIS_STORE') return 'Đơn này không thuộc quán của bạn.';
    return e.message;
  }
  return e instanceof Error ? e.message : 'Lỗi không xác định';
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [wrongRole, setWrongRole] = useState<User | null>(null);
  const [booting, setBooting] = useState(!!getToken());
  const [bootError, setBootError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    let alive = true;
    setBootError(null);
    api
      .authMe()
      .then((u) => alive && (u.role === 'STORE' ? setUser(u) : setWrongRole(u)))
      .catch((e) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 401) setToken(null);
        else setBootError(errText(e));
      })
      .finally(() => alive && setBooting(false));
    return () => {
      alive = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!booting && !user && !wrongRole && !bootError) redirectToLogin();
  }, [booting, user, wrongRole, bootError]);

  if (wrongRole) return <Forbidden area="quán" role={wrongRole.role} />;
  if (bootError)
    return (
      <div className="center-screen" data-testid="boot-error">
        <p>{bootError}</p>
        <button className="btn primary" onClick={() => { setBooting(true); setAttempt((n) => n + 1); }}>Thử lại</button>
      </div>
    );
  if (booting || !user) return <div className="center-screen">Đang tải…</div>;
  return <Board user={user} />;
}

function Board({ user }: { user: User }) {
  const [me, setMe] = useState<StoreMe | null>(null);
  const [cols, setCols] = useState<Cols>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ text: string; network: boolean } | null>(null);
  const [muted, setMuted] = useState(localStorage.getItem(MUTE_KEY) === '1');
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; err: boolean } | null>(null);
  const [rejecting, setRejecting] = useState<StoreOrder | null>(null);
  const [menu, setMenu] = useState(false);
  const now = useNow();
  const seen = useRef<Set<string> | null>(null);
  const mutedRef = useRef(muted);
  const inFlight = useRef(false);
  mutedRef.current = muted;

  const say = useCallback((text: string, err = false) => {
    setToast({ text, err });
    setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 4000);
  }, []);

  const tick = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const scopes: Scope[] = ['new', 'preparing', 'ready'];
      const [m, ...os] = await Promise.allSettled([api.me(), ...scopes.map((s) => api.orders(s))]);
      // Chỉ ghi đè phần nào tải được; lỗi mạng không bao giờ xóa đơn đang hiện.
      if (m.status === 'fulfilled') setMe(m.value);
      setCols((prev) => {
        const next = { ...prev };
        scopes.forEach((s, i) => {
          const r = os[i];
          if (r.status === 'fulfilled') next[s] = r.value;
        });
        return next;
      });
      const newest = os[0];
      if (newest.status === 'fulfilled') {
        if (seen.current === null) seen.current = new Set(newest.value.map((o) => o.id));
        else {
          const fresh = newest.value.filter((o) => !seen.current!.has(o.id));
          fresh.forEach((o) => seen.current!.add(o.id));
          if (fresh.length > 0 && !mutedRef.current) alertNewOrder();
        }
      }
      const failed = [m, ...os].find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (failed) {
        const e = failed.reason;
        if (e instanceof ApiError && e.status === 401) return;
        const missing = e instanceof ApiError && (e.status === 404 || e.status === 501);
        setError({
          text: missing ? 'Máy chủ chưa có API quán' : e instanceof ApiError && e.network ? 'Mất kết nối' : errText(e),
          network: !missing,
        });
      } else {
        setError(null);
        setLoaded(true);
      }
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void tick();
    const t = setInterval(() => void tick(), POLL_MS);
    return () => clearInterval(t);
  }, [tick]);

  async function act(order: StoreOrder, kind: 'accept' | 'ready') {
    setBusy(order.id);
    try {
      await (kind === 'accept' ? api.accept(order.id) : api.ready(order.id));
      say(kind === 'accept' ? `Đã nhận đơn ${order.code}` : `Đơn ${order.code} đã pha xong`);
    } catch (e) {
      say(errText(e), true);
    } finally {
      setBusy(null);
      void tick();
    }
  }

  async function reject(order: StoreOrder, reason: string) {
    setBusy(order.id);
    try {
      await api.reject(order.id, reason);
      setRejecting(null);
      say(`Đã từ chối đơn ${order.code}`);
    } catch (e) {
      say(errText(e), true);
    } finally {
      setBusy(null);
      void tick();
    }
  }

  async function toggleDuty() {
    if (!me) return;
    try {
      setMe(await api.setDuty(!me.on_duty));
    } catch (e) {
      say(errText(e), true);
    }
  }

  async function logout() {
    try {
      await api.logout();
    } catch {
      /* token có thể đã hết hạn */
    }
    setToken(null);
    window.location.assign('/dang-nhap');
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    if (!next) unlockAudio();
  }

  const today = me?.today;
  const todayCount = today ? today.new_orders + today.preparing + today.ready + today.completed : 0;

  return (
    <div className="quan" onPointerDown={unlockAudio}>
      <header className="bar">
        <div className="brand">
          <b data-testid="store-name">{me?.store.name ?? 'Quán'}</b>
          <small>{user.name}</small>
        </div>
        <div className="stats">
          <div data-testid="stat-orders"><small>Đơn hôm nay</small><b>{todayCount}</b></div>
          <div data-testid="stat-revenue"><small>Doanh thu</small><b>{money(today?.revenue)}</b></div>
        </div>
        <div className="tools">
          {error ? (
            <span className="net bad" data-testid="net-badge" role="status">● {error.text}</span>
          ) : (
            <span className="net ok" data-testid="net-badge" role="status">● {loaded ? 'Trực tuyến' : 'Đang kết nối'}</span>
          )}
          <button className="tool" onClick={() => setMenu(true)} data-testid="menu-soldout" aria-label="Báo hết món">⋯ Hết món</button>
          <button className="tool" onClick={toggleMute} data-testid="mute-toggle" aria-pressed={muted}>{muted ? '🔇 Đã tắt tiếng' : '🔔 Có tiếng'}</button>
          <button
            className={`duty ${me?.on_duty ? 'on' : ''}`}
            onClick={toggleDuty}
            disabled={!me}
            data-testid="duty-toggle"
            aria-pressed={!!me?.on_duty}
          >
            {me?.on_duty ? 'Đang trực' : 'Nghỉ'}
          </button>
          <button className="tool" onClick={logout} data-testid="logout">Đăng xuất</button>
        </div>
      </header>

      {me && !me.on_duty && (
        <div className="banner" data-testid="off-duty-banner">Quán đang nghỉ: đơn mới sẽ do hệ thống tự đẩy. Bật "Đang trực" để tự pha.</div>
      )}

      <main className="board">
        {COLUMNS.map((c) => (
          <section key={c.scope} className={`col col-${c.scope}`} data-testid={`col-${c.scope}`}>
            <h2>
              {c.title} <span className="count" data-testid={`count-${c.scope}`}>{cols[c.scope].length}</span>
            </h2>
            <div className="cards">
              {cols[c.scope].length === 0 && <p className="empty">{c.empty}</p>}
              {cols[c.scope].map((o) => (
                <OrderCard key={o.id} o={o} scope={c.scope} now={now} busy={busy === o.id}
                  onAccept={() => act(o, 'accept')} onReady={() => act(o, 'ready')} onReject={() => setRejecting(o)} />
              ))}
            </div>
          </section>
        ))}
      </main>

      {rejecting && <RejectModal order={rejecting} busy={busy === rejecting.id} say={say} onClose={() => setRejecting(null)} onSubmit={(r) => reject(rejecting, r)} />}
      {menu && <SoldOutModal say={say} onClose={() => setMenu(false)} />}
      {toast && <div className={`toast ${toast.err ? 'err' : ''}`} role="status" data-testid="toast">{toast.text}</div>}
    </div>
  );
}

function OrderCard({ o, scope, now, busy, onAccept, onReady, onReject }: {
  o: StoreOrder; scope: Scope; now: number; busy: boolean;
  onAccept: () => void; onReady: () => void; onReject: () => void;
}) {
  const wait = waitText(now - new Date(o.created_at).getTime());
  const late = now - new Date(o.created_at).getTime() > 10 * 60_000;
  return (
    <article className="order" data-testid="order-card" data-code={o.code}>
      <div className="top">
        <b className="code">{o.code}</b>
        <span className={`timer ${late ? 'late' : ''}`} data-testid="order-timer" title={`Đặt lúc ${hhmm(o.created_at)}`}>⏱ {wait}</span>
      </div>
      <div className="meta">
        <span className={`chip ${o.fulfillment_type === 'DELIVERY' ? 'delivery' : 'pickup'}`}>
          {o.fulfillment_type === 'DELIVERY' ? '🛵 Giao hàng' : '🥡 Tự lấy'}
        </span>
        <span>Đặt lúc {hhmm(o.created_at)}</span>
        <span className="cust">{o.customer?.name ?? 'Khách'}</span>
      </div>
      <ul className="lines">
        {(o.items ?? []).map((it, i) => (
          <li key={i}>
            <b className="qty">{it.quantity}×</b>
            <div>
              <span className="pname">{it.product_name}</span>
              {(it.size_label || it.size) && <span className="muted"> ({it.size_label ?? it.size})</span>}
              {it.options && it.options.length > 0 && <div className="opts">{it.options.map((x) => x.name).join(' · ')}</div>}
              {it.note && <div className="inote">📝 {it.note}</div>}
            </div>
          </li>
        ))}
      </ul>
      {o.note && <div className="onote">📝 {o.note}</div>}
      <div className="foot">
        <span className="total">{money(o.pricing?.total)}</span>
      </div>
      <div className="actions">
        {scope === 'new' && (
          <>
            <button className="btn primary" disabled={busy} onClick={onAccept}>Nhận đơn</button>
            <button className="btn danger" disabled={busy} onClick={onReject}>Từ chối</button>
          </>
        )}
        {scope === 'preparing' && (
          <>
            <button className="btn primary" disabled={busy} onClick={onReady}>Pha xong</button>
            <button className="btn danger" disabled={busy} onClick={onReject}>Từ chối</button>
          </>
        )}
        {scope === 'ready' && (
          <p className="await">
            {o.fulfillment_type === 'DELIVERY'
              ? o.delivery?.shipper ? `Shipper ${o.delivery.shipper.name} sẽ đến lấy` : 'Đang chờ shipper nhận'
              : 'Chờ khách đến lấy'}
          </p>
        )}
      </div>
    </article>
  );
}

function Modal({ title, onClose, children, testId }: { title: string; onClose: () => void; children: React.ReactNode; testId: string }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={title} data-testid={testId} onClick={(e) => e.stopPropagation()}>
        <div className="mhead">
          <h3>{title}</h3>
          <button className="tool" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function RejectModal({ order, busy, say, onClose, onSubmit }: {
  order: StoreOrder; busy: boolean; say: (t: string, err?: boolean) => void; onClose: () => void; onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Hết món');
  const [other, setOther] = useState('');
  const [gone, setGone] = useState<Set<string>>(new Set());
  const text = reason === 'Lý do khác' ? other.trim() : reason;
  const products = useMemo(() => {
    const m = new Map<string, string>();
    (order.items ?? []).forEach((it) => it.product_id && m.set(it.product_id, it.product_name));
    return [...m];
  }, [order]);

  async function soldOut(id: string, name: string) {
    try {
      await api.setAvailable(id, false);
      setGone((s) => new Set(s).add(id));
      say(`Đã báo hết "${name}"`);
    } catch (e) {
      say(errText(e), true);
    }
  }

  return (
    <Modal title={`Từ chối đơn ${order.code}`} onClose={onClose} testId="reject-modal">
      <div className="reasons" role="radiogroup" aria-label="Lý do từ chối">
        {REASONS.map((r) => (
          <button key={r} role="radio" aria-checked={reason === r} className={`reason ${reason === r ? 'sel' : ''}`} onClick={() => setReason(r)}>{r}</button>
        ))}
      </div>
      {reason === 'Lý do khác' && (
        <input className="field" placeholder="Nhập lý do (tối thiểu 3 ký tự)" value={other} onChange={(e) => setOther(e.target.value)} data-testid="reject-other" autoFocus />
      )}
      {reason === 'Hết món' && products.length > 0 && (
        <div className="soldout-box">
          <p className="muted">Báo hết món để khách không đặt tiếp (áp dụng cho mọi cửa hàng):</p>
          {products.map(([id, name]) => (
            <button key={id} className="btn ghost" disabled={gone.has(id)} onClick={() => soldOut(id, name)} data-testid="soldout-item">
              {gone.has(id) ? `Đã báo hết ${name}` : `Báo hết ${name}`}
            </button>
          ))}
        </div>
      )}
      <div className="mfoot">
        <button className="btn ghost" onClick={onClose}>Quay lại</button>
        <button className="btn danger solid" disabled={busy || text.length < 3} onClick={() => onSubmit(text)} data-testid="reject-confirm">Từ chối đơn</button>
      </div>
    </Modal>
  );
}

function SoldOutModal({ say, onClose }: { say: (t: string, err?: boolean) => void; onClose: () => void }) {
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    api.products().then(setRows).catch((e) => setErr(errText(e)));
  }, []);
  const shown = (rows ?? []).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 60);

  async function flip(p: ProductRow) {
    try {
      const r = await api.setAvailable(p.id, !p.available);
      setRows((rs) => rs?.map((x) => (x.id === p.id ? { ...x, available: r?.available ?? !p.available } : x)) ?? rs);
      say(p.available ? `Đã báo hết "${p.name}"` : `"${p.name}" đã bán lại`);
    } catch (e) {
      say(errText(e), true);
    }
  }

  return (
    <Modal title="Báo hết món" onClose={onClose} testId="soldout-modal">
      <p className="muted">Món dùng chung cho mọi cửa hàng: báo hết ở đây là tắt món ở tất cả cửa hàng.</p>
      <input className="field" placeholder="Tìm món…" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p className="err-text">{err}</p>}
      {!rows && !err && <p className="muted">Đang tải…</p>}
      <ul className="plist">
        {shown.map((p) => (
          <li key={p.id}>
            <span className={p.available ? '' : 'off'}>{p.name}</span>
            <button className={`btn ${p.available ? 'danger' : 'primary'} sm`} onClick={() => flip(p)}>{p.available ? 'Báo hết' : 'Bán lại'}</button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
