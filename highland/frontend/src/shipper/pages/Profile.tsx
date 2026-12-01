import { Avatar, Spinner } from '../components';
import { useSession } from '../session';

export default function Profile() {
  const { me, user, sim, setSim, gpsSource, logout } = useSession();
  if (!me || !user) return <Spinner />;
  const s = me.shipper;
  return (
    <div className="stack">
      <div className="card profile">
        <Avatar url={s.avatar_url ?? user.avatar_url} name={s.name} size={84} />
        <h2>{s.name}</h2>
        <p className="muted">{s.phone}</p>
        <div className="rating" aria-label="Đánh giá">
          ⭐ {s.rating != null ? s.rating.toFixed(1).replace('.', ',') : 'Chưa có'}
        </div>
      </div>
      <div className="card kv">
        <div>
          <span>Phương tiện</span>
          <b>{s.vehicle_type ?? '—'}</b>
        </div>
        <div>
          <span>Biển số</span>
          <b>{s.plate_number ?? '—'}</b>
        </div>
      </div>
      <div className="card">
        <label className="switch-row">
          <span>
            <b>Giả lập GPS</b>
            <small>
              Bật để vị trí tự di chuyển về phía điểm đến (dùng khi demo trên máy tính).
              {gpsSource && ` Đang dùng: ${gpsSource === 'sim' ? 'GPS giả lập' : 'GPS thật'}.`}
            </small>
          </span>
          <input type="checkbox" role="switch" checked={sim} onChange={(e) => setSim(e.target.checked)} data-testid="sim-toggle" />
        </label>
      </div>
      <button className="btn danger big" onClick={() => void logout()}>
        Đăng xuất
      </button>
    </div>
  );
}
