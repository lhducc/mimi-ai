import type { ProductSummary } from '../api/types';

/** Dòng sản phẩm trong từng danh mục, giống cách trang danh mục chia "Cà Phê Truyền Thống", "Cà Phê Kem"... */
export interface ProductLine {
  title: string;
  description: string;
  match: (p: ProductSummary) => boolean;
}

const hasTag = (tag: string) => (p: ProductSummary) => p.tags.includes(tag);
const any = () => true;

export const PRODUCT_LINES: Record<string, ProductLine[]> = {
  'ca-phe': [
    {
      title: 'Cà Phê Truyền Thống',
      description:
        'Cà phê rang xay chiết xuất chậm qua phin, uống nóng hoặc với đá, có hoặc không có sữa đặc.',
      match: hasTag('ca-phe-phin'),
    },
    {
      title: 'Cà Phê Kem',
      description: 'Cà phê phin vị êm, phủ kem sữa, hạnh nhân hoặc sô-cô-la.',
      match: hasTag('ca-phe-kem'),
    },
    {
      title: 'Espresso',
      description: 'Americano, Latte, Cappuccino và Caramel Macchiato pha từ espresso.',
      match: hasTag('espresso'),
    },
  ],
  tra: [{ title: 'Trà', description: 'Trà Việt phong cách hiện đại, kết hợp trái cây, hạt sen và thạch.', match: any }],
  'da-xay': [{ title: 'Đá Xay', description: 'Thức uống đá xay mát lạnh, vị trà xanh, cà phê và sô-cô-la.', match: any }],
  khac: [
    { title: 'Bánh Ngọt', description: 'Bánh ngọt dùng kèm đồ uống.', match: hasTag('banh-ngot') },
    { title: 'Ăn Nhẹ', description: 'Bánh mì và món ăn nhẹ.', match: hasTag('an-nhe') },
  ],
};

/** Chia sản phẩm theo dòng; món không khớp dòng nào được gom vào "Khác". */
export function groupByLine(categoryId: string, products: ProductSummary[]) {
  const lines = PRODUCT_LINES[categoryId] ?? [{ title: '', description: '', match: any }];
  const used = new Set<string>();
  const groups = lines.map((line) => {
    const items = products.filter((p) => !used.has(p.id) && line.match(p));
    items.forEach((p) => used.add(p.id));
    return { ...line, items };
  });
  const rest = products.filter((p) => !used.has(p.id));
  if (rest.length) groups.push({ title: 'Khác', description: '', match: any, items: rest });
  return groups.filter((g) => g.items.length > 0);
}
