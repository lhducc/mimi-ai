import { useRef, useState } from 'react';
import { A, api, items } from '../api';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, StatusChip, errMsg, dt, fromLocalInput, toLocalInput, useFetch, useUi, vnd, Thumb } from '../ui';

interface Promo {
  code: string;
  title?: string | null;
  description?: string | null;
  type: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  discount_percent?: number | null;
  discount_amount?: number | null;
  max_discount?: number | null;
  min_subtotal?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  usage_limit?: number | null;
  per_user_limit?: number | null;
  used_count?: number;
  first_order_only?: boolean;
  fulfillment_type?: 'PICKUP' | 'DELIVERY' | null;
  category_id?: string | null;
  min_tier?: string | null;
  image_url?: string | null;
  daily_from?: string | null;
  daily_to?: string | null;
  status?: string;
  condition_text?: string | null;
}

const TYPES = { PERCENT: 'Giảm theo %', FIXED: 'Giảm số tiền cố định', FREE_SHIP: 'Miễn phí giao hàng' };
const PROMO_STATUS: Record<string, { label: string; tone: string }> = {
  ACTIVE: { label: 'Đang chạy', tone: 'green' }, UPCOMING: { label: 'Sắp diễn ra', tone: 'blue' },
  EXPIRED: { label: 'Hết hạn', tone: 'gray' }, EXHAUSTED: { label: 'Hết lượt', tone: 'amber' },
};
const TIERS = ['SILVER', 'GOLD', 'DIAMOND'];

function statusOf(p: Promo): string {
  if (p.status) return p.status;
  const now = Date.now();
  if (p.valid_from && new Date(p.valid_from).getTime() > now) return 'UPCOMING';
  if (p.valid_to && new Date(p.valid_to).getTime() < now) return 'EXPIRED';
  if (p.usage_limit && (p.used_count ?? 0) >= p.usage_limit) return 'EXHAUSTED';
  return 'ACTIVE';
}
function valueText(p: Promo) {
  if (p.type === 'PERCENT') return `${p.discount_percent ?? 0}%${p.max_discount ? ` (tối đa ${vnd(p.max_discount)})` : ''}`;
  if (p.type === 'FIXED') return vnd(p.discount_amount);
  return p.discount_amount ? `Tối đa ${vnd(p.discount_amount)} phí ship` : 'Miễn phí ship';
}

export default function Promotions() {
  const { toast, confirm } = useUi();
  const [filter, setFilter] = useState('');
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/promotions`).then((r) => items<Promo>(r)), []);
  const cats = useFetch(() => api.get(`${A}/categories`).then((r) => items<{ id: string; name: string }>(r)), []);
  const [edit, setEdit] = useState<Promo | 'new' | null>(null);
  const rows = (data ?? []).filter((p) => !filter || statusOf(p) === filter);

  async function remove(p: Promo) {
    if (!(await confirm({ title: `Xóa mã "${p.code}"?`, message: 'Mã đã được dùng trong đơn hàng sẽ không xóa được.' }))) return;
    try { await api.del(`${A}/promotions/${encodeURIComponent(p.code)}`); toast('Đã xóa khuyến mãi'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }

  return (
    <>
      <PageHead title="Khuyến mãi & voucher" sub="Mã giảm giá, miễn phí giao hàng và điều kiện áp dụng" actions={<button className="btn btn-primary" data-testid="new-promo" onClick={() => setEdit('new')}>＋ Tạo khuyến mãi</button>} />
      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(PROMO_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? <Empty text="Chưa có khuyến mãi" /> : (
          <div className="table-wrap"><table className="tbl" data-testid="promos-table">
            <thead><tr><th>Mã</th><th>Loại & giá trị</th><th>Điều kiện</th><th>Hiệu lực</th><th>Đã dùng</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.code} data-testid={`promo-row-${p.code}`}>
                <td><div className="cell-prod">{p.image_url && <Thumb src={p.image_url} size={36} />}<div><b className="mono">{p.code}</b><br /><small className="muted">{p.title}</small></div></div></td>
                <td>{TYPES[p.type] ?? p.type}<br /><b>{valueText(p)}</b></td>
                <td style={{ maxWidth: 260 }}><small>{p.condition_text || conditionOf(p, cats.data ?? [])}</small></td>
                <td className="nowrap"><small>{p.valid_from ? dt(p.valid_from) : 'Ngay'}<br />→ {p.valid_to ? dt(p.valid_to) : 'Không giới hạn'}</small></td>
                <td>{p.used_count ?? 0}{p.usage_limit ? ` / ${p.usage_limit}` : ''}</td>
                <td><StatusChip map={PROMO_STATUS} value={statusOf(p)} /></td>
                <td className="actions"><button className="btn btn-sm" data-testid={`edit-promo-${p.code}`} onClick={() => setEdit(p)}>Sửa</button><button className="btn btn-sm btn-danger" onClick={() => remove(p)}>Xóa</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {edit && <PromoForm promo={edit === 'new' ? null : edit} cats={cats.data ?? []} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </>
  );
}

function conditionOf(p: Promo, cats: { id: string; name: string }[]) {
  const c: string[] = [];
  if (p.min_subtotal) c.push(`Đơn từ ${vnd(p.min_subtotal)}`);
  if (p.first_order_only) c.push('Đơn đầu tiên');
  if (p.fulfillment_type) c.push(p.fulfillment_type === 'DELIVERY' ? 'Chỉ đơn giao' : 'Chỉ đơn tự lấy');
  if (p.category_id) c.push(`Danh mục: ${cats.find((x) => x.id === p.category_id)?.name ?? p.category_id}`);
  if (p.min_tier) c.push(`Hạng ${p.min_tier}+`);
  if (p.per_user_limit) c.push(`${p.per_user_limit} lần/khách`);
  if (p.daily_from && p.daily_to) c.push(`${p.daily_from.slice(0, 5)}–${p.daily_to.slice(0, 5)} hằng ngày`);
  return c.join(' · ') || 'Không điều kiện';
}

function PromoForm({ promo, cats, onClose, onSaved }: { promo: Promo | null; cats: { id: string; name: string }[]; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Promo>(promo ?? {
    code: '', title: '', description: '', type: 'PERCENT', discount_percent: 10, discount_amount: null, max_discount: null, min_subtotal: 0,
    valid_from: null, valid_to: null, usage_limit: null, per_user_limit: null, first_order_only: false, fulfillment_type: null, category_id: null, min_tier: null,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Promo>(k: K, v: Promo[K]) => setF((x) => ({ ...x, [k]: v }));
  const numOrNull = (v: string) => (v === '' ? null : Number(v));

  async function save() {
    const e: Record<string, string> = {};
    if (!promo && !/^[A-Z0-9_-]{3,30}$/.test(f.code)) e.code = 'Mã gồm 3–30 ký tự IN HOA, số, - hoặc _';
    if ((f.title ?? '').trim().length < 2) e.title = 'Nhập tên chương trình';
    if (f.type === 'PERCENT' && !(Number(f.discount_percent) > 0 && Number(f.discount_percent) <= 100)) e.percent = 'Phần trăm từ 1 đến 100';
    if (f.type === 'FIXED' && !(Number(f.discount_amount) > 0)) e.amount = 'Nhập số tiền giảm lớn hơn 0';
    if (f.valid_from && f.valid_to && new Date(f.valid_from) >= new Date(f.valid_to)) e.to = 'Ngày kết thúc phải sau ngày bắt đầu';
    if (!!f.daily_from !== !!f.daily_to) e.daily = 'Nhập đủ giờ bắt đầu và kết thúc';
    if (f.usage_limit != null && f.usage_limit < 1) e.limit = 'Giới hạn phải ≥ 1';
    if (f.per_user_limit != null && f.per_user_limit < 1) e.user = 'Giới hạn phải ≥ 1';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = {
      title: f.title?.trim(), description: f.description || null, type: f.type,
      discount_percent: f.type === 'PERCENT' ? Number(f.discount_percent) : null,
      discount_amount: f.type === 'PERCENT' ? null : f.discount_amount,
      max_discount: f.type === 'PERCENT' ? f.max_discount : null,
      min_subtotal: f.min_subtotal || 0, valid_from: f.valid_from || null, valid_to: f.valid_to || null,
      usage_limit: f.usage_limit, per_user_limit: f.per_user_limit, first_order_only: !!f.first_order_only,
      fulfillment_type: f.fulfillment_type || null, category_id: f.category_id || null, min_tier: f.min_tier || null, image_url: f.image_url || null,
      daily_from: f.daily_from ? f.daily_from.slice(0, 5) : null, daily_to: f.daily_to ? f.daily_to.slice(0, 5) : null,
    };
    try {
      if (promo) await api.patch(`${A}/promotions/${encodeURIComponent(promo.code)}`, body); else await api.post(`${A}/promotions`, { code: f.code, ...body });
      toast('Đã lưu khuyến mãi'); onSaved();
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }

  return (
    <Modal wide title={promo ? `Sửa mã ${promo.code}` : 'Tạo khuyến mãi'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy} data-testid="promo-save" onClick={save}>Lưu khuyến mãi</button></>}>
      <div className="form-grid">
        <Field label="Mã *" error={err.code} hint={promo ? 'Không thể đổi mã' : 'Ví dụ: SUMMER25'}>
          <input data-testid="promo-code" disabled={!!promo} value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} />
        </Field>
        <Field label="Tên chương trình *" error={err.title}><input data-testid="promo-title" value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Mô tả" className="full"><textarea value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} style={{ minHeight: 50 }} /></Field>
        <Field label="Loại khuyến mãi *">
          <select data-testid="promo-type" value={f.type} onChange={(e) => set('type', e.target.value as Promo['type'])}>
            {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        {f.type === 'PERCENT' && <>
          <Field label="Phần trăm giảm (%) *" error={err.percent}><input data-testid="promo-percent" type="number" min={1} max={100} value={f.discount_percent ?? ''} onChange={(e) => set('discount_percent', numOrNull(e.target.value))} /></Field>
          <Field label="Giảm tối đa (₫)" hint="Để trống = không giới hạn"><input type="number" min={0} step={1000} value={f.max_discount ?? ''} onChange={(e) => set('max_discount', numOrNull(e.target.value))} /></Field>
        </>}
        {f.type === 'FIXED' && <Field label="Số tiền giảm (₫) *" error={err.amount}><input data-testid="promo-amount" type="number" min={0} step={1000} value={f.discount_amount ?? ''} onChange={(e) => set('discount_amount', numOrNull(e.target.value))} /></Field>}
        {f.type === 'FREE_SHIP' && <Field label="Giảm phí ship tối đa (₫)" hint="Để trống = miễn phí toàn bộ"><input type="number" min={0} step={1000} value={f.discount_amount ?? ''} onChange={(e) => set('discount_amount', numOrNull(e.target.value))} /></Field>}
        <Field label="Đơn tối thiểu (₫)"><input type="number" min={0} step={1000} value={f.min_subtotal ?? 0} onChange={(e) => set('min_subtotal', Number(e.target.value))} /></Field>
        <Field label="Bắt đầu từ"><input type="datetime-local" value={toLocalInput(f.valid_from)} onChange={(e) => set('valid_from', fromLocalInput(e.target.value))} /></Field>
        <Field label="Kết thúc lúc" error={err.to}><input type="datetime-local" value={toLocalInput(f.valid_to)} onChange={(e) => set('valid_to', fromLocalInput(e.target.value))} /></Field>
        <Field label="Khung giờ hằng ngày: từ" hint="Để trống = cả ngày (giờ Việt Nam)"><input type="time" value={(f.daily_from ?? '').slice(0, 5)} onChange={(e) => set('daily_from', e.target.value || null)} /></Field>
        <Field label="Khung giờ hằng ngày: đến" error={err.daily}><input type="time" value={(f.daily_to ?? '').slice(0, 5)} onChange={(e) => set('daily_to', e.target.value || null)} /></Field>
        <Field label="Tổng lượt dùng" error={err.limit} hint="Để trống = không giới hạn"><input type="number" min={1} value={f.usage_limit ?? ''} onChange={(e) => set('usage_limit', numOrNull(e.target.value))} /></Field>
        <Field label="Lượt dùng / khách" error={err.user}><input type="number" min={1} value={f.per_user_limit ?? ''} onChange={(e) => set('per_user_limit', numOrNull(e.target.value))} /></Field>
        <Field label="Hình thức áp dụng">
          <select value={f.fulfillment_type ?? ''} onChange={(e) => set('fulfillment_type', (e.target.value || null) as Promo['fulfillment_type'])}>
            <option value="">Cả hai</option><option value="DELIVERY">Chỉ giao hàng</option><option value="PICKUP">Chỉ tự lấy</option>
          </select>
        </Field>
        <Field label="Danh mục áp dụng" hint="Chỉ tính trên các món thuộc danh mục">
          <select value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
            <option value="">Toàn menu</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Hạng thành viên tối thiểu">
          <select value={f.min_tier ?? ''} onChange={(e) => set('min_tier', e.target.value || null)}>
            <option value="">Mọi hạng</option>{TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <div className="field"><span className="field-label">Ảnh banner</span>
          <div className="upload-box"><Thumb src={f.image_url} name={f.code} size={44} />
            <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
              const fl = e.target.files?.[0]; if (!fl) return;
              if (fl.size > 2 * 1024 * 1024) return toast('Ảnh tối đa 2MB', 'err');
              try { set('image_url', await api.upload(fl)); } catch (x) { toast(errMsg(x), 'err'); }
            }} />
            <button type="button" className="btn btn-sm" onClick={() => file.current?.click()}>Tải ảnh</button></div></div>
        <label className="toggle full"><input type="checkbox" data-testid="promo-first" checked={!!f.first_order_only} onChange={(e) => set('first_order_only', e.target.checked)} /><span className="toggle-track"><span className="toggle-thumb" /></span><span>Chỉ áp dụng cho đơn đầu tiên của khách</span></label>
        {promo && <div className="full"><Chip tone="gray">Đã dùng {promo.used_count ?? 0} lượt</Chip></div>}
      </div>
    </Modal>
  );
}
