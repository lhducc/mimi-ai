import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Alert } from '../components/Shared';
import { setPhone } from '../customer/store';
import { apiMsg } from '../customer/util';

export default function Lookup() {
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [phone, setP] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    setBusy(true);
    setError('');
    try {
      await api.bookingByCode(c, phone.trim());
      setPhone(c, phone.trim());
      nav(`/ve/${c}?phone=${encodeURIComponent(phone.trim())}`);
    } catch (err) {
      setError(apiMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container c-page">
      <form className="panel c-narrow" onSubmit={submit}>
        <h1>Tra vé</h1>
        <p className="muted">Không cần đăng nhập. Nhập mã vé và số điện thoại lúc đặt.</p>
        <label className="field"><span>Mã vé</span><input required placeholder="011226-ABC1234" value={code} onChange={(e) => setCode(e.target.value)} /></label>
        <label className="field"><span>Số điện thoại</span><input required inputMode="tel" placeholder="0900000301" value={phone} onChange={(e) => setP(e.target.value)} /></label>
        {error && <Alert>{error}</Alert>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Đang tra…' : 'Tra cứu'}</button>
      </form>
    </div>
  );
}
