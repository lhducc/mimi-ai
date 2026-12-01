import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HOME_BY_ROLE, useAuth } from '../auth/AuthContext';
import { Alert } from '../components/Shared';
import { apiMsg } from '../customer/util';

/** Một trang đăng nhập chung cho khách, phòng vé, tài xế và admin. */
export default function Login({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ name: '', phone: '', password: '', email: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isReg = mode === 'register';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = isReg
        ? await register({ name: f.name.trim(), phone: f.phone.trim(), password: f.password, email: f.email.trim() || undefined })
        : await login(f.phone.trim(), f.password);
      const home = HOME_BY_ROLE[u.role];
      const next = sp.get('next');
      if (u.role === 'CUSTOMER') nav(next && next.startsWith('/') && !next.startsWith('//') ? next : home, { replace: true });
      else window.location.assign(home); // /quay/, /tai-xe/, /admin/ là app riêng
    } catch (err) {
      setError(apiMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container c-page">
      <form className="panel c-narrow" onSubmit={submit}>
        <h1>{isReg ? 'Đăng ký' : 'Đăng nhập'}</h1>
        {isReg && <label className="field"><span>Họ tên</span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>}
        <label className="field"><span>Số điện thoại</span><input required inputMode="tel" autoComplete="username" placeholder="0900000301" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        {isReg && <label className="field"><span>Email (không bắt buộc)</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>}
        <label className="field"><span>Mật khẩu</span><input required type="password" autoComplete={isReg ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {error && <Alert>{error}</Alert>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Đang xử lý…' : isReg ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        <p className="small">
          {isReg ? <>Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link></> : <>Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link></>}
        </p>
        {!isReg && (
          <details className="small muted">
            <summary>Tài khoản thử</summary>
            <ul>
              <li>Khách: 0900000301 / user123 (hạng Vàng)</li>
              <li>Khách: 0900000302 / user123, 0900000303 / user123</li>
              <li>Phòng vé: 0900000101 / staff123</li>
              <li>Tài xế: 0900000201 / driver123</li>
              <li>Admin: 0900000001 / admin123</li>
            </ul>
          </details>
        )}
      </form>
    </div>
  );
}
