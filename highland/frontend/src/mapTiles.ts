/**
 * Nguồn bản đồ, khai báo một chỗ cho cả 3 khu vực: khách, admin, shipper.
 *
 * MẶC ĐỊNH: TrackAsia (nhà cung cấp Việt Nam), key demo công khai `public_key`, không cần đăng ký.
 * Đã kiểm tra 30/11/2026: tên đường tiếng Việt; Biển Đông có nhãn "Biển Đông", "Quần Đảo Hoàng Sa
 * (Việt Nam)", "Quần Đảo Trường Sa (Việt Nam)"; không có "South China Sea", "Sansha", "Paracel",
 * không có ranh giới nước ngoài trên biển. Clone repo về là chạy, không cần file .env nào.
 *
 * ĐỔI NHÀ CUNG CẤP (ghi đè, không phải sửa code): đặt biến môi trường khi build/chạy web,
 * ví dụ trong frontend/.env.local:
 *
 *   VITE_MAP_STYLE_URL="https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=KHOA"
 *   VITE_MAP_ATTRIBUTION="© VietMap"
 *
 * DỰ PHÒNG OpenFreeMap: bản đồ OSM chuẩn sai chủ quyền (ranh giới giữa Biển Đông, tên vùng biển,
 * Hoàng Sa/Trường Sa). Nếu style là OpenFreeMap (xem OFM_STYLES) thì src/mapSovereignty.ts sửa lớp
 * trước khi vẽ: xóa ranh giới tranh chấp/trên biển, xóa tên biển của OSM, thêm nhãn tiếng Việt.
 * Với nhà cung cấp Việt Nam, phần sửa này tự tắt.
 */

const env = import.meta.env as Record<string, string | undefined>;

/** Bản đồ mặc định: TrackAsia streets (vector), key demo công khai. */
export const TRACKASIA_STYLE = 'https://maps.track-asia.com/styles/v2/streets.json?key=public_key';
export const TRACKASIA_ATTRIBUTION = '© TrackAsia © OpenStreetMap';

/**
 * 5 kiểu bản đồ dự phòng của OpenFreeMap, miễn phí, không cần khóa (cần sửa chủ quyền, tự bật).
 *   positron — xám nhạt, sạch · liberty — nhiều màu · bright — đậm · dark — nền tối · fiord — xám xanh
 */
export const OFM_STYLES = {
  positron: 'https://tiles.openfreemap.org/styles/positron',
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  bright: 'https://tiles.openfreemap.org/styles/bright',
  dark: 'https://tiles.openfreemap.org/styles/dark',
  fiord: 'https://tiles.openfreemap.org/styles/fiord',
} as const;

export const MAP_STYLE_URL = env.VITE_MAP_STYLE_URL || TRACKASIA_STYLE;

/** true khi đang dùng bản đồ nền OpenFreeMap (OSM chuẩn): phải sửa lớp trước khi vẽ. */
export const MAP_NEEDS_SOVEREIGNTY_FIX = MAP_STYLE_URL.includes('openfreemap.org');

const OFM_ATTRIBUTION =
  'OpenFreeMap © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · ' +
  'Dữ liệu <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export const MAP_ATTRIBUTION =
  env.VITE_MAP_ATTRIBUTION || (MAP_NEEDS_SOVEREIGNTY_FIX ? OFM_ATTRIBUTION : env.VITE_MAP_STYLE_URL ? '' : TRACKASIA_ATTRIBUTION);

/** Cùng nội dung nhưng không có thẻ HTML, để in trong chân trang. */
export const MAP_ATTRIBUTION_TEXT = MAP_ATTRIBUTION.replace(/<[^>]*>/g, '');

export const MIN_ZOOM = 4;
export const MAX_ZOOM = 19;
