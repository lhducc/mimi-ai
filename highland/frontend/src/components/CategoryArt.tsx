import Img, { categoryImg } from './Img';

/** Ảnh danh mục từ backend, có nhãn đè ở góc dưới. */
export default function CategoryArt({ categoryId, label, imageUrl }: { categoryId: string; label: string; imageUrl?: string | null }) {
  return (
    <div className="category-art">
      <Img srcs={categoryImg(categoryId, imageUrl)} alt={label} fallbackLabel={label} />
      <span>{label}</span>
    </div>
  );
}
