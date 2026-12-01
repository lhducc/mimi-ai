import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container c-page forbidden" data-testid="not-found">
      <h1>404</h1>
      <p>Không tìm thấy trang bạn cần.</p>
      <Link className="btn primary" to="/">Về trang chủ</Link>
    </div>
  );
}
