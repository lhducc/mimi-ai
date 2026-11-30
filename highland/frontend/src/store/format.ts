const vnd = new Intl.NumberFormat('vi-VN');
export const money = (n: number | null | undefined) => `${vnd.format(Math.round(n ?? 0))}đ`;

export function hhmm(iso: string): string {
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

/** Đồng hồ đếm từ lúc đặt: "45 giây", "7 phút 05 giây", "1 giờ 02 phút". */
export function waitText(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s} giây`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} phút ${String(s % 60).padStart(2, '0')} giây`;
  return `${Math.floor(m / 60)} giờ ${String(m % 60).padStart(2, '0')} phút`;
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctor();
    return ctx;
  } catch {
    return null;
  }
}

/** Trình duyệt chỉ cho phát âm sau một lần chạm: gọi trong sự kiện pointerdown. */
export function unlockAudio() {
  const c = audio();
  if (c && c.state === 'suspended') void c.resume().catch(() => {});
}

/** Tiếng chuông hai nốt + rung. */
export function alertNewOrder() {
  const c = audio();
  if (c && c.state === 'running') {
    [880, 1175, 880, 1175].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.value = 0.2;
      o.connect(g);
      g.connect(c.destination);
      const t = c.currentTime + i * 0.28;
      o.start(t);
      o.stop(t + 0.22);
    });
  }
  navigator.vibrate?.([300, 120, 300, 120, 300]);
}
