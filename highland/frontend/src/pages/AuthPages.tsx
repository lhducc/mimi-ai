import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { homeForRole } from '../shared/session';

const PHONE_RE = /^(0|\+84)[0-9]{9,10}$/;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/';
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!PHONE_RE.test(phone.trim())) return setError('Số điện thoại không hợp lệ (VD: 0900000201).');
    if (!password) return setError('Vui lòng nhập mật khẩu.');
    setBusy(true);
    try {
      const user = await login(phone.trim(), password);
      // ADMIN / SHIPPER sang khu vực riêng (tải lại trang vì là entry khác); khách về trang đã xem.
      if (user.role === 'ADMIN' || user.role === 'SHIPPER' || user.role === 'STORE') {
        const home = homeForRole(user.role);
        window.location.assign(next.startsWith(home) ? next : home);
        return;
      }
      navigate(next.startsWith('/admin') || next.startsWith('/shipper') || next.startsWith('/quan') ? '/' : next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card panel">
      <h1>Đăng nhập</h1>
      <p className="muted">Đăng nhập để dùng sổ địa chỉ, ví voucher và tích điểm. Bạn vẫn có thể đặt hàng không cần tài khoản.</p>
      <form onSubmit={submit}>
        <label className="field">
          <span>Số điện thoại</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="username" placeholder="09xxxxxxxx" />
        </label>
        <label className="field">
          <span>Mật khẩu</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <p className="small center-text">
        Chưa có tài khoản? <Link to={`/dang-ky?next=${encodeURIComponent(next)}`}>Đăng ký</Link>
      </p>
      <p className="small muted center-text">Tài khoản demo: khách 0900000201 / user123 · admin 0900000001 / admin123 · shipper 0900000101 / shipper123 · quán 0900000301 / store123</p>
    </section>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/';
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) return setError('Vui lòng nhập họ tên.');
    if (!PHONE_RE.test(form.phone.trim())) return setError('Số điện thoại không hợp lệ (VD: 0912345678).');
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return setError('Email không hợp lệ.');
    if (form.password.length < 6) return setError('Mật khẩu cần ít nhất 6 ký tự.');
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp.');
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        phone: form.phone.trim(),
        password: form.password,
        email: form.email.trim() || undefined,
      });
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card panel">
      <h1>Đăng ký</h1>
      <form onSubmit={submit}>
        <label className="field"><span>Họ tên</span><input value={form.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="field"><span>Số điện thoại</span><input value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="username" placeholder="09xxxxxxxx" /></label>
        <label className="field"><span>Email (không bắt buộc)</span><input value={form.email} onChange={set('email')} type="email" autoComplete="email" /></label>
        <label className="field"><span>Mật khẩu</span><input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></label>
        <label className="field"><span>Nhập lại mật khẩu</span><input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</button>
      </form>
      <p className="small center-text">
        Đã có tài khoản? <Link to={`/dang-nhap?next=${encodeURIComponent(next)}`}>Đăng nhập</Link>
      </p>
    </section>
  );
}
