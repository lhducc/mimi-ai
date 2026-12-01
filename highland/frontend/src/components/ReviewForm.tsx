import { useState } from 'react';
import { api, errorMessage } from '../api/client';
import type { Order, Review } from '../api/types';
import Stars from './Stars';

/** Form đánh giá đơn đã hoàn tất: sao cho món và (nếu giao hàng) cho tài xế. */
export default function ReviewForm({ order, onDone }: { order: Order; onDone: (r: Review) => void }) {
  const hasShipper = !!order.delivery?.shipper;
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [shipperStars, setShipperStars] = useState(0);
  const [shipperComment, setShipperComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (stars < 1) return setError('Vui lòng chọn số sao cho đồ uống.');
    setBusy(true);
    setError(null);
    try {
      const r = await api.review(order.id, {
        stars,
        comment: comment.trim() || undefined,
        shipper_stars: hasShipper && shipperStars > 0 ? shipperStars : undefined,
        shipper_comment: hasShipper && shipperComment.trim() ? shipperComment.trim() : undefined,
      });
      onDone(r);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel review-form" data-testid="review-form">
      <h2>Đánh giá đơn hàng</h2>
      <div className="review-block">
        <strong>Đồ uống</strong>
        <Stars value={stars} onChange={setStars} label="Đánh giá đồ uống" />
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="Bạn thấy đồ uống thế nào?" aria-label="Nhận xét đồ uống" />
      </div>
      {hasShipper && (
        <div className="review-block">
          <strong>Tài xế {order.delivery?.shipper?.name}</strong>
          <Stars value={shipperStars} onChange={setShipperStars} label="Đánh giá tài xế" />
          <textarea value={shipperComment} onChange={(e) => setShipperComment(e.target.value)} maxLength={500} placeholder="Nhận xét về tài xế (không bắt buộc)" aria-label="Nhận xét tài xế" />
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
      <button className="btn primary" disabled={busy} onClick={submit}>{busy ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
    </section>
  );
}
