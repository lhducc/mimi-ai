import Img, { productImg } from './Img';

/** Ảnh món từ backend (image_url), lỗi 404 thì dùng ảnh danh mục hoặc khung dự phòng. */
export default function ProductImage({ id, name, imageUrl, categoryId }: { id: string; name: string; imageUrl?: string | null; categoryId?: string }) {
  return (
    <div className="product-image">
      <Img srcs={productImg(id, imageUrl, categoryId)} alt={name} fallbackLabel={name} />
    </div>
  );
}
