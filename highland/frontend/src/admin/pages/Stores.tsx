import { useMemo, useState } from 'react';
import { A, api, items } from '../api';
import { MapView } from '../map';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, Toggle, errMsg, slugify, useFetch, useUi } from '../ui';

interface Hour { day_of_week: number; open: string; close: string }
interface Store {
  id: string; name: string; address_line: string; latitude: number; longitude: number; phone?: string | null;
  status: string; supports_pickup: boolean; supports_delivery: boolean; hours?: Hour[];
}
// 1 = Thứ hai … 7 = Chủ nhật (ISO)
const DAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const hhmm = (s: string) => (s ?? '').slice(0, 5);

export default function Stores() {
  const { toast, confirm } = useUi();
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/stores`).then((r) => items<Store>(r)), []);
  const [edit, setEdit] = useState<Store | 'new' | null>(null);

  async function remove(s: Store) {
    if (!(await confirm({ title: `Xóa cửa hàng "${s.name}"?`, message: 'Cửa hàng đã có đơn hàng sẽ không xóa được; hãy tạm đóng cửa thay vì xóa.' }))) return;
    try { await api.del(`${A}/stores/${s.id}`); toast('Đã xóa cửa hàng'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }
  async function setStatus(s: Store, open: boolean) {
    try { await api.patch(`${A}/stores/${s.id}`, { status: open ? 'OPEN' : 'TEMPORARILY_CLOSED' }); toast(open ? 'Đã mở cửa' : 'Đã tạm đóng'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }

  return (
    <>
      <PageHead title="Cửa hàng" sub="Địa điểm, giờ mở cửa và hình thức phục vụ" actions={<button className="btn btn-primary" data-testid="new-store" onClick={() => setEdit('new')}>＋ Thêm cửa hàng</button>} />
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : !data?.length ? <Empty text="Chưa có cửa hàng" /> : (
          <div className="table-wrap"><table className="tbl" data-testid="stores-table">
            <thead><tr><th>Cửa hàng</th><th>Điện thoại</th><th>Phục vụ</th><th>Mở cửa</th><th /></tr></thead>
            <tbody>{data.map((s) => (
              <tr key={s.id}>
                <td><b>{s.name}</b><br /><small className="muted">{s.address_line}</small></td>
                <td>{s.phone ?? '—'}</td>
                <td><div className="row">{s.supports_pickup && <Chip tone="blue">Tự lấy</Chip>}{s.supports_delivery && <Chip tone="indigo">Giao hàng</Chip>}</div></td>
                <td><div className="row"><Toggle checked={s.status === 'OPEN'} onChange={(v) => setStatus(s, v)} /><Chip tone={s.status === 'OPEN' ? 'green' : 'amber'}>{s.status === 'OPEN' ? 'Đang mở' : 'Tạm đóng'}</Chip></div></td>
                <td className="actions"><button className="btn btn-sm" onClick={() => setEdit(s)}>Sửa</button><button className="btn btn-sm btn-danger" onClick={() => remove(s)}>Xóa</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {edit && <StoreForm store={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </>
  );
}

function defaultHours(): Hour[] {
  return DAYS.map((_, i) => ({ day_of_week: i + 1, open: '07:00', close: '22:00' }));
}

function StoreForm({ store, onClose, onSaved }: { store: Store | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Store>(() => {
    const base = store ?? { id: '', name: '', address_line: '', latitude: 10.7769, longitude: 106.7009, phone: '', status: 'OPEN', supports_pickup: true, supports_delivery: true, hours: [] };
    const hours = defaultHours().map((d) => {
      const h = base.hours?.find((x) => x.day_of_week === d.day_of_week);
      return h ? { ...h, open: hhmm(h.open), close: hhmm(h.close) } : d;
    });
    return { ...base, hours };
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Store>(k: K, v: Store[K]) => setF((x) => ({ ...x, [k]: v }));
  const marker = useMemo(() => [{ id: 'p', lat: f.latitude, lng: f.longitude, kind: 'pin' as const, label: f.name || 'Vị trí cửa hàng' }], [f.latitude, f.longitude, f.name]);
  const pick = useMemo(() => (lat: number, lng: number) => setF((x) => ({ ...x, latitude: +lat.toFixed(6), longitude: +lng.toFixed(6) })), []);

  async function save() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập tên cửa hàng';
    if (f.address_line.trim().length < 5) e.address = 'Nhập địa chỉ';
    if (!(f.latitude >= -90 && f.latitude <= 90)) e.lat = 'Vĩ độ không hợp lệ';
    if (!(f.longitude >= -180 && f.longitude <= 180)) e.lng = 'Kinh độ không hợp lệ';
    if (f.phone && !/^[\d\s+().-]{8,15}$/.test(f.phone)) e.phone = 'Số điện thoại không hợp lệ';
    if ((f.hours ?? []).some((h) => h.open >= h.close)) e.hours = 'Giờ đóng cửa phải sau giờ mở cửa';
    if (!f.supports_pickup && !f.supports_delivery) e.mode = 'Chọn ít nhất một hình thức phục vụ';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = {
      name: f.name.trim(), address_line: f.address_line.trim(), latitude: f.latitude, longitude: f.longitude, phone: f.phone || null,
      status: f.status, supports_pickup: f.supports_pickup, supports_delivery: f.supports_delivery, hours: f.hours,
    };
    try {
      if (store) await api.patch(`${A}/stores/${store.id}`, body); else await api.post(`${A}/stores`, { id: slugify(f.name), ...body });
      toast('Đã lưu cửa hàng'); onSaved();
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }

  return (
    <Modal wide title={store ? `Sửa: ${store.name}` : 'Thêm cửa hàng'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy} data-testid="store-save" onClick={save}>Lưu cửa hàng</button></>}>
      <div className="form-grid">
        <Field label="Tên cửa hàng *" error={err.name}><input data-testid="store-name" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Điện thoại" error={err.phone}><input value={f.phone ?? ''} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Địa chỉ *" error={err.address} className="full"><input value={f.address_line} onChange={(e) => set('address_line', e.target.value)} /></Field>
        <div className="full">
          <span className="field-label">Vị trí trên bản đồ (bấm vào bản đồ hoặc kéo ghim)</span>
          <div style={{ marginTop: 6 }}><MapView markers={marker} onPick={pick} height={260} center={[f.latitude, f.longitude]} zoom={14} fit={false} testId="store-map" /></div>
        </div>
        <Field label="Vĩ độ" error={err.lat}><input type="number" step="0.000001" value={f.latitude} onChange={(e) => set('latitude', e.target.valueAsNumber)} /></Field>
        <Field label="Kinh độ" error={err.lng}><input type="number" step="0.000001" value={f.longitude} onChange={(e) => set('longitude', e.target.valueAsNumber)} /></Field>
        <div className="full row" style={{ gap: 24 }}>
          <Toggle checked={f.status === 'OPEN'} onChange={(v) => set('status', v ? 'OPEN' : 'TEMPORARILY_CLOSED')} label="Đang mở cửa" />
          <Toggle checked={f.supports_pickup} onChange={(v) => set('supports_pickup', v)} label="Hỗ trợ tự lấy" />
          <Toggle checked={f.supports_delivery} onChange={(v) => set('supports_delivery', v)} label="Hỗ trợ giao hàng" />
        </div>
        {err.mode && <div className="field-error full">{err.mode}</div>}
        <div className="full">
          <span className="field-label">Giờ mở cửa (áp dụng cả tuần)</span>
          {/* shortcut: backend chỉ lưu một khung giờ chung (hours[0]); khi backend hỗ trợ từng ngày thì quay lại bảng 7 ngày. */}
          <div className="row" style={{ marginTop: 6, maxWidth: 360 }}>
            <input type="time" aria-label="Giờ mở cửa" data-testid="store-open" value={f.hours?.[0]?.open ?? ''} onChange={(e) => set('hours', (f.hours ?? []).map((h) => ({ ...h, open: e.target.value })))} style={{ flex: 1 }} />
            <span>–</span>
            <input type="time" aria-label="Giờ đóng cửa" data-testid="store-close" value={f.hours?.[0]?.close ?? ''} onChange={(e) => set('hours', (f.hours ?? []).map((h) => ({ ...h, close: e.target.value })))} style={{ flex: 1 }} />
          </div>
          <small className="muted">{DAYS[0]} – {DAYS[6]}</small>
          {err.hours && <div className="field-error">{err.hours}</div>}
        </div>
      </div>
    </Modal>
  );
}
