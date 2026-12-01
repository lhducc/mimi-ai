import { useState } from 'react';
import { api } from '../api/client';
import { Alert, Empty, Spinner } from '../components/Shared';
import { PromoCard } from '../customer/CustomerParts';
import { useLoad } from '../customer/util';

export default function Promos() {
  const res = useLoad(() => api.promotions(), []);
  const [copied, setCopied] = useState('');
  const [show, setShow] = useState<'ALL' | 'ACTIVE'>('ALL');

  function copy(code: string) {
    void navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopied(code);
  }
  const list = (res.data ?? []).filter((p) => show === 'ALL' || p.state === 'ACTIVE');

  return (
    <div className="container c-page">
      <h1>Khuyến mãi</h1>
      <div className="chips">
        <button className={'chip' + (show === 'ALL' ? ' active' : '')} onClick={() => setShow('ALL')}>Tất cả</button>
        <button className={'chip' + (show === 'ACTIVE' ? ' active' : '')} onClick={() => setShow('ACTIVE')}>Đang áp dụng</button>
      </div>
      {copied && <Alert kind="success">Đã sao chép mã {copied}. Dán vào ô mã giảm giá ở bước thanh toán.</Alert>}
      {res.loading && <Spinner />}
      {res.error && <Alert>{res.error}</Alert>}
      {res.data && list.length === 0 && <Empty>Chưa có mã nào.</Empty>}
      <div className="c-grid c-promos">
        {list.map((p) => <PromoCard key={p.code} p={p} onCopy={copy} />)}
      </div>
    </div>
  );
}
