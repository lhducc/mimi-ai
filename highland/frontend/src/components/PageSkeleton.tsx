/** Khung xương cho trang đang tải: giữ chỗ để bố cục không nhảy khi dữ liệu về. */
export default function PageSkeleton({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div className="panel page-skeleton" role="status" aria-busy="true" aria-label={label}>
      <span className="skeleton skeleton-line" style={{ width: '40%', height: '1.6rem' }} />
      <span className="skeleton skeleton-line" style={{ width: '90%' }} />
      <span className="skeleton skeleton-line" style={{ width: '75%' }} />
      <span className="skeleton skeleton-line" style={{ width: '60%' }} />
    </div>
  );
}