import EmptyState from '../components/EmptyState';
import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client';
import type { Address, AddressInput } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import AddressForm from '../components/AddressForm';

export default function AddressesPage() {
  const { user } = useAuth();
  const [list, setList] = useState<Address[]>([]);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api.addresses().then(setList).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(body: AddressInput) {
    if (editing && editing !== 'new') await api.updateAddress(editing.id, body);
    else await api.createAddress(body);
    setEditing(null);
    await load();
  }

  async function remove(a: Address) {
    if (!confirm(`Xóa địa chỉ "${a.label}"?`)) return;
    try {
      await api.deleteAddress(a.id);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function makeDefault(a: Address) {
    try {
      await api.updateAddress(a.id, { is_default: true });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="page-narrow">
      <h1 className="page-title">Sổ địa chỉ</h1>
      {error && <div className="alert error">{error}</div>}
      {editing ? (
        <AddressForm
          initial={editing === 'new' ? null : editing}
          defaultReceiver={{ name: user?.name, phone: user?.phone }}
          onSubmit={save}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <>
          <button className="btn primary" onClick={() => setEditing('new')}>+ Thêm địa chỉ</button>
          {list.length === 0 ? (
            <EmptyState icon="pin" title="Bạn chưa lưu địa chỉ nào" hint="Lưu địa chỉ để đặt giao hàng nhanh hơn." />
          ) : (
            <ul className="address-list">
              {list.map((a) => (
                <li key={a.id} className="panel" data-testid="address-item">
                  <div className="address-head">
                    <strong>{a.label}</strong>
                    {a.is_default && <span className="tag">Mặc định</span>}
                  </div>
                  <p>{a.address_line}</p>
                  {(a.receiver_name || a.receiver_phone) && (
                    <p className="muted small">Người nhận: {a.receiver_name} {a.receiver_phone}</p>
                  )}
                  {a.note && <p className="muted small">Ghi chú: {a.note}</p>}
                  <div className="row">
                    <button className="btn small" onClick={() => setEditing(a)}>Sửa</button>
                    {!a.is_default && <button className="btn small" onClick={() => makeDefault(a)}>Đặt mặc định</button>}
                    <button className="btn small danger" onClick={() => remove(a)}>Xóa</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
