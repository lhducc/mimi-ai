import PageSkeleton from '../components/PageSkeleton';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage, newIdempotencyKey } from '../api/client';
import type { Order, OrderStatus, Review, Tracking } from '../api/types';
import { useOrderAgain } from '../cart/useOrderAgain';
import MapView, { type MapLine, type MapMarker } from '../components/MapView';
import ReviewForm from '../components/ReviewForm';
import ShipperCard from '../components/ShipperCard';
import Stars from '../components/Stars';
import { DELIVERY_LABEL, formatTime, formatVnd, optionSummary, paymentStatusLabel } from '../format';

const PICKUP_STEPS: OrderStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'COMPLETED'];
const DELIVERY_STEPS: OrderStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERING', 'COMPLETED'];
const STEP_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang pha chế',
  READY_FOR_PICKUP: 'Sẵn sàng',
  DELIVERING: 'Đang giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};
const FINAL: OrderStatus[] = ['COMPLETED', 'CANCELLED'];

export default function OrderPage() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const { orderAgain, message: againMessage, busy: againBusy } = useOrderAgain();
  const [order, setOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.order(orderId).then(setOrder).catch((e) => setError(errorMessage(e))), [orderId]);
  const isDelivery = order?.fulfillment_type === 'DELIVERY';
  const status = order?.status;
  const final = status ? FINAL.includes(status) : false;

  useEffect(() => {
    void load();
  }, [load]);

  // Theo dõi trạng thái đơn cho tới khi kết thúc.
  useEffect(() => {
    if (!order || final) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [order, final, load]);

  // Theo dõi shipper: gọi /tracking mỗi 3 giây cho đơn giao hàng đang chạy (và một lần khi đã xong).
  const loadTracking = useCallback(() => api.tracking(orderId).then(setTracking).catch(() => undefined), [orderId]);
  useEffect(() => {
    if (!isDelivery || status === 'PENDING_PAYMENT') return;
    void loadTracking();
    if (final) return;
    const t = setInterval(loadTracking, 3000);
    return () => clearInterval(t);
  }, [isDelivery, status, final, loadTracking]);

  async function pay() {
    setBusy(true);
    try {
      const p = await api.createPayment(orderId, newIdempotencyKey('web-pay'));
      navigate(`/thanh-toan/${p.id}?token=${encodeURIComponent(p.checkout_token ?? '')}`);
    } catch (e) {
      setError(errorMessage(e));
      void load();
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!confirm('Hủy đơn hàng này?')) return;
    setBusy(true);
    try {
      setOrder(await api.cancelOrder(orderId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const delivery = tracking?.delivery ?? order?.delivery ?? null;
  const shipperPos = tracking?.shipper_location
    ? ([tracking.shipper_location.latitude, tracking.shipper_location.longitude] as [number, number])
    : delivery?.shipper?.latitude != null && delivery.shipper.longitude != null
      ? ([delivery.shipper.latitude, delivery.shipper.longitude] as [number, number])
      : null;
  const pickedUp = delivery?.status === 'PICKED_UP';

  const markers: MapMarker[] = useMemo(() => {
    if (!delivery) return [];
    const list: MapMarker[] = [
      { id: 'store', kind: 'store', lat: delivery.pickup.latitude, lng: delivery.pickup.longitude, label: delivery.pickup.store_name },
      { id: 'dropoff', kind: 'dropoff', lat: delivery.dropoff.latitude, lng: delivery.dropoff.longitude, label: delivery.dropoff.address_line },
    ];
    if (shipperPos && delivery.status !== 'DELIVERED' && delivery.status !== 'FAILED') {
      list.push({ id: 'shipper', kind: 'shipper', lat: shipperPos[0], lng: shipperPos[1], label: delivery.shipper?.name ?? 'Tài xế' });
    }
    return list;
  }, [delivery, shipperPos?.[0], shipperPos?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const route = tracking?.route && tracking.route.length > 1 ? tracking.route : null;
  const lines: MapLine[] = useMemo(() => {
    if (!delivery) return [];
    const dest: [number, number] = [delivery.dropoff.latitude, delivery.dropoff.longitude];
    // Có đường đi thật: vẽ đúng theo phố, phần shipper đã đi màu xanh, phần còn lại màu đỏ.
    if (route) {
      if (!shipperPos || !pickedUp) return [{ id: 'route', points: route, color: '#be2631' }];
      let best = 0;
      let bestD = Infinity;
      route.forEach((p, i) => {
        const d = (p[0] - shipperPos[0]) ** 2 + (p[1] - shipperPos[1]) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      });
      const done = [...route.slice(0, best + 1), shipperPos];
      const rest = [shipperPos, ...route.slice(best + 1)];
      return [
        { id: 'route', points: rest, color: '#be2631' },
        { id: 'done', points: done, color: '#2f7d4f' },
      ];
    }
    // Backend chưa trả route: dự phòng đường thẳng nét đứt.
    const from: [number, number] = pickedUp && shipperPos ? shipperPos : [delivery.pickup.latitude, delivery.pickup.longitude];
    return [{ id: 'route', points: [from, dest], dashed: true, color: '#be2631' }];
  }, [delivery, route, pickedUp, shipperPos?.[0], shipperPos?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  // ETA luôn lấy từ API (tracking.eta_minutes, rồi delivery.eta_minutes), không tự tính ở client.
  const etaMinutes = tracking?.eta_minutes ?? delivery?.eta_minutes ?? null;
  if (!order) return error ? <div className="alert error">{error}</div> : <PageSkeleton label="Đang tải đơn hàng" />;

  const steps = isDelivery ? DELIVERY_STEPS : PICKUP_STEPS;
  const currentIndex = steps.indexOf(order.status);
  const shownReview = review ?? order.review ?? null;
  const events = tracking?.events?.length
    ? tracking.events
    : order.status_history.map((h) => ({ status: h.status, label: h.status_label + (h.note ? ` · ${h.note}` : ''), at: h.at }));

  return (
    <div className="order">
      <section className="panel">
        <div className="order-head">
          <div>
            <h1>Đơn {order.code}</h1>
            <p className="muted small">Đặt lúc {formatTime(order.created_at)}</p>
            {order.scheduled_at && (
              <p className="scheduled-line" data-testid="order-scheduled">
                <span className="tag scheduled">Hẹn giờ</span> Nhận lúc <strong>{formatTime(order.scheduled_at)}</strong>
              </p>
            )}
          </div>
          <div className="right">
            <span className={`status status-${order.status.toLowerCase()}`} data-testid="order-status">
              {order.status_label}
            </span>
            <div className="small muted">Thanh toán: {paymentStatusLabel[order.payment_status]}</div>
          </div>
        </div>

        {order.status === 'CANCELLED' ? (
          <div className="alert">
            Đơn đã hủy. {order.status_history.at(-1)?.note}
            {order.payment_status === 'REFUND_PENDING' && ' Khoản thanh toán sẽ được hoàn (sandbox không giả lập hoàn tiền).'}
          </div>
        ) : (
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={s} className={i < currentIndex ? 'done' : i === currentIndex ? 'current' : ''}>
                {STEP_LABEL[s]}
              </li>
            ))}
          </ol>
        )}

        {order.payment_status === 'FAILED' && order.allowed_actions.includes('PAY') && (
          <div className="alert error">
            Thanh toán thất bại{order.latest_payment?.failure_reason ? `: ${order.latest_payment.failure_reason}` : ''}.
            Bạn có thể thử lại trước {formatTime(order.payment_expires_at)}.
          </div>
        )}

        {delivery && order.status !== 'PENDING_PAYMENT' && order.status !== 'CANCELLED' && (
          <div className="tracking" data-testid="tracking">
            <div className="tracking-status" data-testid="delivery-status">
              {DELIVERY_LABEL[delivery.status] ?? delivery.status}
              {delivery.status === 'FAILED' && delivery.failure_reason ? `: ${delivery.failure_reason}` : ''}
            </div>
            {delivery.shipper ? (
              <ShipperCard
                shipper={delivery.shipper}
                etaMinutes={pickedUp ? etaMinutes : null}
                statusText={DELIVERY_LABEL[delivery.status]}
              />
            ) : (
              <p className="muted small">Hệ thống đang tìm tài xế phù hợp cho đơn của bạn…</p>
            )}
            <MapView
              className="map-tracking"
              markers={markers}
              lines={lines}
              fitKey={`${order.id}-${delivery.status}-${delivery.shipper?.id ?? 'none'}`}
              testId="tracking-map"
            />
            <p className="small muted">
              <span data-testid="tracking-info">
                Quãng đường {delivery.distance_km ?? order.delivery_distance_km ?? '—'} km
                {etaMinutes != null && pickedUp ? ` · dự kiến ${etaMinutes} phút nữa` : ''}
              </span>
            </p>
          </div>
        )}

        <div className="row wrap-row">
          {order.allowed_actions.includes('PAY') && (
            <button className="btn primary" disabled={busy} onClick={pay}>
              {order.payment_status === 'FAILED' ? 'Thử thanh toán lại' : 'Thanh toán'}
            </button>
          )}
          {order.allowed_actions.includes('CANCEL') && (
            <button className="btn" disabled={busy} onClick={cancel}>
              Hủy đơn
            </button>
          )}
          <button className="btn" disabled={againBusy} onClick={() => orderAgain(order)}>
            Đặt lại đơn này
          </button>
          <Link className="btn" to="/">
            Đặt thêm
          </Link>
        </div>
        {error && <div className="alert error">{error}</div>}
        {againMessage && <div className="alert error">{againMessage}</div>}
      </section>

      <section className="panel">
        <h2>Chi tiết</h2>
        <ul className="cart-list">
          {order.items.map((i, idx) => (
            <li key={idx}>
              <div>
                <strong>
                  {i.quantity} × {i.product_name}
                </strong>{' '}
                <span className="muted">· {i.size_label}</span>
                <div className="muted small">{optionSummary(i.options)}</div>
              </div>
              <strong>{formatVnd(i.line_total)}</strong>
            </li>
          ))}
        </ul>
        <dl>
          <dt>Tạm tính</dt>
          <dd>{formatVnd(order.pricing.subtotal)}</dd>
          <dt>Phí giao hàng</dt>
          <dd>{formatVnd(order.pricing.delivery_fee)}</dd>
          {(order.pricing.delivery_fee_discount ?? 0) > 0 && (
            <>
              <dt>Ưu đãi hạng thành viên</dt>
              <dd className="discount">−{formatVnd(order.pricing.delivery_fee_discount)}</dd>
            </>
          )}
          {order.pricing.discount > 0 && (
            <>
              <dt>Ưu đãi ({order.promo_code})</dt>
              <dd className="discount">−{formatVnd(order.pricing.discount)}</dd>
            </>
          )}
          {(order.pricing.points_discount ?? 0) > 0 && (
            <>
              <dt>Dùng điểm</dt>
              <dd className="discount">−{formatVnd(order.pricing.points_discount)}</dd>
            </>
          )}
          <dt className="total">Tổng</dt>
          <dd className="total">{formatVnd(order.pricing.total)}</dd>
        </dl>
        <p className="small">
          {order.fulfillment_type === 'DELIVERY'
            ? `Giao tới: ${order.delivery_address?.address_line} (${order.delivery_distance_km} km)`
            : `Tự đến lấy tại: ${order.store.name}, ${order.store.address}`}
          <br />
          Khách: {order.customer.name} · {order.customer.phone}
          {order.note && <><br />Ghi chú: {order.note}</>}
        </p>
        <h3>Tiến trình đơn</h3>
        <ul className="timeline" data-testid="timeline">
          {events.map((h, idx) => (
            <li key={idx}>
              <span className="muted small">{formatTime(h.at)}</span> {h.label}
            </li>
          ))}
        </ul>
      </section>

      {order.status === 'COMPLETED' && !shownReview && <ReviewForm order={order} onDone={setReview} />}
      {shownReview && (
        <section className="panel" data-testid="review-done">
          <h2>Đánh giá của bạn</h2>
          <Stars value={shownReview.stars} label="Đồ uống" />
          {shownReview.comment && <p>{shownReview.comment}</p>}
          {shownReview.shipper_stars != null && (
            <>
              <p className="small muted">Tài xế</p>
              <Stars value={shownReview.shipper_stars} label="Tài xế" />
              {shownReview.shipper_comment && <p>{shownReview.shipper_comment}</p>}
            </>
          )}
          <p className="small muted">Cảm ơn bạn đã đánh giá!</p>
        </section>
      )}
    </div>
  );
}
