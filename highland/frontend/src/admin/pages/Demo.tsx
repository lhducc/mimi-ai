import { useState } from 'react';
import { A, api } from '../api';
import { PageHead, errMsg, useUi } from '../ui';

export default function Demo() {
  const { toast, confirm } = useUi();
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  async function reset() {
    const ok = await confirm({
      title: 'Reset toàn bộ dữ liệu sandbox?',
      message: <>Toàn bộ đơn hàng, giỏ hàng, thanh toán và dữ liệu do bạn tạo sẽ bị xóa; dữ liệu mẫu được nạp lại. <b>Không thể hoàn tác.</b></>,
      confirmLabel: 'Reset dữ liệu',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.post(`${A}/reset`);
      setLast(new Date().toLocaleString('vi-VN'));
      toast('Đã reset sandbox về dữ liệu mẫu');
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHead title="Công cụ demo" sub="Dành cho môi trường Sandbox, không dùng cho dữ liệu thật" />
      <div className="grid-eq">
        <div className="card">
          <div className="card-title"><h2>Reset sandbox</h2></div>
          <p className="muted" style={{ marginTop: 0 }}>Đưa dữ liệu về trạng thái ban đầu: danh mục, sản phẩm, cửa hàng, khuyến mãi, shipper và tài khoản mẫu được nạp lại. Đơn hàng, thanh toán và đánh giá bị xóa.</p>
          <button className="btn btn-danger" data-testid="reset-sandbox" disabled={busy} onClick={reset}>{busy ? 'Đang reset…' : '⟲ Reset sandbox'}</button>
          {last && <p data-testid="reset-done" className="muted">Lần reset gần nhất: {last}</p>}
        </div>
        <div className="card">
          <div className="card-title"><h2>Tài khoản mẫu</h2></div>
          <table className="tbl"><thead><tr><th>Vai trò</th><th>SĐT</th><th>Mật khẩu</th></tr></thead><tbody>
            <tr><td>Admin</td><td className="mono">0900000001</td><td className="mono">admin123</td></tr>
            <tr><td>Shipper</td><td className="mono">0900000101 – 0900000105</td><td className="mono">shipper123</td></tr>
            <tr><td>Khách hàng</td><td className="mono">0900000201</td><td className="mono">user123</td></tr>
          </tbody></table>
          <p className="muted">Khi reset, các tài khoản này được tạo lại.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-title"><h2>Liên kết nhanh</h2></div>
        <div className="row">
          <a className="btn" href="/swagger-ui.html" target="_blank" rel="noreferrer">Swagger UI</a>
          <a className="btn" href="/" target="_blank" rel="noreferrer">Web khách hàng</a>
          <a className="btn" href="/shipper/" target="_blank" rel="noreferrer">Web shipper</a>
        </div>
      </div>
    </>
  );
}
