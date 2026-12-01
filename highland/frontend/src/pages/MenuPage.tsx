import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, ProductSummary } from '../api/types';
import CategoryArt from '../components/CategoryArt';
import CategoryBar from '../components/CategoryBar';
import EmptyState from '../components/EmptyState';
import Img from '../components/Img';
import MenuExtras from '../components/MenuExtras';
import ProductGrid from '../components/ProductGrid';
import PromoStrip from '../components/PromoStrip';

/** Trang Thực đơn: các khối danh mục lớn xen kẽ trái/phải, kiểu trang sản phẩm của chuỗi cà phê. */
export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  // Danh mục đang nằm trong khung nhìn sẽ được tô trên thanh danh mục.
  useEffect(() => {
    if (!categories.length || results) return;
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set((e.target as HTMLElement).dataset.cat ?? '', e.isIntersecting ? e.intersectionRatio : 0);
        const top = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top && top[1] > 0) setActiveId(top[0]);
      },
      { rootMargin: '-120px 0px -40% 0px', threshold: [0, 0.25, 0.5, 1] },
    );
    document.querySelectorAll('[data-cat]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [categories, results]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => api.products({ q }).then(setResults).catch((e) => setError(e.message)).finally(() => setSearching(false)), 200);
    return () => clearTimeout(t);
  }, [query]);

  const coffeeCategory = categories.find((category) => category.id === 'ca-phe') ?? categories[0];

  return (
    <>
      <section className="storefront-hero">
        <div className="storefront-hero-copy">
          <span className="eyebrow">MiMi × Beverage Sandbox</span>
          <h1>Đồ uống cho hôm nay</h1>
          <p>Chọn món, chỉnh vị và thanh toán giả lập trong một luồng.</p>
          {coffeeCategory && (
            <Link to={`/thuc-don/${coffeeCategory.id}`} className="hero-cta">
              Khám phá thực đơn
            </Link>
          )}
        </div>
        <div className="storefront-hero-image" aria-hidden>
          <Img
            srcs={['/images/banners/hero-1.jpg', '/images/categories/ca-phe.jpg']}
            alt=""
            fallbackLabel="☕"
          />
        </div>
      </section>

      <CategoryBar categories={categories} activeId={results ? null : activeId} loading={loading} />

      <section className="menu-search-panel" aria-label="Tìm món">
        <label htmlFor="product-search">Tìm món</label>
        <input
          id="product-search"
          className="search"
          type="search"
          placeholder="Bạn muốn uống gì hôm nay?"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </section>

      {error && <div className="alert error">{error}</div>}

      <PromoStrip />

      {!results && <MenuExtras />}

      {results ? (
        <section className="product-line">
          <h2 className="section-title">Kết quả tìm kiếm{searching ? '…' : ''}</h2>
          {results.length ? (
            <ProductGrid products={results} />
          ) : (
            <EmptyState icon="search" title="Không tìm thấy món phù hợp" hint="Thử từ khóa ngắn hơn hoặc chọn một danh mục ở trên." />
          )}
        </section>
      ) : loading ? (
        <div className="category-blocks" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="category-block skeleton-block" aria-hidden>
              <div className="skeleton category-block-art" />
              <div className="category-block-text">
                <span className="skeleton skeleton-line" style={{ width: '50%', height: '2rem' }} />
                <span className="skeleton skeleton-line" style={{ width: '80%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : categories.length === 0 && !error ? (
        <EmptyState icon="cup" title="Thực đơn đang được cập nhật" hint="Bạn quay lại sau ít phút nhé." />
      ) : (
        <div className="category-blocks">
          {categories.map((c, i) => (
            <section key={c.id} data-cat={c.id} className={'category-block' + (i % 2 ? ' reverse' : '')}>
              <Link to={`/thuc-don/${c.id}`} className="category-block-art">
                <CategoryArt categoryId={c.id} label={c.name} imageUrl={c.image_url} />
              </Link>
              <div className="category-block-text">
                <h2>{c.name}</h2>
                <p>{c.description}</p>
                <Link to={`/thuc-don/${c.id}`} className="btn-outline" data-testid={`category-${c.id}`}>
                  Khám phá thêm
                </Link>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

