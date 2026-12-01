import { useEffect, useState } from 'react';

interface Props {
  /** Danh sách nguồn thử lần lượt; null/undefined bị bỏ qua. */
  srcs: (string | null | undefined)[];
  alt?: string;
  className?: string;
  /** Chữ hiển thị trên nền dự phòng khi mọi ảnh đều lỗi. */
  fallbackLabel?: string;
  /** Kích thước gốc (chỉ để trình duyệt giữ chỗ trước khi ảnh tải); CSS của khung chứa quyết định kích thước hiển thị. */
  width?: number;
  height?: number;
}

/** Ảnh từ backend (/images, /uploads). Lỗi 404 thì thử nguồn kế tiếp, cuối cùng hiện khung màu dự phòng. */
export default function Img({ srcs, alt = '', className, fallbackLabel, width = 800, height = 600 }: Props) {
  const list = [...new Set(srcs.filter((s): s is string => !!s))];
  const key = list.join('|');
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [key]);

  if (index >= list.length) {
    return (
      <div className={'img-fallback ' + (className ?? '')} role="img" aria-label={alt}>
        <span>{(fallbackLabel ?? alt ?? '?').trim().charAt(0).toUpperCase() || '☕'}</span>
      </div>
    );
  }
  return <img className={className} src={list[index]} alt={alt} width={width} height={height} loading="lazy" decoding="async" onError={() => setIndex((i) => i + 1)} />;
}

export const categoryImg = (id: string, url?: string | null) => [url, `/images/categories/${id}.jpg`];
export const productImg = (id: string, url?: string | null, categoryId?: string) => [
  url,
  `/images/products/${id}.jpg`,
  categoryId ? `/images/categories/${categoryId}.jpg` : null,
];
export const storeImg = (id: string, url?: string | null) => [url, `/images/stores/${id}.jpg`];
export const avatarImg = (url?: string | null) => [url];

