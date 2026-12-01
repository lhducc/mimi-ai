import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { setPhone } from './store';

/** Khách chưa đăng nhập: hỏi số điện thoại đặt vé để xem đơn. */
export default function PhonePrompt({ code }: { code: string }) {
  const nav = useNavigate();
  const loc = useLocation();
  const [phone, setP] = useState('');
  function go(e: FormEvent) {
    e.preventDefault();
    setPhone(code, phone.trim());
    nav(`${loc.pathname}?phone=${encodeURIComponent(phone.trim())}`, { replace: true });
  }
  return (
    <form className="panel c-narrow" onSubmit={go}>
      <h2>Xác nhận số điện thoại</h2>
      <p className="muted">Nhập số điện thoại đã dùng khi đặt vé <b>{code}</b>, hoặc đăng nhập để xem đơn.</p>
      <label className="field"><span>Số điện thoại</span><input required inputMode="tel" value={phone} onChange={(e) => setP(e.target.value)} /></label>
      <button className="btn primary block" type="submit">Xem vé</button>
    </form>
  );
}
