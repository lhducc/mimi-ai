import { useState, type FormEvent } from 'react';
import type { Address, AddressInput } from '../api/types';
import AddressPicker, { type PickedAddress } from './AddressPicker';

interface Props {
  initial?: Address | null;
  defaultReceiver?: { name?: string; phone?: string };
  onSubmit: (body: AddressInput) => Promise<void>;
  onCancel: () => void;
}

/** Form thêm/sửa địa chỉ trong sổ địa chỉ, kèm bản đồ chọn vị trí. */
export default function AddressForm({ initial, defaultReceiver, onSubmit, onCancel }: Props) {
  const [label, setLabel] = useState(initial?.label ?? '');
  const [picked, setPicked] = useState<PickedAddress | null>(
    initial ? { address_line: initial.address_line, latitude: initial.latitude, longitude: initial.longitude } : null,
  );
  const [line, setLine] = useState(initial?.address_line ?? '');
  const [receiverName, setReceiverName] = useState(initial?.receiver_name ?? defaultReceiver?.name ?? '');
  const [receiverPhone, setReceiverPhone] = useState(initial?.receiver_phone ?? defaultReceiver?.phone ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function onPick(p: PickedAddress) {
    setPicked(p);
    setLine(p.address_line);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!label.trim()) return setError('Vui lòng đặt tên gợi nhớ cho địa chỉ (VD: Nhà, Công ty).');
    if (!picked || !line.trim()) return setError('Vui lòng chọn vị trí trên bản đồ hoặc tìm địa chỉ.');
    setBusy(true);
    try {
      await onSubmit({
        label: label.trim(),
        address_line: line.trim(),
        latitude: picked.latitude,
        longitude: picked.longitude,
        receiver_name: receiverName.trim() || undefined,
        receiver_phone: receiverPhone.trim() || undefined,
        note: note.trim() || undefined,
        is_default: isDefault,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel address-form" onSubmit={submit}>
      <h2>{initial ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}</h2>
      <label className="field"><span>Tên gợi nhớ</span><input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={50} placeholder="Nhà, Công ty…" /></label>
      <AddressPicker value={picked} onChange={onPick} />
      <label className="field"><span>Địa chỉ chi tiết</span><input value={line} onChange={(e) => setLine(e.target.value)} maxLength={500} /></label>
      <div className="row wrap">
        <label className="field"><span>Người nhận</span><input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} /></label>
        <label className="field"><span>SĐT người nhận</span><input value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} inputMode="tel" /></label>
      </div>
      <label className="field"><span>Ghi chú cho tài xế</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Tầng, cổng, số nhà…" /></label>
      <label className="check"><input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} /> Đặt làm địa chỉ mặc định</label>
      {error && <div className="alert error">{error}</div>}
      <div className="row">
        <button className="btn primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu địa chỉ'}</button>
        <button type="button" className="btn" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}
