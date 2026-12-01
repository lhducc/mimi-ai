import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, getToken } from '../../api/client';
import MapView, { type MapMarker } from '../../components/MapView';
import { Alert, Empty, Spinner } from '../../components/Shared';
import { dt, errMsg, listOf, Modal, Pager, raw, routeName, useLoad } from '../lib';

type O = Record<string, any>;

function ReadList({
  title,
  path,
  columns,
  filters = [],
  detailPath,
}: {
  title: string;
  path: string;
  columns: [string, (r: O) => ReactNode][];
  filters?: { key: string; label: string; options?: [string, string][] }[];
  detailPath?: (r: O) => string;
}) {
  const [f, setF] = useState<O>({});
  const [applied, setApplied] = useState<O>({});
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<O | null>(null);
  const size = 20;
  const { data, error, loading } = useLoad(() => raw<unknown>(path, 'GET', undefined, { ...applied, page, size }), [applied, page, path]);
  const rows = listOf<O>(data);
  return (
    <div>
      <h1>{title}</h1>
      {filters.length > 0 && (
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setApplied(f);
          }}
        >
          {filters.map((x) => (
            <label className="field" key={x.key}>
              <span>{x.label}</span>
              {x.options ? (
                <select value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.value })}>
                  <option value="">Tất cả</option>
                  {x.options.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : (
                <input value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} />
              )}
            </label>
          ))}
          <button className="btn navy">Lọc</button>
        </form>
      )}
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>Không có dữ liệu.</Empty>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map(([h]) => (
                  <th key={h}>{h}</th>
                ))}
                {detailPath && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id ?? i}>
                  {columns.map(([h, fn]) => (
                    <td key={h}>{fn(r)}</td>
                  ))}
                  {detailPath && (
                    <td>
                      <button
                        className="btn small"
                        onClick={async () => {
                          try {
                            setDetail(await raw<O>(detailPath(r)));
                          } catch (e) {
                            window.alert(errMsg(e));
                          }
                        }}
                      >
                        Chi tiết
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} size={size} total={(data as O | null)?.total ?? 0} onPage={setPage} />
      {detail && (
        <Modal title="Chi tiết" onClose={() => setDetail(null)} wide>
          <dl className="kv">
            {Object.entries(detail).map(([k, v]) => (
              <FragmentRow key={k} k={k} v={v} />
            ))}
          </dl>
        </Modal>
      )}
    </div>
  );
}

function FragmentRow({ k, v }: { k: string; v: unknown }) {
  return (
    <>
      <dt>{k}</dt>
      <dd className="mono" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v ?? '')}
      </dd>
    </>
  );
}

const ROLES: [string, string][] = [
  ['CUSTOMER', 'Khách'],
  ['STAFF', 'Phòng vé'],
  ['DRIVER', 'Tài xế'],
  ['ADMIN', 'Admin'],
];

export const Users = () => (
  <ReadList
    title="Người dùng"
    path="/admin/users"
    filters={[
      { key: 'q', label: 'Tên / SĐT' },
      { key: 'role', label: 'Vai trò', options: ROLES },
    ]}
    detailPath={(r) => `/admin/users/${r.id}`}
    columns={[
      ['Tên', (r) => r.name],
      ['SĐT', (r) => r.phone],
      ['Vai trò', (r) => ROLES.find((x) => x[0] === r.role)?.[1] ?? r.role],
      ['Hạng', (r) => r.tier ?? ''],
      ['Điểm', (r) => r.points ?? ''],
    ]}
  />
);

export const Reviews = () => (
  <ReadList
    title="Đánh giá"
    path="/admin/reviews"
    columns={[
      ['Tuyến', (r) => r.route_name ?? routeName(r) ?? r.route_id],
      ['Sao', (r) => `${r.rating} ★`],
      ['Nhận xét', (r) => r.comment],
      ['Nhãn', (r) => (r.tags ?? []).join(', ')],
      ['Người viết', (r) => r.author_name],
      ['Lúc', (r) => dt(r.created_at)],
    ]}
  />
);

// ---------- Cài đặt ----------

export function Settings() {
  const { data, error, loading, reload } = useLoad(() => raw<O>('/admin/settings'));
  const [v, setV] = useState<O>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (data) setV(data);
  }, [data]);
  if (loading && !data) return <Spinner />;
  const save = async () => {
    setErr('');
    setMsg('');
    try {
      await raw('/admin/settings', 'PUT', v);
      setMsg('Đã lưu cài đặt.');
      reload();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <div>
      <h1>Cài đặt</h1>
      {error && <Alert>{error}</Alert>}
      {err && <Alert>{err}</Alert>}
      {msg && <Alert kind="success">{msg}</Alert>}
      <div className="panel">
        <div className="form-grid">
          {Object.entries(v).map(([k, val]) =>
            typeof val === 'boolean' ? (
              <label className="field check" key={k}>
                <input type="checkbox" checked={val} onChange={(e) => setV({ ...v, [k]: e.target.checked })} />
                <span>{k}</span>
              </label>
            ) : typeof val === 'object' && val !== null ? (
              <label className="field full" key={k}>
                <span>{k} (JSON)</span>
                <textarea
                  rows={4}
                  defaultValue={JSON.stringify(val, null, 2)}
                  onBlur={(e) => {
                    try {
                      setV({ ...v, [k]: JSON.parse(e.target.value) });
                    } catch {
                      setErr(`Giá trị "${k}" không phải JSON hợp lệ.`);
                    }
                  }}
                />
              </label>
            ) : (
              <label className="field" key={k}>
                <span>{k}</span>
                <input
                  type={typeof val === 'number' ? 'number' : 'text'}
                  value={(val as string | number) ?? ''}
                  onChange={(e) => setV({ ...v, [k]: typeof val === 'number' ? Number(e.target.value) : e.target.value })}
                />
              </label>
            ),
          )}
        </div>
        <div className="actions">
          <button className="btn primary" onClick={save}>
            Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Webhook ----------

const EVENTS = ['booking.created', 'booking.paid', 'booking.cancelled', 'booking.status_changed', 'trip.departed', 'trip.arrived', 'trip.cancelled', 'refund.completed'];

async function loadDeliveries(id: string): Promise<O[]> {
  const tries = [`/admin/webhooks/${id}/deliveries`, `/admin/webhooks/deliveries`, `/admin/webhook-deliveries`];
  let last: unknown;
  for (const p of tries) {
    try {
      const rows = listOf<O>(await raw<unknown>(p, 'GET', undefined, { webhook_id: id, size: 20 }), 'deliveries');
      return rows.filter((r) => !r.webhook_id || r.webhook_id === id);
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

export function Webhooks() {
  const { data, error, loading, reload } = useLoad(() => raw<unknown>('/admin/webhooks'));
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [rows, setRows] = useState<O[] | null>(null);
  const [rowsErr, setRowsErr] = useState('');
  const hooks = listOf<O>(data, 'webhooks');

  const showDeliveries = async (id: string) => {
    setOpen(id);
    setRows(null);
    setRowsErr('');
    try {
      setRows(await loadDeliveries(id));
    } catch (e) {
      setRowsErr(errMsg(e));
    }
  };

  return (
    <div>
      <h1>Webhook</h1>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr('');
          try {
            const body: O = { url };
            if (events.length) body.events = events;
            if (secret) body.secret = secret;
            await raw('/admin/webhooks', 'POST', body);
            setUrl('');
            setSecret('');
            setEvents([]);
            reload();
          } catch (x) {
            setErr(errMsg(x));
          }
        }}
      >
        <h3>Đăng ký webhook mới</h3>
        <div className="form-grid">
          <label className="field">
            <span>URL nhận</span>
            <input type="url" required placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <label className="field">
            <span>Khóa ký HMAC (tùy chọn)</span>
            <input value={secret} onChange={(e) => setSecret(e.target.value)} />
          </label>
          <div className="field full">
            <span>Sự kiện (bỏ trống = tất cả)</span>
            <div className="chips">
              {EVENTS.map((x) => (
                <button type="button" key={x} className={'chip' + (events.includes(x) ? ' active' : '')} onClick={() => setEvents(events.includes(x) ? events.filter((y) => y !== x) : [...events, x])}>
                  {x}
                </button>
              ))}
            </div>
          </div>
        </div>
        {err && <Alert>{err}</Alert>}
        <div className="actions">
          <button className="btn primary">Đăng ký</button>
        </div>
      </form>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Spinner />
      ) : hooks.length === 0 ? (
        <Empty>Chưa có webhook nào.</Empty>
      ) : (
        <div className="panel table-wrap" style={{ marginTop: '1rem' }}>
          <table>
            <thead>
              <tr>
                <th>URL</th>
                <th>Sự kiện</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {hooks.map((h) => (
                <tr key={h.id}>
                  <td className="mono">{h.url}</td>
                  <td className="small">{(h.events ?? []).join(', ') || 'Tất cả'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn small" onClick={() => showDeliveries(h.id)}>
                      Lần đẩy gần đây
                    </button>{' '}
                    <button
                      className="btn small danger"
                      onClick={async () => {
                        if (!window.confirm('Xóa webhook này?')) return;
                        try {
                          await raw(`/admin/webhooks/${h.id}`, 'DELETE');
                          reload();
                        } catch (x) {
                          window.alert(errMsg(x));
                        }
                      }}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <Modal title="Lần đẩy gần đây" onClose={() => setOpen(null)} wide>
          {rowsErr && <Alert>{rowsErr}</Alert>}
          {!rows && !rowsErr && <Spinner />}
          {rows && rows.length === 0 && <Empty>Chưa có lần đẩy nào.</Empty>}
          {rows && rows.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Lúc</th>
                    <th>Sự kiện</th>
                    <th>HTTP</th>
                    <th>Số lần thử</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.id ?? i}>
                      <td>{dt(r.created_at ?? r.occurred_at)}</td>
                      <td>{r.event}</td>
                      <td>{r.http_status ?? r.status ?? ''}</td>
                      <td>{r.attempts ?? r.attempt_count ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ---------- Bản đồ trực tiếp ----------

export function LiveMap() {
  const stations = useLoad(() => api.stations());
  const [buses, setBuses] = useState<MapMarker[]>([]);
  const [err, setErr] = useState('');
  const [count, setCount] = useState(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const tick = async () => {
      try {
        const r = listOf<O>(await raw<unknown>('/admin/trips', 'GET', undefined, { status: 'DEPARTED', size: 100 }));
        const out: MapMarker[] = [];
        await Promise.all(
          r
            .filter((t) => t.status === 'DEPARTED')
            .map(async (t) => {
              try {
                const p = (await api.track(t.id)).bus_position;
                if (p) out.push({ id: `bus-${t.id}`, lat: p.latitude, lng: p.longitude, kind: 'shipper', label: `${routeName(t)} · ${t.bus?.plate ?? ''}` });
              } catch {
                /* chuyến chưa có vị trí */
              }
            }),
        );
        if (alive.current) {
          setBuses(out);
          setCount(r.length);
          setErr('');
        }
      } catch (e) {
        if (alive.current) setErr(errMsg(e));
      }
    };
    void tick();
    const t = setInterval(tick, 10000);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, []);

  const markers = useMemo<MapMarker[]>(
    () => [
      ...(stations.data ?? []).map((s) => ({ id: s.id, lat: s.latitude, lng: s.longitude, kind: 'pick' as const, label: `${s.name} (${s.city})` })),
      ...buses,
    ],
    [stations.data, buses],
  );
  return (
    <div>
      <h1>Bản đồ trực tiếp</h1>
      <p className="muted">
        📍 bến xe · 🛵 xe đang chạy ({count} chuyến đã xuất bến, {buses.length} có vị trí). Tự làm mới mỗi 10 giây.
      </p>
      {err && <Alert>{err}</Alert>}
      {stations.error && <Alert>{stations.error}</Alert>}
      <MapView markers={markers} zoom={6} center={[14.5, 108]} className="map-live" testId="live-map" />
    </div>
  );
}

// ---------- Công cụ demo ----------

export function Demo() {
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setErr('');
    setUrl('');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/v1/admin/uploads/image', { method: 'POST', body: fd, headers: { Authorization: `Bearer ${getToken() ?? ''}` } });
      const text = await res.text();
      const j = text ? JSON.parse(text) : {};
      if (!res.ok) throw new Error(j.detail ?? j.title ?? `Lỗi ${res.status}`);
      setUrl(j.url ?? j.image_url ?? j.path ?? JSON.stringify(j));
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Công cụ demo</h1>
      {err && <Alert>{err}</Alert>}
      {msg && <Alert kind="success">{msg}</Alert>}
      <div className="panel">
        <h3>Tải ảnh lên</h3>
        <p className="muted small">Chấp nhận JPG, PNG, WEBP. Server kiểm tra kích thước và định dạng thật của file.</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        {url && (
          <div style={{ marginTop: '.7rem' }}>
            <p>
              Đã tải lên: <code className="mono">{url}</code>
            </p>
            <img src={url} alt="Ảnh vừa tải" style={{ maxWidth: 320, borderRadius: 8 }} />
          </div>
        )}
      </div>
      <div className="panel" style={{ marginTop: '1rem' }}>
        <h3>Nạp lại dữ liệu demo</h3>
        <p className="muted small">Xóa mọi thay đổi và đưa dữ liệu về trạng thái ban đầu (bến, tuyến, chuyến, đơn mẫu, tài khoản).</p>
        <button
          className="btn danger"
          onClick={async () => {
            if (!window.confirm('Nạp lại toàn bộ dữ liệu demo? Mọi thay đổi hiện tại sẽ mất.')) return;
            setErr('');
            try {
              await raw('/admin/reset', 'POST');
              setMsg('Đã nạp lại dữ liệu demo.');
            } catch (e) {
              setErr(errMsg(e));
            }
          }}
        >
          Nạp lại dữ liệu demo
        </button>
      </div>
    </div>
  );
}
