/** Icon nét đơn giản (SVG nội tuyến) cho giao diện khách. Không phải logo thật của hãng nào. */
const P: Record<string, string> = {
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  water: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  tv: 'M3 6h18v12H3zM8 21h8',
  plug: 'M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5',
  headphone: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z',
  curtain: 'M3 4h18M5 4v16M19 4v16M5 4c3 4 3 12 0 16M19 4c-3 4-3 12 0 16',
  blanket: 'M3 8h18v10H3zM3 12h18M7 8v10',
  toilet: 'M6 3h12v6H6zM5 9h14l-2 8a4 4 0 0 1-4 3h-2a4 4 0 0 1-4-3z',
  usb: 'M12 3v14M8 7l4-4 4 4M7 17a2 2 0 1 0 0 .01M17 14h-5M17 14v-2',
  pillow: 'M4 8c4-2 12-2 16 0v8c-4 2-12 2-16 0zM4 8c2 2 2 6 0 8M20 8c-2 2-2 6 0 8',
  bus: 'M5 4h14a2 2 0 0 1 2 2v10H3V6a2 2 0 0 1 2-2zM3 11h18M7 19v2M17 19v2M7 15.5h.01M17 15.5h.01',
  pin: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12a2.5 2.5 0 1 0 0-.01',
  info: 'M12 8h.01M11 12h1v5h1M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0',
  pencil: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  swap: 'M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z',
  clock: 'M12 7v5l3 2M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0',
  filter: 'M3 5h18l-7 8v6l-4-2v-4z',
  sort: 'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  headset: 'M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v5H4zM17 13h3v5h-3zM20 18a4 4 0 0 1-4 3h-2',
  ticket: 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v3a2 2 0 0 0 0 2v3a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-3a2 2 0 0 0 0-2z',
  wheel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 .01M12 12v9M3.5 10.5L10 12M20.5 10.5L14 12',
};

export default function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const d = P[name] ?? P.info;
  return (
    <svg
      className={'c-ico' + (className ? ' ' + className : '')}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
