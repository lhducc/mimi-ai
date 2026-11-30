import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, ProductSummary } from '../api/types';
import CategoryArt from '../components/CategoryArt';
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

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => api.products({ q }).then(setResults).catch((e) => setError(e.message)), 200);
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
          <h2 className="section-title">Kết quả tìm kiếm</h2>
          {results.length ? <ProductGrid products={results} /> : <p className="empty">Không có món phù hợp.</p>}
        </section>
      ) : (
        <div className="category-blocks">
          {categories.map((c, i) => (
            <section key={c.id} className={'category-block' + (i % 2 ? ' reverse' : '')}>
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

