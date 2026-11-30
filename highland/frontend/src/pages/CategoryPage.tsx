import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, ProductSummary } from '../api/types';
import CategoryArt from '../components/CategoryArt';
import ProductGrid from '../components/ProductGrid';
import { groupByLine } from '../menu/productLines';

/** Trang danh mục: banner, các dòng sản phẩm, rồi "Dòng sản phẩm khác". */
export default function CategoryPage() {
  const { categoryId = '' } = useParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    setProducts([]);
    api.products({ categoryId }).then(setProducts).catch((e) => setError(e.message));
    window.scrollTo(0, 0);
  }, [categoryId]);

  const category = categories.find((c) => c.id === categoryId);
  const others = categories.filter((c) => c.id !== categoryId);
  const lines = useMemo(() => groupByLine(categoryId, products), [categoryId, products]);

  if (categories.length && !category) {
    return (
      <p className="empty">
        Không có danh mục này. <Link to="/">Về thực đơn</Link>
      </p>
    );
  }

  return (
    <>
      <nav className="breadcrumb">
        <Link to="/">Thực đơn</Link> / <span>{category?.name}</span>
      </nav>
      <section className="page-banner">
        <h1>{category?.name}</h1>
        <p>{category?.description}</p>
      </section>

      {error && <div className="alert error">{error}</div>}

      {lines.map((line) => (
        <section key={line.title} className="product-line">
          {/* Danh mục chỉ có một dòng trùng tên (Trà, Đá Xay): không lặp lại tiêu đề. */}
          {!(lines.length === 1 && line.title === category?.name) && (
            <div className="product-line-head">
              <h2 className="section-title">{line.title}</h2>
              {line.description && <p>{line.description}</p>}
            </div>
          )}
          <ProductGrid products={line.items} />
        </section>
      ))}

      {others.length > 0 && (
        <section className="other-lines">
          <h2 className="section-title center">Dòng sản phẩm khác</h2>
          <div className="other-grid">
            {others.map((c) => (
              <Link key={c.id} to={`/thuc-don/${c.id}`} className="other-card">
                <CategoryArt categoryId={c.id} label={c.name} imageUrl={c.image_url} />
                <h3>{c.name}</h3>
                <p>{c.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

