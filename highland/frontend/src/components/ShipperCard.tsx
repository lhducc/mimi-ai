import type { Shipper } from '../api/types';
import Img from './Img';

export default function ShipperCard({ shipper, etaMinutes, statusText }: { shipper: Shipper; etaMinutes: number | null; statusText: string }) {
  return (
    <div className="shipper-card" data-testid="shipper-card">
      <div className="avatar"><Img srcs={[shipper.avatar_url]} alt={shipper.name} fallbackLabel={shipper.name} /></div>
      <div className="shipper-info">
        <strong data-testid="shipper-name">{shipper.name}</strong>
        <span className="small muted">
          {shipper.vehicle_type ?? 'Xe máy'}{shipper.plate_number ? ` · ${shipper.plate_number}` : ''}
        </span>
        <span className="small">★ {shipper.rating != null ? shipper.rating.toFixed(1) : 'Mới'}</span>
        <span className="small muted">{statusText}</span>
      </div>
      <div className="shipper-side">
        {etaMinutes != null && <div className="eta" data-testid="eta">~{etaMinutes} phút</div>}
        <a className="btn primary small" href={`tel:${shipper.phone}`}>Gọi tài xế</a>
      </div>
    </div>
  );
}
