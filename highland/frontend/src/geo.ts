export interface Place {
  label: string;
  address_line: string;
  latitude: number;
  longitude: number;
}

/** Địa chỉ mẫu ở TP.HCM, dùng khi Nominatim lỗi/không có kết quả. */
export const PRESET_PLACES: Place[] = [
  { label: 'Trường ĐH Bách Khoa (Q.10)', address_line: '268 Lý Thường Kiệt, Phường 14, Quận 10', latitude: 10.7721, longitude: 106.6578 },
  { label: 'Chợ Bến Thành (Q.1)', address_line: 'Chợ Bến Thành, Lê Lợi, Quận 1', latitude: 10.7725, longitude: 106.698 },
  { label: 'Nhà thờ Đức Bà (Q.1)', address_line: '01 Công xã Paris, Bến Nghé, Quận 1', latitude: 10.7798, longitude: 106.699 },
  { label: 'Bitexco Financial Tower (Q.1)', address_line: '2 Hải Triều, Bến Nghé, Quận 1', latitude: 10.7716, longitude: 106.7044 },
  { label: 'Công viên Tao Đàn (Q.1)', address_line: '55C Nguyễn Thị Minh Khai, Quận 1', latitude: 10.7745, longitude: 106.6933 },
  { label: 'Làng Đại học (Thủ Đức)', address_line: 'KTX Khu A, Làng Đại học, TP. Thủ Đức', latitude: 10.8783, longitude: 106.8065 },
  { label: 'ĐH Khoa học Tự nhiên (Q.5)', address_line: '227 Nguyễn Văn Cừ, Phường 4, Quận 5', latitude: 10.7628, longitude: 106.6825 },
  { label: 'Thảo Cầm Viên (Q.1)', address_line: '2 Nguyễn Bỉnh Khiêm, Bến Nghé, Quận 1', latitude: 10.7876, longitude: 106.7054 },
  { label: 'Landmark 81 (Bình Thạnh)', address_line: '720A Điện Biên Phủ, Phường 22, Bình Thạnh', latitude: 10.7951, longitude: 106.7218 },
  { label: 'Sân vận động Thống Nhất (Q.10)', address_line: '138 Đào Duy Từ, Phường 6, Quận 10', latitude: 10.7623, longitude: 106.6637 },
  { label: 'Phú Mỹ Hưng (Q.7)', address_line: 'Nguyễn Lương Bằng, Tân Phú, Quận 7', latitude: 10.7296, longitude: 106.7218 },
];

/** Khoảng cách đường chim bay (km). */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const NOMINATIM = 'https://nominatim.openstreetmap.org';

/** Tìm địa chỉ qua Nominatim (ưu tiên TP.HCM). Ném lỗi nếu mạng/limit lỗi để UI dùng danh sách mẫu. */
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const url =
    `${NOMINATIM}/search?format=jsonv2&limit=6&countrycodes=vn&accept-language=vi` +
    `&viewbox=106.35,11.2,107.1,10.35&bounded=0&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('nominatim ' + res.status);
  const rows = (await res.json()) as { display_name: string; lat: string; lon: string; name?: string }[];
  return rows.map((r) => ({
    label: r.name || r.display_name.split(',')[0],
    address_line: r.display_name,
    latitude: Number(r.lat),
    longitude: Number(r.lon),
  }));
}

/** Đổi tọa độ thành địa chỉ; lỗi thì trả chuỗi tọa độ. */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&accept-language=vi&lat=${lat}&lon=${lng}`);
    if (!res.ok) throw new Error();
    const j = (await res.json()) as { display_name?: string };
    if (j.display_name) return j.display_name;
  } catch {
    // dùng tọa độ
  }
  return `Vị trí đã ghim (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
}

