import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Alert, Empty, Spinner } from '../components/Shared';
import { apiMsg, useLoad } from '../customer/util';

export default function Account() {
  const { user, loading, refresh } = useAuth();
  const [form, setForm] = useState({ name: '', email: '' });
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [np, setNp] = useState({ name: '', phone: '', id_number: '' });
  const pax = useLoad(() => (user ? api.passengers() : Promise.resolve([])), [user?.id]);

  useEffect(() => {
    if (user) setForm({ name: user.name, email: user.email ?? '' });
  }, [user]);

  if (loading) return <div className="container c-page"><Spinner /></div>;
  if (!user)
    return (
      <div className="container c-page c-narrow">
        <Alert kind="info">Đăng nhập để xem tài khoản.</Alert>
        <Link className="btn primary" to="/dang-nhap?next=/tai-khoan">Đăng nhập</Link>
      </div>
    );

  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api.updateMe({ name: form.name.trim(), email: form.email.trim() || undefined });
      await refresh();
      setMsg({ kind: 'success', text: 'Đã lưu hồ sơ.' });
    } catch (err) {
      setMsg({ kind: 'error', text: apiMsg(err) });
    }
  }

  async function addPax(e: FormEvent) {
    e.preventDefault();
    try {
      await api.addPassenger({ name: np.name.trim(), phone: np.phone.trim() || undefined, id_number: np.id_number.trim() || undefined });
      setNp({ name: '', phone: '', id_number: '' });
      setMsg({ kind: 'success', text: 'Đã thêm người đi.' });
      void pax.reload(true);
    } catch (err) {
      setMsg({ kind: 'error', text: apiMsg(err) });
    }
  }

  return (
    <div className="container c-page">
      <h1>Tài khoản</h1>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="c-two">
        <form className="panel" onSubmit={save}>
          <h2>Hồ sơ</h2>
          <label className="field"><span>Số điện thoại</span><input value={user.phone} disabled /></label>
          <label className="field"><span>Họ tên</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>Email</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <p className="small muted">Hạng: {user.tier ?? 'MEMBER'} · {(user.points ?? 0).toLocaleString('vi-VN')} điểm</p>
          <button className="btn primary">Lưu</button>
        </form>

        <section className="panel">
          <h2>Người đi hay dùng</h2>
          {pax.data && pax.data.length === 0 && <Empty>Chưa lưu ai.</Empty>}
          <ul className="c-lines">
            {(pax.data ?? []).map((p, i) => (
              <li key={i}><span>{p.name}</span><span className="muted small">{p.phone}</span></li>
            ))}
          </ul>
          <form onSubmit={addPax} className="c-form-grid">
            <input required placeholder="Họ tên" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
            <input placeholder="Số điện thoại" inputMode="tel" value={np.phone} onChange={(e) => setNp({ ...np, phone: e.target.value })} />
            <input placeholder="CCCD (không bắt buộc)" value={np.id_number} onChange={(e) => setNp({ ...np, id_number: e.target.value })} />
            <button className="btn">Thêm người đi</button>
          </form>
        </section>
      </div>
    </div>
  );
}
