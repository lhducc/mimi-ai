import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';

const CinemaMap = lazy(() => import('./CinemaMap'));

/** If the map bundle or Leaflet crashes, booking stays usable: the rest of the page keeps working. */
class MapBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function LazyCinemaMap(props: ComponentProps<typeof CinemaMap>) {
  const box = `grid place-items-center bg-ink-900 text-sm text-white/60 ${props.className ?? ''}`;
  return (
    <MapBoundary fallback={<div className={box} role="status">Bản đồ tạm thời không khả dụng. Bạn vẫn có thể chọn rạp từ danh sách.</div>}>
      <Suspense fallback={<div className={`${box} animate-pulse`} role="status" aria-label="Đang tải bản đồ" />}>
        <CinemaMap {...props} />
      </Suspense>
    </MapBoundary>
  );
}

export type { MapCinema, MapCommand } from './CinemaMap';
