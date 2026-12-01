import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../api/types';

interface Props {
  categories: Category[];
  /** Id danh mục đang xem (trang danh mục) hoặc đang nằm trong khung nhìn (trang Thực đơn). */
  activeId?: string | null;
  loading?: boolean;
}

/** Thanh danh mục ngang, dính đầu trang khi cuộn; danh mục đang xem được tô đậm và tự cuộn vào giữa. */
export default function CategoryBar({ categories, activeId, loading }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const bar = ref.current;
    if (!el || !bar) return;
    bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [activeId, categories.length]);

  if (loading && !categories.length) {
    return (
      <nav className="category-bar" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="skeleton category-bar-skel" />
        ))}
      </nav>
    );
  }
  if (!categories.length) return null;
  return (
    <nav className="category-bar" ref={ref} aria-label="Danh mục">
      {categories.map((c) => (
        <Link
          key={c.id}
          to={`/thuc-don/${c.id}`}
          className={'category-bar-item' + (c.id === activeId ? ' active' : '')}
          aria-current={c.id === activeId ? 'true' : undefined}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}