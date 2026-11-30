import { useEffect, useState } from 'react';
import { A, api } from '../api';
import { ErrorBox, Field, Loading, PageHead, errMsg, useFetch, useUi, vnd } from '../ui';

type S = Record<string, number>;
const FIELDS: { key: string; label: string; hint?: string; unit: string; min: number }[] = [
  { key: 'delivery_base_fee', label: 'Phí giao cơ bản', unit: '₫', min: 0, hint: 'Áp dụng cho quãng đường cơ bản' },
  { key: 'delivery_base_km', label: 'Quãng đường cơ bản', unit: 'km', min: 0, hint: 'Số km đầu tính theo phí cơ bản' },
  { key: 'delivery_extra_fee_per_km', label: 'Phụ phí mỗi km vượt', unit: '₫/km', min: 0 },
  { key: 'delivery_max_km', label: 'Bán kính giao tối đa', unit: 'km', min: 1 },
  { key: 'payment_expiry_minutes', label: 'Hạn thanh toán đơn', unit: 'phút', min: 1, hint: 'Quá hạn đơn sẽ tự hủy' },
  { key: 'shipper_base_pay', label: 'Thu nhập shipper cơ bản / đơn', unit: '₫', min: 0 },
  { key: 'shipper_pay_per_km', label: 'Thu nhập shipper mỗi km', unit: '₫/km', min: 0 },
];

export default function Settings() {
  const { toast } = useUi();
  const { data, error, loading, reload } = useFetch(() => api.get<S>(`${A}/settings`), []);
  const [f, setF] = useState<S>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);

  async function save() {
    const e: Record<string, string> = {};
    for (const x of FIELDS) {
      const v = f[x.key];
      if (v == null || Number.isNaN(v)) e[x.key] = 'Bắt buộc nhập';
      else if (v < x.min) e[x.key] = `Tối thiểu ${x.min}`;
    }
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body: S = {};
      for (const x of FIELDS) body[x.key] = f[x.key];
      setF(await api.put<S>(`${A}/settings`, body));
      toast('Đã lưu cài đặt');
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }
  const dirty = data && FIELDS.some((x) => f[x.key] !== data[x.key]);
  const extra = (km: number) => {
    const b = f.delivery_base_fee ?? 0, bk = f.delivery_base_km ?? 0, ex = f.delivery_extra_fee_per_km ?? 0;
    return b + Math.max(0, Math.ceil(km - bk)) * ex;
  };

  return (
    <>
      <PageHead title="Cài đặt" sub="Cấu hình phí giao hàng và thu nhập shipper" actions={
        <><button className="btn" disabled={!dirty} onClick={() => data && setF(data)}>Hoàn tác</button><button className="btn btn-primary" disabled={busy || !dirty} data-testid="settings-save" onClick={save}>Lưu cài đặt</button></>
      } />
      {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="grid-2">
          <div className="card" data-testid="settings-form">
            <div className="form-grid">
              {FIELDS.map((x) => (
                <Field key={x.key} label={`${x.label} (${x.unit})`} error={errs[x.key]} hint={x.hint}>
                  <input type="number" min={x.min} data-testid={`set-${x.key}`} value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.valueAsNumber })} />
                </Field>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title"><h2>Xem trước phí giao</h2></div>
            <ul className="items-list">
              {[1, 3, 5, 8, f.delivery_max_km ?? 10].map((km, i) => <li key={i}><span>{km} km</span><b>{vnd(extra(km))}</b></li>)}
            </ul>
            <small className="muted">Khách ở xa hơn bán kính tối đa sẽ không đặt được đơn giao.</small>
          </div>
        </div>
      )}
    </>
  );
}
