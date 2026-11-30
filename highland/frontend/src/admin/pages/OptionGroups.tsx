import { useState } from 'react';
import { A, api, items } from '../api';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, Toggle, errMsg, slugify, useFetch, useUi, vnd } from '../ui';

interface Opt { id?: string; is_default?: boolean; name: string; extra_price: number; available: boolean }
interface Group { id: string; name: string; required: boolean; min_select: number; max_select: number; items: Opt[] }

export default function OptionGroups() {
  const { toast, confirm } = useUi();
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/option-groups`).then((r) => items<Group>(r)), []);
  const [edit, setEdit] = useState<Group | 'new' | null>(null);

  async function remove(g: Group) {
    if (!(await confirm({ title: `Xóa nhóm "${g.name}"?`, message: 'Nhóm đang gắn với sản phẩm sẽ không xóa được.' }))) return;
    try { await api.del(`${A}/option-groups/${g.id}`); toast('Đã xóa nhóm'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }

  return (
    <>
      <PageHead title="Topping & tùy chọn" sub="Nhóm tùy chọn gắn vào sản phẩm (đường, đá, topping…)" actions={<button className="btn btn-primary" data-testid="new-group" onClick={() => setEdit('new')}>＋ Thêm nhóm</button>} />
      {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : !data?.length ? <Empty text="Chưa có nhóm tùy chọn" /> : (
        <div className="grid-3">
          {data.map((g) => (
            <div className="card" key={g.id}>
              <div className="card-title"><h2>{g.name}</h2><Chip tone={g.required ? 'red' : 'gray'}>{g.required ? 'Bắt buộc' : 'Tùy chọn'}</Chip></div>
              <small className="muted">Chọn {g.min_select}–{g.max_select}</small>
              <ul className="items-list" style={{ marginTop: 8 }}>
                {g.items?.map((o, i) => (
                  <li key={o.id ?? i}><span style={{ opacity: o.available ? 1 : .5 }}>{o.name}{!o.available && ' (hết)'}</span><span className="muted">{o.extra_price ? `+${vnd(o.extra_price)}` : 'Miễn phí'}</span></li>
                ))}
              </ul>
              <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                <button className="btn btn-sm" onClick={() => setEdit(g)}>Sửa</button>
                <button className="btn btn-sm btn-danger" onClick={() => remove(g)}>Xóa</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {edit && <GroupForm group={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </>
  );
}

function GroupForm({ group, onClose, onSaved }: { group: Group | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Group>(group ?? { id: '', name: '', required: false, min_select: 0, max_select: 1, items: [{ name: '', extra_price: 0, available: true }] });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const setItem = (i: number, p: Partial<Opt>) => setF({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  async function save() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập tên nhóm';
    if (f.max_select < 1) e.max = 'Tối đa phải ≥ 1';
    if (f.min_select > f.max_select) e.min = 'Tối thiểu không được lớn hơn tối đa';
    if (f.required && f.min_select < 1) e.min = 'Nhóm bắt buộc cần tối thiểu ≥ 1';
    if (f.items.length === 0) e.items = 'Cần ít nhất một lựa chọn';
    else if (f.items.some((o) => !o.name.trim())) e.items = 'Mỗi lựa chọn cần có tên';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = { name: f.name.trim(), required: f.required, min_select: f.min_select, max_select: f.max_select, items: f.items.map((o) => ({ ...(o.id ? { id: o.id } : {}), name: o.name.trim(), extra_price: Math.round(o.extra_price || 0), available: o.available, is_default: !!o.is_default })) };
    try {
      if (group) await api.patch(`${A}/option-groups/${group.id}`, body); else await api.post(`${A}/option-groups`, { id: slugify(f.name), ...body });
      toast('Đã lưu nhóm tùy chọn'); onSaved();
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }
  return (
    <Modal wide title={group ? `Sửa: ${group.name}` : 'Thêm nhóm tùy chọn'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy} data-testid="group-save" onClick={save}>Lưu</button></>}>
      <div className="form-grid">
        <Field label="Tên nhóm *" error={err.name}><input data-testid="group-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="field"><span className="field-label">&nbsp;</span><Toggle checked={f.required} onChange={(v) => setF({ ...f, required: v, min_select: v ? Math.max(1, f.min_select) : f.min_select })} label="Bắt buộc chọn" /></div>
        <Field label="Chọn tối thiểu" error={err.min}><input type="number" min={0} value={f.min_select} onChange={(e) => setF({ ...f, min_select: e.target.valueAsNumber })} /></Field>
        <Field label="Chọn tối đa" error={err.max}><input type="number" min={1} value={f.max_select} onChange={(e) => setF({ ...f, max_select: e.target.valueAsNumber })} /></Field>
        <div className="full">
          <div className="card-title"><span className="field-label">Các lựa chọn</span><button type="button" className="btn btn-sm" onClick={() => setF({ ...f, items: [...f.items, { name: '', extra_price: 0, available: true }] })}>＋ Thêm lựa chọn</button></div>
          <table className="mini-table"><thead><tr><th>Tên</th><th>Phụ thu (₫)</th><th>Còn hàng</th><th /></tr></thead><tbody>
            {f.items.map((o, i) => (
              <tr key={i}>
                <td><input aria-label="Tên lựa chọn" value={o.name} onChange={(e) => setItem(i, { name: e.target.value })} /></td>
                <td><input aria-label="Phụ thu" type="number" min={0} step={1000} value={o.extra_price} onChange={(e) => setItem(i, { extra_price: e.target.valueAsNumber })} /></td>
                <td><Toggle checked={o.available} onChange={(v) => setItem(i, { available: v })} /></td>
                <td><button type="button" className="icon-btn" aria-label="Xóa lựa chọn" onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody></table>
          {err.items && <div className="field-error">{err.items}</div>}
        </div>
      </div>
    </Modal>
  );
}

