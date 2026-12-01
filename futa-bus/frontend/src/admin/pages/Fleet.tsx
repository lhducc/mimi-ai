import { useState } from 'react';
import { money } from '../../api/client';
import { Alert, Spinner } from '../../components/Shared';
import Crud from '../Crud';
import { AMENITIES, listOf, raw, StatusTag, useLoad, dt } from '../lib';

const amen = (a?: string[]) => (a ?? []).map((x) => AMENITIES[x] ?? x).join(', ');

export function BusTypes() {
  return (
    <Crud
      title="Loại xe"
      path="/bus-types"
      defaults={{ deck_count: 1, amenities: [] }}
      columns={[
        { key: 'id', label: 'Mã' },
        { key: 'name', label: 'Tên' },
        { key: 'seat_count', label: 'Số chỗ' },
        { key: 'deck_count', label: 'Số tầng' },
        { key: 'amenities', label: 'Tiện nghi', render: (r) => amen(r.amenities) },
      ]}
      fields={[
        { key: 'id', label: 'Mã (vd bt-sleeper-40)', createOnly: true, required: true },
        { key: 'name', label: 'Tên loại xe', required: true },
        { key: 'seat_count', label: 'Số chỗ', type: 'number', required: true },
        { key: 'deck_count', label: 'Số tầng', type: 'number', required: true },
        { key: 'amenities', label: 'Tiện nghi', type: 'amenities' },
      ]}
    />
  );
}

export function Buses() {
  const types = useLoad(() => raw<unknown>('/admin/bus-types', 'GET', undefined, { size: 100 }));
  if (!types.data) return types.error ? <Alert>{types.error}</Alert> : <Spinner />;
  const list = listOf<Record<string, any>>(types.data);
  return (
    <Crud
      title="Xe"
      path="/buses"
      searchable
      defaults={{ amenities: [] }}
      columns={[
        { key: 'id', label: 'Mã' },
        { key: 'plate', label: 'Biển số' },
        { key: 'bus_type', label: 'Loại xe', render: (r) => list.find((t) => t.id === r.bus_type_id)?.name ?? r.bus_type_id },
        { key: 'amenities', label: 'Tiện nghi', render: (r) => amen(r.amenities) },
      ]}
      fields={[
        { key: 'id', label: 'Mã xe', createOnly: true, required: true },
        { key: 'plate', label: 'Biển số (vd 51B-123.45)', required: true },
        { key: 'bus_type_id', label: 'Loại xe', type: 'select', required: true, options: list.map((t) => [t.id, t.name]) },
        { key: 'amenities', label: 'Tiện nghi', type: 'amenities' },
      ]}
    />
  );
}

const STATES = ['', 'ACTIVE', 'UPCOMING', 'EXPIRED', 'EXHAUSTED'];

export function Promotions() {
  const [state, setState] = useState('');
  return (
    <div>
      <div className="chips" style={{ marginBottom: '.6rem' }}>
        {STATES.map((s) => (
          <button key={s} className={'chip' + (state === s ? ' active' : '')} onClick={() => setState(s)}>
            {s ? (
              <StatusTag s={s} />
            ) : (
              'Tất cả'
            )}
          </button>
        ))}
      </div>
      <Crud
        title="Mã giảm giá"
        path="/promotions"
        idKey="code"
        params={{ state }}
        defaults={{ kind: 'PERCENT' }}
        columns={[
          { key: 'code', label: 'Mã' },
          { key: 'label', label: 'Tên' },
          { key: 'value', label: 'Giá trị', render: (r) => (r.kind === 'PERCENT' ? `${r.value}%` : money(r.value)) },
          { key: 'min_total', label: 'Đơn tối thiểu', render: (r) => (r.min_total ? money(r.min_total) : '—') },
          { key: 'time', label: 'Hiệu lực', render: (r) => (r.starts_at || r.ends_at ? `${dt(r.starts_at)} → ${dt(r.ends_at)}` : '—') },
          { key: 'state', label: 'Trạng thái', render: (r) => <StatusTag s={r.state} /> },
        ]}
        fields={[
          { key: 'code', label: 'Mã (vd FUTA10)', createOnly: true, required: true },
          { key: 'label', label: 'Tên hiển thị', required: true },
          {
            key: 'kind',
            label: 'Kiểu giảm',
            type: 'select',
            required: true,
            options: [
              ['PERCENT', 'Theo phần trăm'],
              ['AMOUNT', 'Số tiền cố định'],
            ],
          },
          { key: 'value', label: 'Giá trị (% hoặc đ)', type: 'number', required: true },
          { key: 'max_discount', label: 'Giảm tối đa (đ)', type: 'number' },
          { key: 'min_total', label: 'Đơn tối thiểu (đ)', type: 'number' },
          { key: 'usage_limit', label: 'Giới hạn lượt dùng', type: 'number' },
          { key: 'starts_at', label: 'Bắt đầu', type: 'datetime' },
          { key: 'ends_at', label: 'Kết thúc', type: 'datetime' },
          { key: 'description', label: 'Mô tả', type: 'textarea' },
        ]}
      />
    </div>
  );
}
