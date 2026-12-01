/** Bảng CRUD dùng lại cho bến, tuyến, xe, loại xe, khuyến mãi, chuyến. */
import { useState, type ReactNode } from 'react';
import { Alert, Spinner, Empty } from '../components/Shared';
import { AMENITIES, errMsg, listOf, Modal, Pager, raw, useLoad } from './lib';

type Row = Record<string, any>;

export interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'bool' | 'amenities' | 'datetime' | 'textarea';
  options?: [string, string][];
  createOnly?: boolean;
  full?: boolean;
  required?: boolean;
  placeholder?: string;
}

export interface Column {
  key: string;
  label: string;
  render?: (r: Row) => ReactNode;
}

const toLocalInput = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function FieldInput({ f, value, onChange }: { f: FieldDef; value: any; onChange: (v: any) => void }) {
  switch (f.type) {
    case 'bool':
      return (
        <label className="field check">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>{f.label}</span>
        </label>
      );
    case 'select':
      return (
        <label className="field">
          <span>{f.label}</span>
          <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={f.required}>
            <option value="">— Chọn —</option>
            {f.options?.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      );
    case 'amenities': {
      const cur: string[] = value ?? [];
      return (
        <div className="field full">
          <span>{f.label}</span>
          <div className="chips">
            {Object.entries(AMENITIES).map(([k, l]) => (
              <button
                type="button"
                key={k}
                className={'chip' + (cur.includes(k) ? ' active' : '')}
                onClick={() => onChange(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k])}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      );
    }
    case 'datetime':
      return (
        <label className="field">
          <span>{f.label}</span>
          <input
            type="datetime-local"
            value={toLocalInput(value)}
            required={f.required}
            onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
          />
        </label>
      );
    case 'textarea':
      return (
        <label className="field full">
          <span>{f.label}</span>
          <textarea rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
    case 'number':
      return (
        <label className="field">
          <span>{f.label}</span>
          <input
            type="number"
            value={value ?? ''}
            required={f.required}
            step="any"
            onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </label>
      );
    default:
      return (
        <label className="field">
          <span>{f.label}</span>
          <input value={value ?? ''} required={f.required} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
  }
}

export function EditForm({
  title,
  fields,
  initial,
  onSave,
  onClose,
  extra,
}: {
  title: string;
  fields: FieldDef[];
  initial: Row;
  onSave: (v: Row) => Promise<void>;
  onClose: () => void;
  extra?: (v: Row, set: (patch: Row) => void) => ReactNode;
}) {
  const [v, setV] = useState<Row>(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} wide={!!extra}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr('');
          try {
            await onSave(v);
          } catch (x) {
            setErr(errMsg(x));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          {fields
            .map((f) => (
              <div key={f.key} className={f.full || f.type === 'textarea' ? 'full' : ''}>
                <FieldInput
                  f={f}
                  value={v[f.key]}
                  onChange={(x) => setV((o) => ({ ...o, [f.key]: x }))}
                />
              </div>
            ))}
        </div>
        {extra?.(v, (p) => setV((o) => ({ ...o, ...p })))}
        {err && <Alert>{err}</Alert>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Hủy
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Crud({
  title,
  path,
  columns,
  fields,
  idKey = 'id',
  defaults = {},
  params,
  size = 20,
  searchable,
  rowActions,
  noDelete,
  noCreate,
  clean,
  extraForm,
}: {
  title: string;
  path: string;
  columns: Column[];
  fields: FieldDef[];
  idKey?: string;
  defaults?: Row;
  params?: Record<string, unknown>;
  size?: number;
  searchable?: boolean;
  rowActions?: (r: Row, reload: () => void) => ReactNode;
  noDelete?: boolean;
  noCreate?: boolean;
  clean?: (v: Row) => Row;
  extraForm?: (v: Row, set: (patch: Row) => void) => ReactNode;
}) {
  const [page, setPage] = useState(0);
  const [q, setQ] = useState('');
  const [qIn, setQIn] = useState('');
  const [edit, setEdit] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState('');
  const pk = JSON.stringify(params ?? {});
  const { data, error, loading, reload } = useLoad(
    () => raw<unknown>(`/admin${path}`, 'GET', undefined, { page, size, q, ...params }),
    [path, page, size, q, pk],
  );
  const rows = listOf<Row>(data);
  const total = (data as { total?: number } | null)?.total;

  const save = async (v: Row) => {
    const body = clean ? clean(v) : v;
    if (creating) await raw(`/admin${path}`, 'POST', body);
    else await raw(`/admin${path}/${encodeURIComponent(edit![idKey])}`, 'PUT', body);
    setEdit(null);
    setCreating(false);
    setMsg('Đã lưu.');
    reload();
  };

  const del = async (r: Row) => {
    if (!window.confirm(`Xóa "${r[idKey]}"? Thao tác này không hoàn tác được.`)) return;
    try {
      await raw(`/admin${path}/${encodeURIComponent(r[idKey])}`, 'DELETE');
      setMsg('Đã xóa.');
      reload();
    } catch (e) {
      setMsg('');
      window.alert(errMsg(e));
    }
  };

  return (
    <div>
      <div className="row spread wrap-row">
        <h1>{title}</h1>
        {!noCreate && (
          <button
            className="btn primary"
            onClick={() => {
              setCreating(true);
              setEdit({ ...defaults });
            }}
          >
            + Thêm mới
          </button>
        )}
      </div>
      {searchable && (
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setQ(qIn);
          }}
        >
          <label className="field">
            <span>Tìm kiếm (gõ không dấu cũng được)</span>
            <input value={qIn} onChange={(e) => setQIn(e.target.value)} />
          </label>
          <button className="btn navy">Tìm</button>
        </form>
      )}
      {msg && <Alert kind="success">{msg}</Alert>}
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>Chưa có dữ liệu.</Empty>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[idKey]}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>
                  ))}
                  <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                    {rowActions?.(r, reload)}
                    <button
                      className="btn small"
                      onClick={() => {
                        setCreating(false);
                        setEdit({ ...r });
                      }}
                    >
                      Sửa
                    </button>{' '}
                    {!noDelete && (
                      <button className="btn small danger" onClick={() => del(r)}>
                        Xóa
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total != null && <Pager page={page} size={size} total={total} onPage={setPage} />}
      {edit && (
        <EditForm
          title={creating ? `Thêm: ${title}` : `Sửa: ${edit[idKey]}`}
          fields={fields.filter((f) => creating || !f.createOnly)}
          initial={edit}
          onSave={save}
          onClose={() => {
            setEdit(null);
            setCreating(false);
          }}
          extra={extraForm}
        />
      )}
    </div>
  );
}

