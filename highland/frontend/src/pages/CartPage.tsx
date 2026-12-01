import PageSkeleton from '../components/PageSkeleton';
import EmptyState from '../components/EmptyState';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError, errorMessage, newIdempotencyKey } from '../api/client';
import type { Address, Cart, CartItem, Issue, RecentLocation, Voucher } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import MapView, { type MapLine, type MapMarker } from '../components/MapView';
import StorePicker from '../components/StorePicker';
import PromoSuggestionBox from '../components/PromoSuggestions';
import ScheduleChooser from '../components/ScheduleChooser';
import PointsRedeem from '../components/PointsRedeem';
import { haversineKm } from '../geo';
import AddressPicker, { type PickedAddress } from '../components/AddressPicker';
import { formatVnd, optionSummary } from '../format';

const CUSTOMER_KEY = 'hl_customer';
const NOTE_MAX = 255;

/** Thử lại tối đa 2 lần khi backend báo xung đột ghi đồng thời (an toàn vì đã có Idempotency-Key). */
async function retryConflict<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i < 2 && e instanceof ApiError && e.code === 'CONCURRENT_MODIFICATION') {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      throw e;
    }
  }
}

export default function CartPage() {
  const { cart, mutate, setFulfillment, startNewCart, refresh, loading } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const savedCustomer = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? '{}') as { name?: string; phone?: string };
  const [name, setName] = useState(savedCustomer.name ?? '');
  const [phone, setPhone] = useState(savedCustomer.phone ?? '');
  const [orderNote, setOrderNote] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [picked, setPicked] = useState<PickedAddress | null>(null);
  const [saveLabel, setSaveLabel] = useState('');
  const [driverNote, setDriverNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<RecentLocation[]>([]);
  const [scheduledAt, setScheduledAt] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [pointsError, setPointsError] = useState<string | null>(null);
  const [reorderIssues, setReorderIssues] = useState<Issue[]>((location.state as { reorderIssues?: Issue[] } | null)?.reorderIssues ?? []);
  const attempt = useRef<{ body: string; key: string } | null>(null);
  const autoAddress = useRef(false);
  // Gửi địa chỉ lần lượt (request sau chờ request trước xong) để thứ tự trên server đúng thứ tự khách chọn.
  const addressQueue = useRef<Promise<unknown>>(Promise.resolve());
  const addressSeq = useRef(0);

  // Người dùng đã đăng nhập: điền sẵn thông tin, nạp sổ địa chỉ và ví voucher.
  useEffect(() => {
    if (!user) {
      setAddresses([]);
      setVouchers([]);
      return;
    }
    setName((n) => n || user.name);
    setPhone((p) => p || user.phone);
    api.addresses().then(setAddresses).catch(() => setAddresses([]));
    api.vouchers().then(setVouchers).catch(() => setVouchers([]));
    api.recentLocations(5).then(setRecent).catch(() => setRecent([]));
  }, [user]);

  // Giỏ trả scheduled_at thì theo giỏ; chưa trả thì giữ giá trị vừa chọn.
  const cartScheduled = cart?.scheduled_at;
  useEffect(() => {
    if (cartScheduled !== undefined) setScheduledAt(cartScheduled);
  }, [cartScheduled]);

  // Luôn lấy giỏ mới nhất khi mở trang: giá, tình trạng món và cửa hàng có thể đã đổi từ phía backend.
  const cartId = cart?.id;
  useEffect(() => {
    if (cartId) refresh().catch((e) => setError(errorMessage(e)));
    // Chỉ chạy khi đổi giỏ, không chạy lại mỗi lần refresh đổi tham chiếu.
  }, [cartId]);

  // Giao hàng mà chưa có địa chỉ: tự dùng địa chỉ mặc định trong sổ (một lần).
  const needsAddress = cart?.fulfillment_type === 'DELIVERY' && !cart.delivery_address;
  useEffect(() => {
    if (!needsAddress || autoAddress.current) return;
    const def = addresses.find((a) => a.is_default);
    if (!def) return;
    autoAddress.current = true;
    void useSaved(def, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAddress, addresses]);

  if (loading || !cart) return <PageSkeleton label="Đang tải giỏ hàng" />;

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    }
  }

  const changeQty = (item: CartItem, qty: number) =>
    run(() =>
      mutate((id) => (qty <= 0 ? api.removeItem(id, item.id) : api.updateItem(id, item.id, { quantity: qty }))),
    );

  async function sendAddress(line: string, lat: number, lng: number, note?: string, rn?: string | null, rp?: string | null) {
    const seq = ++addressSeq.current;
    const job = addressQueue.current
      .catch(() => undefined)
      .then(() => {
        // Đã có lựa chọn mới hơn trong hàng đợi: bỏ request cũ, chỉ gửi lựa chọn mới nhất.
        if (seq !== addressSeq.current) return true;
        return run(() =>
          mutate((id) =>
            api.updateCart(id, { delivery_address: { address_line: line.trim(), latitude: lat, longitude: lng, note: note || undefined, receiver_name: rn || name.trim() || undefined, receiver_phone: rp || phone.trim() || undefined } }),
          ),
        );
      });
    addressQueue.current = job;
    return job;
  }

  /** auto = true khi app tự điền địa chỉ mặc định; khách tự chọn thì tắt việc tự điền về sau. */
  async function useSaved(a: Address, auto = false) {
    if (!auto) autoAddress.current = true;
    if (a.receiver_name) setName((n) => n || a.receiver_name!);
    if (a.receiver_phone) setPhone((p) => p || a.receiver_phone!);
    await sendAddress(a.address_line, a.latitude, a.longitude, a.note ?? undefined, a.receiver_name, a.receiver_phone);
  }

  async function confirmPicked() {
    if (!picked) return setError('Vui lòng chọn địa chỉ trên bản đồ hoặc từ kết quả tìm kiếm.');
    autoAddress.current = true;
    const ok = await sendAddress(picked.address_line, picked.latitude, picked.longitude, driverNote.trim());
    if (!ok) return;
    if (user && saveLabel.trim()) {
      try {
        await api.createAddress({ label: saveLabel.trim(), ...picked, note: driverNote.trim() || undefined, receiver_name: name || undefined, receiver_phone: phone || undefined });
        setAddresses(await api.addresses());
      } catch (e) {
        setError(errorMessage(e));
      }
    }
    setShowPicker(false);
    setPicked(null);
    setSaveLabel('');
  }

  async function applyCode(code: string) {
    setPromoError(null);
    try {
      const next = await mutate((id) => api.applyPromo(id, code));
      // Backend cũ trả 200 kèm promotion.applied=false: coi như lỗi và hiển thị thông báo.
      if (next.promotion && !next.promotion.applied) setPromoError(next.promotion.message ?? 'Mã ưu đãi chưa đủ điều kiện.');
      else setPromoCode('');
    } catch (e) {
      setPromoError(errorMessage(e));
    }
  }

  async function changeSchedule(iso: string | null) {
    setScheduleError(null);
    try {
      const next = await mutate((id) => api.updateCart(id, { scheduled_at: iso }));
      setScheduledAt(next.scheduled_at !== undefined ? next.scheduled_at : iso);
    } catch (e) {
      setScheduleError(errorMessage(e));
    }
  }

  async function changePoints(points: number) {
    setPointsError(null);
    try {
      await mutate((id) => api.updateCart(id, { points_to_use: points }));
    } catch (e) {
      setPointsError(errorMessage(e));
    }
  }

  async function placeOrder() {
    if (!cart) return;
    setError(null);
    if (!name.trim() || !/^(0|\+84)[0-9]{9,10}$/.test(phone.trim())) {
      setError('Vui lòng nhập tên và số điện thoại hợp lệ.');
      return;
    }
    const body = {
      cart_id: cart.id,
      customer: { name: name.trim(), phone: phone.trim() },
      expected_total: cart.pricing.total,
      note: orderNote.trim().slice(0, NOTE_MAX) || undefined,
      ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
    };
    // Gửi lại cùng nội dung (VD sau lỗi mạng) dùng lại Idempotency-Key để không tạo đơn trùng.
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized) {
      attempt.current = { body: serialized, key: newIdempotencyKey('web-order') };
    }
    setBusy(true);
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify(body.customer));
      const key = attempt.current.key;
      const order = await retryConflict(() => api.createOrder(body, key));
      const payKey = newIdempotencyKey('web-pay');
      const payment = await retryConflict(() => api.createPayment(order.id, payKey));
      await startNewCart();
      navigate(`/thanh-toan/${payment.id}?token=${encodeURIComponent(payment.checkout_token ?? '')}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PRICE_CHANGED') {
        setError('Giá vừa thay đổi. Vui lòng kiểm tra lại tổng tiền rồi đặt lại.');
        await mutate((id) => api.getCart(id));
      } else if (e instanceof ApiError && e.code === 'CART_NOT_READY') {
        setError(e.message);
        await mutate((id) => api.getCart(id));
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  const isDelivery = cart.fulfillment_type === 'DELIVERY';
  const skipped = new Set(reorderIssues.map((i) => i.message));
  const blockingIssues = cart.issues.filter((i) => i.code !== 'EMPTY_CART' && !skipped.has(i.message));
  const usableVouchers = vouchers.filter((v) => v.usable && (!v.status || v.status === 'ACTIVE'));
  const shipDiscount = cart.pricing.delivery_fee_discount ?? 0;
  const currentAddr = cart.delivery_address;

  return (
    <div className={'checkout' + (cart.items.length === 0 ? ' checkout-empty' : '')}>
      <section className="panel">
        <h1>Giỏ hàng</h1>
        {reorderIssues.length > 0 && (
          <div className="alert" role="status" data-testid="reorder-issues">
            <strong>Một số món trong đơn cũ chưa thêm được vào giỏ:</strong>
            <ul>
              {reorderIssues.map((i, idx) => (
                <li key={idx}>{i.message}</li>
              ))}
            </ul>
            <button className="link" onClick={() => setReorderIssues([])}>Đã hiểu</button>
          </div>
        )}
        {cart.items.length === 0 ? (
          <EmptyState icon="cart" title="Giỏ hàng đang trống" hint="Chọn vài món yêu thích để bắt đầu đơn hàng." action={<Link className="btn primary" to="/">Xem thực đơn</Link>} />
        ) : (
          <ul className="cart-list">
            {cart.items.map((item) => (
              <li key={item.id} className={item.valid ? '' : 'invalid'}>
                <div>
                  <strong>{item.product_name}</strong> <span className="muted">· {item.size_label ?? item.size}</span>
                  <div className="muted small">{optionSummary(item.options)}</div>
                  {item.note && <div className="muted small">Ghi chú: {item.note}</div>}
                  {!item.valid && <div className="small error-text">Món này hiện không đặt được.</div>}
                </div>
                <div className="cart-line-right">
                  <div className="qty small-qty">
                    <button onClick={() => changeQty(item, item.quantity - 1)} aria-label="Giảm">
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => changeQty(item, item.quantity + 1)} aria-label="Tăng">
                      +
                    </button>
                  </div>
                  <strong>{formatVnd(item.line_total)}</strong>
                  <button className="link danger" onClick={() => changeQty(item, 0)}>
                    Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Nhận hàng</h2>
        <p className="muted">
          Cửa hàng: <strong>{cart.store?.name ?? 'chưa chọn'}</strong>
          {cart.store && !cart.store.is_open_now && <span className="tag sold-out">Đang đóng cửa</span>}
        </p>
        <div className="segmented">
          <button className={!isDelivery ? 'active' : ''} onClick={() => run(() => setFulfillment('PICKUP'))}>
            Tự đến lấy
          </button>
          <button className={isDelivery ? 'active' : ''} onClick={() => run(() => setFulfillment('DELIVERY'))}>
            Giao hàng
          </button>
        </div>

        {!isDelivery && <StorePicker />}

        {isDelivery && (
          <div className="address">
            {user && recent.length > 0 && (
              <div className="saved-addresses recent-locations" data-testid="recent-locations">
                <h3>Địa điểm đặt gần đây</h3>
                {recent.map((r, idx) => {
                  const active = currentAddr?.address_line === r.address_line;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={'address-option' + (active ? ' active' : '')}
                      data-testid="recent-location"
                      onClick={() => sendAddress(r.address_line, r.latitude, r.longitude, undefined, r.receiver_name, r.receiver_phone)}
                    >
                      <span className="small">{r.address_line}</span>
                      {r.receiver_name && <span className="small muted">{r.receiver_name}{r.receiver_phone ? ' · ' + r.receiver_phone : ''}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {user && addresses.length > 0 && (
              <div className="saved-addresses" data-testid="saved-addresses">
                <h3>Địa chỉ đã lưu</h3>
                {addresses.map((a) => {
                  const active = currentAddr?.address_line === a.address_line;
                  return (
                    <button key={a.id} type="button" className={'address-option' + (active ? ' active' : '')} onClick={() => useSaved(a)}>
                      <strong>{a.label}{a.is_default ? ' · Mặc định' : ''}</strong>
                      <span className="small">{a.address_line}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {currentAddr && (
              <p className="small selected-address" data-testid="current-address">
                <strong>Giao tới:</strong> {currentAddr.address_line}
              </p>
            )}
            {!showPicker ? (
              <button className="btn small" onClick={() => { autoAddress.current = true; setShowPicker(true); }}>
                {currentAddr ? 'Đổi sang địa chỉ khác' : 'Chọn địa chỉ giao hàng'}
              </button>
            ) : (
              <div className="picker-box">
                <AddressPicker value={picked} onChange={setPicked} />
                <label className="field">
                  <span>Ghi chú cho tài xế</span>
                  <input value={driverNote} onChange={(e) => setDriverNote(e.target.value)} maxLength={300} />
                </label>
                {user && (
                  <label className="field">
                    <span>Lưu vào sổ địa chỉ với tên (bỏ trống nếu không lưu)</span>
                    <input value={saveLabel} onChange={(e) => setSaveLabel(e.target.value)} maxLength={50} placeholder="VD: Nhà" />
                  </label>
                )}
                <div className="row">
                  <button className="btn primary small" onClick={confirmPicked}>Dùng địa chỉ này</button>
                  <button className="btn small" onClick={() => setShowPicker(false)}>Đóng</button>
                </div>
              </div>
            )}
            {currentAddr && cart.store && <DeliveryRoute cart={cart} />}
          </div>
        )}

        <ScheduleChooser value={scheduledAt} error={scheduleError} onChange={changeSchedule} />

        <h2>Thông tin người nhận</h2>
        {!user && (
          <p className="muted small">
            Đặt hàng không cần tài khoản. <Link to="/dang-nhap?next=/gio-hang">Đăng nhập</Link> để dùng sổ địa chỉ và voucher.
          </p>
        )}
        <div className="row wrap">
          <label className="field">
            <span>Họ tên</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </label>
          <label className="field">
            <span>Số điện thoại</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" inputMode="tel" />
          </label>
        </div>
        <label className="field">
          <span>Ghi chú đơn hàng</span>
          <input value={orderNote} onChange={(e) => setOrderNote(e.target.value)} maxLength={NOTE_MAX} data-testid="order-note" />
          <span className="muted small char-count" data-testid="note-count">{orderNote.length}/{NOTE_MAX}</span>
        </label>
      </section>

      <aside className="panel summary">
        <h2>Tổng cộng</h2>
        <dl>
          <dt>Tạm tính</dt>
          <dd>{formatVnd(cart.pricing.subtotal)}</dd>
          <dt>Phí giao hàng</dt>
          <dd>{formatVnd(cart.pricing.delivery_fee)}</dd>
          {shipDiscount > 0 && (
            <>
              <dt>Ưu đãi phí ship (hạng thành viên)</dt>
              <dd className="discount">−{formatVnd(shipDiscount)}</dd>
            </>
          )}
          {cart.pricing.discount > 0 && (
            <>
              <dt>Ưu đãi ({cart.promotion?.code})</dt>
              <dd className="discount">−{formatVnd(cart.pricing.discount)}</dd>
            </>
          )}
          {(cart.pricing.points_discount ?? 0) > 0 && (
            <>
              <dt>Dùng điểm</dt>
              <dd className="discount" data-testid="points-line">−{formatVnd(cart.pricing.points_discount)}</dd>
            </>
          )}
          <dt className="total">Thanh toán</dt>
          <dd className="total">{formatVnd(cart.pricing.total)}</dd>
        </dl>
        <PromoSuggestionBox cart={cart} onApply={(c) => void applyCode(c)} />
        <div className="promo-input">
          {cart.promotion?.applied !== false && cart.promotion ? (
            <div className="promo-applied">
              <span>
                Mã <strong>{cart.promotion.code}</strong> đã được áp dụng
              </span>
              <button className="link" onClick={() => run(() => mutate((id) => api.removePromo(id)))}>
                Bỏ mã
              </button>
            </div>
          ) : (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (promoCode.trim()) void applyCode(promoCode.trim());
              }}
            >
              <input
                aria-label="Mã ưu đãi"
                placeholder="Nhập mã ưu đãi"
                value={promoCode}
                maxLength={32}
                onChange={(e) => setPromoCode(e.target.value)}
              />
              <button className="btn">Áp dụng</button>
            </form>
          )}
          {promoError && (
            <div className="alert error" role="alert" data-testid="promo-error">
              {promoError}
            </div>
          )}
          {!cart.promotion && usableVouchers.length > 0 && (
            <div className="wallet-pick" data-testid="wallet-pick">
              <span className="small muted">Voucher của bạn:</span>
              <div className="chips">
                {usableVouchers.map((v) => (
                  <button key={v.code} type="button" className="chip" onClick={() => applyCode(v.code)}>
                    {v.code}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Link className="small" to="/khuyen-mai">Xem các khuyến mãi</Link>
        </div>
        {user && <PointsRedeem cart={cart} error={pointsError} onApply={changePoints} />}
        {blockingIssues.length > 0 && (
          <ul className="issues">
            {blockingIssues.map((i, idx) => (
              <li key={idx}>{i.message}</li>
            ))}
          </ul>
        )}
        {error && <div className="alert error">{error}</div>}
        <button className="btn primary block" disabled={!cart.ready_to_checkout || busy} onClick={placeOrder}>
          {busy ? 'Đang đặt…' : 'Đặt hàng & thanh toán'}
        </button>
        <p className="muted small">Giá do hệ thống tính lại khi đặt. Thanh toán là giả lập, không trừ tiền thật.</p>
      </aside>
    </div>
  );
}

/** Bản đồ đường đi thật từ quán tới địa chỉ giao, kèm km, phút và phí. */
function DeliveryRoute({ cart }: { cart: Cart }) {
  const { stores } = useCart();
  const addr = cart.delivery_address!;
  const store = stores.find((s) => s.id === cart.store?.id);
  const d = cart.delivery;
  const route = d?.route && d.route.length > 1 ? d.route : null;
  const from: [number, number] | null = store ? [store.latitude, store.longitude] : null;
  const to: [number, number] = [addr.latitude, addr.longitude];
  // shortcut: haversine chỉ để hiển thị khi API không trả distance_km.
  const km = d?.distance_km ?? (from ? Math.round(haversineKm(from, to) * 10) / 10 : null);
  const markers: MapMarker[] = [
    ...(from ? [{ id: 'store', kind: 'store' as const, lat: from[0], lng: from[1], label: cart.store?.name }] : []),
    { id: 'dropoff', kind: 'dropoff' as const, lat: to[0], lng: to[1], label: addr.address_line },
  ];
  const lines: MapLine[] = route
    ? [{ id: 'route', points: route, color: '#be2631' }]
    : from
      ? [{ id: 'route', points: [from, to], dashed: true, color: '#be2631' }]
      : [];
  return (
    <div className="route-box" data-testid="delivery-route">
      <MapView className="map-mini" markers={markers} lines={lines} fitKey={`${cart.store?.id}-${to[0]}-${to[1]}-${route?.length ?? 0}`} testId="delivery-map" />
      <div className="route-stats">
        <div>
          <span className="muted small">Quãng đường</span>
          <b data-testid="route-km">{km != null ? `${km} km` : '—'}</b>
        </div>
        <div>
          <span className="muted small">Thời gian</span>
          <b data-testid="route-min">{d?.duration_minutes != null ? `${Math.round(d.duration_minutes)} phút` : '—'}</b>
        </div>
        <div>
          <span className="muted small">Phí giao</span>
          <b data-testid="route-fee">{formatVnd(cart.pricing.delivery_fee)}</b>
        </div>
      </div>
      {d && (
        <p className="muted small">
          {km != null && <>Khoảng cách: {km} km · </>}{d.route_source === 'FALLBACK' && 'ước tính gần đúng · '}giao tối đa {d.max_distance_km} km
          {!d.deliverable && <span className="error-text"> · địa chỉ này ngoài phạm vi giao</span>}
        </p>
      )}
    </div>
  );
}