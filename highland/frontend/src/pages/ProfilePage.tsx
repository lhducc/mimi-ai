import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Loyalty } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import Img from '../components/Img';
import { formatDate } from '../format';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);

  useEffect(() => {
    api.loyalty().then(setLoyalty).catch(() => setLoyalty(null));
  }, []);

  if (!user) return null;
  return (
    <div className="page-narrow">
      <h1 className="page-title">Tài khoản</h1>
      <section className="panel profile-head">
        <div className="avatar avatar-lg">
          <Img srcs={[user.avatar_url]} alt={user.name} fallbackLabel={user.name} />
        </div>
        <div>
          <h2 data-testid="profile-name">{user.name}</h2>
          <p className="muted">{user.phone}{user.email ? ` · ${user.email}` : ''}</p>
          <p className="muted small">Thành viên từ {formatDate(user.created_at)}</p>
          {loyalty && <span className="tag">Hạng {loyalty.tier_label} · {loyalty.points} điểm</span>}
        </div>
      </section>
      <section className="panel link-list">
        <Link to="/don-hang">Lịch sử đơn hàng <span>›</span></Link>
        <Link to="/dia-chi">Sổ địa chỉ <span>›</span></Link>
        <Link to="/vi-voucher">Ví voucher <span>›</span></Link>
        <Link to="/thanh-vien">Hạng thành viên & điểm <span>›</span></Link>
      </section>
      <button
        className="btn danger"
        onClick={async () => {
          await logout();
          navigate('/');
        }}
      >
        Đăng xuất
      </button>
    </div>
  );
}
