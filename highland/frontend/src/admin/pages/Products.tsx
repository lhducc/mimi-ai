import { useMemo, useRef, useState } from 'react';
import { A, api, items } from '../api';
import { Chip, Empty, ErrorBox, Field, Loading, Modal, PageHead, Thumb, Toggle, errMsg, num, slugify, useFetch, useUi, vnd } from '../ui';

interface Size { code: string; label: string; extra_price: number }
interface Product {
  id: string;
  name: string;
  description?: string | null;
  category_id: string;
  base_price: number;
  image_url?: string | null;
  available: boolean;
  featured?: boolean;
  sizes?: Size[];
  option_group_ids?: string[];
}
interface Cat { id: string; name: string }
interface Group { id: string; name: string }

export default function Products() {
  const { toast, confirm } = useUi();
  const prods = useFetch(() => api.get(`${A}/products`).then((r) => items<Product>(r)), []);
  const cats = useFetch(() => api.get(`${A}/categories`).then((r) => items<Cat>(r)), []);
  const groups = useFetch(() => api.get(`${A}/option-groups`).then((r) => items<Group>(r)), []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [edit, setEdit] = useState<Product | 'new' | null>(null);

  const catName = (id: string) => cats.data?.find((c) => c.id === id)?.name ?? id;
  const rows = useMemo(() => {
    const nq = slugify(q);
    return (prods.data ?? []).filter((p) => (!cat || p.category_id === cat) && (!nq || slugify(p.name).includes(nq) || p.id.includes(nq)));
  }, [prods.data, q, cat]);

  async function toggle(p: Product, patch: Partial<Product>) {
    try {
      await api.patch(`${A}/products/${p.id}`, patch);
      prods.setData((d) => (d ?? []).map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
      toast('Đã cập nhật');
    } catch (e) { toast(errMsg(e), 'err'); }
  }
  async function remove(p: Product) {
    if (!(await confirm({ title: `Xóa sản phẩm "${p.name}"?`, message: 'Thao tác không thể hoàn tác. Nếu sản phẩm đã có trong đơn hàng, hãy tắt "Đang bán" thay vì xóa.', confirmLabel: 'Xóa sản phẩm' }))) return;
    try {
      await api.del(`${A}/products/${p.id}`);
      toast('Đã xóa sản phẩm');
      prods.reload();
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  return (
    <>
      <PageHead title="Sản phẩm" sub={`${prods.data?.length ?? 0} sản phẩm trong thực đơn`} actions={
        <button className="btn btn-primary" data-testid="new-product" onClick={() => setEdit('new')}>＋ Thêm sản phẩm</button>
      } />
      <div className="toolbar">
        <input className="search" placeholder="Tìm sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="product-search" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Danh mục" data-testid="product-cat-filter">
          <option value="">Mọi danh mục</option>
          {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card card-flush">
        {prods.loading && !prods.data ? <Loading /> : prods.error && !prods.data ? <ErrorBox error={prods.error} onRetry={prods.reload} /> : rows.length === 0 ? <Empty text="Không có sản phẩm" hint="Thêm sản phẩm mới hoặc đổi bộ lọc" /> : (
          <div className="table-wrap">
            <table className="tbl" data-testid="products-table">
              <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th className="right">Giá gốc</th><th>Size</th><th>Nổi bật</th><th>Đang bán</th><th /></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} data-testid={`product-row-${p.id}`}>
                    <td><div className="cell-prod"><Thumb src={p.image_url} name={p.name} /><div><b>{p.name}</b><br /><small className="muted mono">{p.id}</small></div></div></td>
                    <td>{catName(p.category_id)}</td>
                    <td className="right">{vnd(p.base_price)}</td>
                    <td>{(p.sizes ?? []).map((s) => s.code).join(' · ') || '—'}</td>
                    <td><Toggle checked={!!p.featured} onChange={(v) => toggle(p, { featured: v })} /></td>
                    <td><Toggle checked={p.available} onChange={(v) => toggle(p, { available: v })} testId={`avail-${p.id}`} /></td>
                    <td className="actions">
                      <button className="btn btn-sm" data-testid={`edit-${p.id}`} onClick={() => setEdit(p)}>Sửa</button>
                      <button className="btn btn-sm btn-danger" data-testid={`delete-${p.id}`} onClick={() => remove(p)}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {edit && (
        <ProductForm
          product={edit === 'new' ? null : edit} cats={cats.data ?? []} groups={groups.data ?? []}
          onClose={() => setEdit(null)} onSaved={() => { setEdit(null); prods.reload(); }}
        />
      )}
    </>
  );
}

function ProductForm({ product, cats, groups, onClose, onSaved }: { product: Product | null; cats: Cat[]; groups: Group[]; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [f, setF] = useState<Product>(product ?? {
    id: '', name: '', description: '', category_id: cats[0]?.id ?? '', base_price: 0, image_url: '', available: true, featured: false,
    sizes: [{ code: 'M', label: 'Vừa', extra_price: 0 }], option_group_ids: [],
  });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF((x) => ({ ...x, [k]: v }));
  const sizes = f.sizes ?? [];

  async function upload(file0?: File) {
    if (!file0) return;
    if (file0.size > 2 * 1024 * 1024) { toast('Ảnh tối đa 2MB', 'err'); return; }
    if (!/^image\/(jpeg|png|webp)$/.test(file0.type)) { toast('Chỉ nhận ảnh JPG, PNG hoặc WebP', 'err'); return; }
    setUp(true);
    try { set('image_url', await api.upload(file0)); toast('Đã tải ảnh lên'); } catch (e) { toast(errMsg(e), 'err'); } finally { setUp(false); }
  }

  function validate() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Nhập tên sản phẩm';
    if (!f.category_id) e.category_id = 'Chọn danh mục';
    if (!(f.base_price >= 0) || Number.isNaN(f.base_price)) e.base_price = 'Giá không hợp lệ';
    const codes = new Set<string>();
    sizes.forEach((s, i) => {
      if (!s.code.trim() || !s.label.trim()) e[`size${i}`] = 'Mỗi size cần mã và tên';
      else if (codes.has(s.code.trim())) e[`size${i}`] = 'Mã size bị trùng';
      codes.add(s.code.trim());
    });
    setErrs(e);
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (!validate()) return;
    setBusy(true);
    const body = {
      name: f.name.trim(), description: f.description || null, category_id: f.category_id, base_price: Math.round(f.base_price),
      image_url: f.image_url || null, available: f.available, featured: !!f.featured,
      sizes: sizes.map((s) => ({ code: s.code.trim(), label: s.label.trim(), extra_price: Math.round(s.extra_price || 0) })),
      option_group_ids: f.option_group_ids ?? [],
    };
    try {
      if (product) await api.patch(`${A}/products/${product.id}`, body);
      else await api.post(`${A}/products`, { id: slugify(f.name), ...body });
      toast(product ? 'Đã lưu sản phẩm' : 'Đã tạo sản phẩm');
      onSaved();
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  }

  const toggleGroup = (id: string) => set('option_group_ids', (f.option_group_ids ?? []).includes(id) ? (f.option_group_ids ?? []).filter((x) => x !== id) : [...(f.option_group_ids ?? []), id]);

  return (
    <Modal wide title={product ? `Sửa: ${product.name}` : 'Thêm sản phẩm'} onClose={onClose} footer={
      <><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={busy || up} data-testid="product-save" onClick={save}>{busy ? 'Đang lưu…' : 'Lưu sản phẩm'}</button></>
    }>
      <div className="form-grid">
        <Field label="Tên sản phẩm *" error={errs.name}><input data-testid="product-name" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Danh mục *" error={errs.category_id}>
          <select data-testid="product-category" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">— Chọn —</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Giá gốc (₫) *" error={errs.base_price}><input data-testid="product-price" type="number" min={0} step={1000} value={f.base_price} onChange={(e) => set('base_price', e.target.valueAsNumber)} /></Field>
        <div className="field">
          <span className="field-label">Ảnh sản phẩm</span>
          <div className="upload-box">
            <Thumb src={f.image_url} name={f.name} size={64} />
            <div>
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" data-testid="product-image" hidden onChange={(e) => upload(e.target.files?.[0])} />
              <button type="button" className="btn btn-sm" disabled={up} onClick={() => file.current?.click()}>{up ? 'Đang tải…' : 'Tải ảnh lên'}</button>
              <div className="field-hint">JPG/PNG/WebP, tối đa 2MB</div>
            </div>
          </div>
        </div>
        <Field label="Mô tả" className="full"><textarea value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
        <div className="full">
          <div className="card-title"><span className="field-label">Kích cỡ (size)</span>
            <button type="button" className="btn btn-sm" onClick={() => set('sizes', [...sizes, { code: '', label: '', extra_price: 0 }])}>＋ Thêm size</button></div>
          <table className="mini-table"><thead><tr><th>Mã</th><th>Tên hiển thị</th><th>Phụ thu (₫)</th><th /></tr></thead><tbody>
            {sizes.map((s, i) => (
              <tr key={i}>
                <td><input aria-label="Mã size" value={s.code} onChange={(e) => set('sizes', sizes.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)))} style={{ width: 80 }} /></td>
                <td><input aria-label="Tên size" value={s.label} onChange={(e) => set('sizes', sizes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /></td>
                <td><input aria-label="Phụ thu" type="number" min={0} step={1000} value={s.extra_price} onChange={(e) => set('sizes', sizes.map((x, j) => (j === i ? { ...x, extra_price: e.target.valueAsNumber } : x)))} /></td>
                <td><button type="button" className="icon-btn" aria-label="Xóa size" onClick={() => set('sizes', sizes.filter((_, j) => j !== i))}>✕</button></td>
              </tr>
            ))}
          </tbody></table>
          {Object.entries(errs).filter(([k]) => k.startsWith('size')).map(([k, v]) => <div key={k} className="field-error">{v}</div>)}
          {sizes.length === 0 && <small className="muted">Chưa có size: sản phẩm bán một cỡ duy nhất ({num(f.base_price)}₫).</small>}
        </div>
        <div className="full">
          <span className="field-label">Nhóm tùy chọn / topping</span>
          <div className="check-list" style={{ marginTop: 6 }}>
            {groups.length === 0 && <small className="muted">Chưa có nhóm tùy chọn nào</small>}
            {groups.map((g) => {
              const on = (f.option_group_ids ?? []).includes(g.id);
              return <label key={g.id} className={`check-pill ${on ? 'on' : ''}`}><input type="checkbox" checked={on} onChange={() => toggleGroup(g.id)} />{on ? '✓ ' : ''}{g.name}</label>;
            })}
          </div>
        </div>
        <div className="full row" style={{ gap: 28 }}>
          <Toggle checked={f.available} onChange={(v) => set('available', v)} label="Đang bán" testId="product-available" />
          <Toggle checked={!!f.featured} onChange={(v) => set('featured', v)} label="Sản phẩm nổi bật" testId="product-featured" />
          {product && <Chip tone="gray">ID: {product.id}</Chip>}
        </div>
      </div>
    </Modal>
  );
}
