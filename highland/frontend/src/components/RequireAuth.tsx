import PageSkeleton from './PageSkeleton';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/** Trang cần đăng nhập: chưa đăng nhập thì mời đăng nhập và quay lại sau đó. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <PageSkeleton />;
  if (!user)
    return (
      <section className="panel auth-card">
        <h1>Cần đăng nhập</h1>
        <p className="muted">Vui lòng đăng nhập để xem trang này.</p>
        <Link className="btn primary" to={`/dang-nhap?next=${encodeURIComponent(pathname)}`}>
          Đăng nhập
        </Link>
      </section>
    );
  return <>{children}</>;
}
