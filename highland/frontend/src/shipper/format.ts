const vnd = new Intl.NumberFormat('vi-VN');
export const money = (n: number | null | undefined) => `${vnd.format(Math.round(n ?? 0))}đ`;
export const km = (n: number | null | undefined) => `${(n ?? 0).toFixed(1).replace('.', ',')} km`;

export function haversineKm(a: [number, number], b: [number, number]): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b[0] - a[0]);
  const dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function dateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

export const isoDay = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Khu vực giao: lấy 2 phần cuối của địa chỉ (phường/quận) để khỏi lộ số nhà khi chưa nhận. */
export function dropArea(addr: string): string {
  const parts = addr.split(',').map((s) => s.trim()).filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join(', ') : addr;
}

export function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.value = 0.15;
    o.start();
    o.stop(ctx.currentTime + 0.25);
    o.onended = () => void ctx.close();
  } catch {
    /* trình duyệt chặn âm thanh: bỏ qua */
  }
  navigator.vibrate?.([200, 100, 200]);
}
