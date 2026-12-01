import { useMemo, useState } from 'react';
import { A, api, items, type Shipper } from '../api';
import { MapView } from '../map';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, Stars, Thumb, Toggle, errMsg, useFetch, useUi } from '../ui';

export default function Shippers() {
  const { toast, confirm } = useUi();
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/shippers`).then((r) => items<Shipper>(r)), [], 10000);
  const [edit, setEdit] = useState<Shipper | 'new' | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');

  async function remove(s: Shipper) {
    if (!(await confirm({ title: `Xóa shipper "${s.name}"?`, message: 'Shipper đã từng giao đơn sẽ không xóa được; hãy ngừng hoạt động thay vì xóa.' }))) return;
    try { await api.del(`${A}/shippers/${s.id}`); toast('Đã xóa shipper'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }
  async function patch(s: Shipper, p: Partial<Shipper>) {
    try { await api.patch(`${A}/shippers/${s.id}`, p); toast('Đã cập nhật'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }
  const markers = useMemo(() => (data ?? []).filter((s) => s.latitude != null && s.longitude != null).map((s) => ({
    id: String(s.id), lat: s.latitude!, lng: s.longitude!, kind: (s.online ? 'shipper-online' : 'shipper-offline') as 'shipper-online' | 'shipper-offline', label: s.name,
  })), [data]);

  return (
    <>
      <PageHead title="Shipper" sub="Quản lý tài xế giao hàng" actions={
        <>
          <div className="tabs" style={{ margin: 0, border: 0 }}>
            <button className={`tab ${view === 'list' ? 'on' : ''}`} onClick={() => setView('list')}>Danh sách</button>
            <button className={`tab ${view === 'map' ? 'on' : ''}`} onClick={() => setView('map')}>Bản đồ</button>
          </div>
          <button className="btn btn-primary" data-testid="new-shipper" onClick={() => setEdit('new')}>＋ Thêm shipper</button>
        </>
      } />
      {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : !data?.length ? <Empty text="Chưa có shipper" /> : view === 'map' ? (
        <div className="card" style={{ padding: 8 }}><MapView markers={markers} height={560} testId="shippers-map" /></div>
      ) : (
        <div className="card card-flush"><div className="table-wrap"><table className="tbl" data-testid="shippers-table">
          <thead><tr><th>Shipper</th><th>Phương tiện</th><th>Đánh giá</th><th>Đơn hôm nay</th><th>Tổng đơn</th><th>Vị trí</th><th>Online</th><th>Hoạt động</th><th /></tr></thead>
          <tbody>{data.map((s) => (
            <tr key={s.id}>
              <td><div className="cell-prod"><Thumb src={s.avatar_url} name={s.name} /><div><b>{s.name}</b><br /><small className="muted">{s.phone}</small></div></div></td>
              <td>{s.vehicle_type ?? '—'}<br /><small className="muted mono">{s.plate_number}</small></td>
              <td><Stars value={s.rating} /></td>
              <td>{s.jobs_today ?? 0}</td>
              <td>{s.jobs_total ?? 0}</td>
              <td><small className="muted mono">{s.latitude != null ? `${s.latitude.toFixed(4)}, ${s.longitude?.toFixed(4)}` : '—'}</small></td>
              <td><Chip tone={s.online ? 'green' : 'gray'}>{s.online ? 'Online' : 'Offline'}</Chip></td>
              <td><Toggle checked={s.active !== false} onChange={(v) => patch(s, { active: v })} /></td>
              <td className="actions"><button className="btn btn-sm" onClick={() => setEdit(s)}>Sửa</button><button className="btn btn-sm btn-danger" onClick={() => remove(s)}>Xóa</button></td>
            </tr>
          ))}</tbody>
        </table></div></div>
      )}
      {edit && <ShipperForm shipper={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </>
  );
}

type Form = { name: string; phone: string; password: string; vehicle_type: string; plate_number: string; active: boolean; online: boolean; latitude: number | null; longitude: number | null };

function ShipperForm({ shipper, onClose, onSaved }: { shipper: Shipper | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Form>({
    name: shipper?.name ?? '', phone: shipper?.phone ?? '', password: '', vehicle_type: shipper?.vehicle_type ?? 'Xe máy', plate_number: shipper?.plate_number ?? '',
    active: shipper?.active !== false, online: !!shipper?.online, latitude: shipper?.latitude ?? null, longitude: shipper?.longitude ?? null,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const marker = useMemo(() => (f.latitude != null && f.longitude != null ? [{ id: 'p', lat: f.latitude, lng: f.longitude, kind: 'pin' as const, label: f.name || 'Shipper' }] : []), [f.latitude, f.longitude, f.name]);
  const pick = useMemo(() => (lat: number, lng: number) => setF((x) => ({ ...x, latitude: +lat.toFixed(6), longitude: +lng.toFixed(6) })), []);

  async function save() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập họ tên';
    if (!/^0\d{9}$/.test(f.phone.trim())) e.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0';
    if (!shipper && f.password.length < 6) e.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (shipper && f.password && f.password.length < 6) e.password = 'Mật khẩu tối thiểu 6 ký tự';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body: Record<string, unknown> = {
      name: f.name.trim(), phone: f.phone.trim(), vehicle_type: f.vehicle_type, plate_number: f.plate_number.trim() || null,
      active: f.active, online: f.online, latitude: f.latitude, longitude: f.longitude,
    };
    if (f.password) body.password = f.password;
    try {
      if (shipper) await api.patch(`${A}/shippers/${shipper.id}`, body); else await api.post(`${A}/shippers`, body);
      toast('Đã lưu shipper'); onSaved();
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }

  return (
    <Modal wide title={shipper ? `Sửa: ${shipper.name}` : 'Thêm shipper'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy} data-testid="shipper-save" onClick={save}>Lưu</button></>}>
      <div className="form-grid">
        <Field label="Họ tên *" error={err.name}><input data-testid="shipper-name" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Số điện thoại *" error={err.phone}><input data-testid="shipper-phone" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label={shipper ? 'Đặt lại mật khẩu' : 'Mật khẩu *'} error={err.password} hint={shipper ? 'Để trống nếu không đổi' : undefined}><input data-testid="shipper-password" type="password" autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} /></Field>
        <Field label="Phương tiện"><select value={f.vehicle_type} onChange={(e) => set('vehicle_type', e.target.value)}><option>Xe máy</option><option>Xe điện</option><option>Xe đạp</option></select></Field>
        <Field label="Biển số"><input value={f.plate_number} onChange={(e) => set('plate_number', e.target.value)} /></Field>
        <div className="field"><span className="field-label">Trạng thái</span><div className="row" style={{ gap: 20, paddingTop: 6 }}>
          <Toggle checked={f.active} onChange={(v) => set('active', v)} label="Hoạt động" /><Toggle checked={f.online} onChange={(v) => set('online', v)} label="Online" /></div></div>
        <div className="full"><span className="field-label">Vị trí hiện tại (bấm bản đồ để đặt)</span>
          <div style={{ marginTop: 6 }}><MapView markers={marker} onPick={pick} height={230} center={[f.latitude ?? 10.7769, f.longitude ?? 106.7009]} zoom={13} fit={false} testId="shipper-map" /></div></div>
      </div>
    </Modal>
  );
}
