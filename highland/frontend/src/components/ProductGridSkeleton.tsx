/** Khung xương của lưới món: cùng tỉ lệ ảnh và chiều cao chữ với thẻ thật nên trang không nhảy khi dữ liệu về. */
export default function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Đang tải món">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="product-card skeleton-card" aria-hidden>
          <div className="product-media skeleton" />
          <div className="product-info">
            <span className="skeleton skeleton-line" style={{ width: '85%' }} />
            <span className="skeleton skeleton-line" style={{ width: '60%' }} />
            <span className="skeleton skeleton-line" style={{ width: '35%', height: '1.1rem' }} />
          </div>
        </div>
      ))}
    </div>
  );
}