import { homeForRole, type Role } from './session';

/** Trang 403 nhỏ: đã đăng nhập nhưng sai vai trò cho khu vực này. Không dùng CSS của khu vực nào. */
export default function Forbidden({ area, role }: { area: string; role?: Role | string }) {
  return (
    <div
      data-testid="forbidden"
      style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}
    >
      <div>
        <h1 style={{ margin: '0 0 8px' }}>403 · Không có quyền truy cập</h1>
        <p style={{ margin: '0 0 16px', color: '#666' }}>Tài khoản của bạn không được phép vào khu vực {area}.</p>
        <a href={homeForRole(role)} style={{ color: '#b3282d', fontWeight: 600 }}>
          Về trang chủ
        </a>
      </div>
    </div>
  );
}
