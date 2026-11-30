import { useRef, useState } from 'react';
import { A, api, items } from '../api';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, Thumb, Toggle, errMsg, slugify, useFetch, useUi } from '../ui';

interface Cat { id: string; name: string; sort_order: number; image_url?: string | null; active: boolean }

export default function Categories() {
  const { toast, confirm } = useUi();
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/categories`).then((r) => items<Cat>(r)), []);
  const [edit, setEdit] = useState<Cat | 'new' | null>(null);

  async function remove(c: Cat) {
    if (!(await confirm({ title: `Xóa danh mục "${c.name}"?`, message: 'Danh mục đang có sản phẩm sẽ không xóa được; hãy chuyển sang ngừng hoạt động.' }))) return;
    try { await api.del(`${A}/categories/${c.id}`); toast('Đã xóa danh mục'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }
  async function setActive(c: Cat, v: boolean) {
    try { await api.patch(`${A}/categories/${c.id}`, { active: v }); toast('Đã cập nhật'); reload(); } catch (e) { toast(errMsg(e), 'err'); }
  }

  return (
    <>
      <PageHead title="Danh mục" sub="Nhóm sản phẩm hiển thị trên menu khách hàng" actions={<button className="btn btn-primary" data-testid="new-category" onClick={() => setEdit('new')}>＋ Thêm danh mục</button>} />
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : !data?.length ? <Empty text="Chưa có danh mục" /> : (
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Danh mục</th><th>Thứ tự</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>
              {[...data].sort((a, b) => a.sort_order - b.sort_order).map((c) => (
                <tr key={c.id}>
                  <td><div className="cell-prod"><Thumb src={c.image_url} name={c.name} /><div><b>{c.name}</b><br /><small className="muted mono">{c.id}</small></div></div></td>
                  <td>{c.sort_order}</td>
                  <td><div className="row"><Toggle checked={c.active} onChange={(v) => setActive(c, v)} /><Chip tone={c.active ? 'green' : 'gray'}>{c.active ? 'Hoạt động' : 'Ngừng'}</Chip></div></td>
                  <td className="actions"><button className="btn btn-sm" onClick={() => setEdit(c)}>Sửa</button><button className="btn btn-sm btn-danger" onClick={() => remove(c)}>Xóa</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {edit && <CatForm cat={edit === 'new' ? null : edit} next={(data?.length ?? 0) + 1} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </>
  );
}

function CatForm({ cat, next, onClose, onSaved }: { cat: Cat | null; next: number; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Cat>(cat ?? { id: '', name: '', sort_order: next, image_url: '', active: true });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function save() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập tên danh mục';
    if (!(f.sort_order >= 0)) e.sort_order = 'Thứ tự không hợp lệ';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = { name: f.name.trim(), sort_order: f.sort_order, image_url: f.image_url || null, active: f.active };
    try {
      if (cat) await api.patch(`${A}/categories/${cat.id}`, body); else await api.post(`${A}/categories`, { id: slugify(f.name), ...body });
      toast('Đã lưu danh mục'); onSaved();
    } catch (x) { toast(errMsg(x), 'err'); } finally { setBusy(false); }
  }
  return (
    <Modal title={cat ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy} data-testid="category-save" onClick={save}>Lưu</button></>}>
      <div className="form-grid">
        <Field label="Tên danh mục *" error={err.name}><input data-testid="category-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Thứ tự hiển thị" error={err.sort_order}><input type="number" min={0} value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: e.target.valueAsNumber })} /></Field>
        <div className="field full"><span className="field-label">Ảnh danh mục</span>
          <div className="upload-box"><Thumb src={f.image_url} name={f.name} size={64} />
            <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
              const fl = e.target.files?.[0]; if (!fl) return;
              if (fl.size > 2 * 1024 * 1024) return toast('Ảnh tối đa 2MB', 'err');
              try { setF({ ...f, image_url: await api.upload(fl) }); } catch (x) { toast(errMsg(x), 'err'); }
            }} />
            <button type="button" className="btn btn-sm" onClick={() => file.current?.click()}>Tải ảnh lên</button></div></div>
        <div className="full"><Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Đang hoạt động" /></div>
      </div>
    </Modal>
  );
}
