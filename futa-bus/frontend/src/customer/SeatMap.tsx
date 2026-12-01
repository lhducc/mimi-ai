import { useState } from 'react';
import type { Deck, Seat } from '../api/types';
import { money } from '../api/client';
import Icon from '../components/CustomerIcons';
import { ERROR_LABELS } from '../components/Shared';

export const MAX_SEATS = 5;

interface Props {
  decks: Deck[];
  selected: string[];
  onToggle: (code: string) => void;
  busy?: boolean;
  /** Tên loại ghế trong chú thích, vd. "Giường nằm". */
  kindLabel?: string;
}

/** Vị trí lưới của từng ghế, kèm số cột lối đi, tính từ row/col của API. */
function layout(deck: Deck) {
  const maxCol = Math.max(deck.cols, ...deck.seats.map((s) => s.col), 1);
  const used = new Set(deck.seats.map((s) => s.col));
  const hasEmptyCol = Array.from({ length: maxCol }, (_, i) => i + 1).some((c) => !used.has(c));
  // Nếu API đã chừa cột trống thì đó là lối đi. Chưa có thì tự chèn:
  // 3 cột -> lối đi sau mỗi cột đầu (giường 3 dãy), còn lại -> một lối đi ở giữa.
  const gapsAfter = new Set<number>();
  if (!hasEmptyCol) {
    if (maxCol === 3) {
      gapsAfter.add(1);
      gapsAfter.add(2);
    } else if (maxCol > 1) gapsAfter.add(Math.floor(maxCol / 2));
  }
  const colPos = new Map<number, number>();
  const tracks: string[] = [];
  let pos = 0;
  for (let c = 1; c <= maxCol; c++) {
    pos++;
    colPos.set(c, pos);
    tracks.push(used.has(c) ? 'minmax(0, 1fr)' : '0.45fr');
    if (gapsAfter.has(c)) {
      pos++;
      tracks.push('0.45fr');
    }
  }
  return { colPos, tracks };
}

function seatClass(s: Seat, isSel: boolean): string {
  if (isSel) return 'selected';
  if (s.status === 'AVAILABLE') return 'available';
  if (s.status === 'BLOCKED') return 'blocked';
  return 'sold'; // SOLD và HELD (người khác đang giữ) đều không chọn được
}

function DeckView({
  deck,
  first,
  selected,
  busy,
  onPress,
}: {
  deck: Deck;
  first: boolean;
  selected: string[];
  busy?: boolean;
  onPress: (s: Seat) => void;
}) {
  const lay = layout(deck);
  const rows = Math.max(deck.rows, ...deck.seats.map((s) => s.row), 1);
  const n = deck.seats.filter((s) => selected.includes(s.code)).length;
  return (
    <div className="c-deck" data-testid="deck" data-deck={deck.deck}>
      <div className="c-deck-title">
        <b>{deck.label || `Tầng ${deck.deck}`}</b>
        {n > 0 && <span className="c-deck-count">{n}</span>}
      </div>
      <div className="c-bus">
        <div className="c-bus-front">
          {first ? (
            <span className="c-wheel" aria-label="Vô lăng, đầu xe" title="Đầu xe">
              <Icon name="wheel" size={26} />
            </span>
          ) : (
            <span />
          )}
        </div>
        <div className="c-seat-grid" style={{ gridTemplateColumns: lay.tracks.join(' '), gridTemplateRows: `repeat(${rows}, auto)` }}>
          {deck.seats.map((s) => {
            const isSel = selected.includes(s.code);
            const cls = seatClass(s, isSel);
            return (
              <button
                key={s.code}
                type="button"
                className={`c-seat ${cls}`}
                style={{ gridRow: s.row, gridColumn: lay.colPos.get(s.col) }}
                aria-pressed={isSel}
                aria-label={`Chỗ ${s.code}, ${statusText(cls)}, ${money(s.price)}`}
                title={`${s.code} · ${money(s.price)}`}
                disabled={busy && !isSel && cls === 'available'}
                onClick={() => onPress(s)}
                data-seat={s.code}
                data-state={cls}
              >
                <span className="c-seat-code">{s.code}</span>
                <span className="c-seat-price">{Math.round(s.price / 1000)}k</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function SeatMap({ decks, selected, onToggle, busy, kindLabel = 'Ghế' }: Props) {
  const [hint, setHint] = useState<string | null>(null);
  if (decks.length === 0) return <p className="empty">Chuyến này chưa có sơ đồ chỗ.</p>;

  function press(s: Seat) {
    const isSel = selected.includes(s.code);
    if (!isSel && s.status === 'SOLD') return setHint('Chỗ này đã có khách.');
    if (!isSel && s.status === 'HELD') return setHint('Chỗ này đang được người khác giữ.');
    if (!isSel && s.status === 'BLOCKED') return setHint('Chỗ này nhà xe không bán.');
    if (!isSel && selected.length >= MAX_SEATS) return setHint(`TOO_MANY_SEATS: ${ERROR_LABELS.TOO_MANY_SEATS}`);
    setHint(null);
    onToggle(s.code);
  }

  // Giá của các chỗ còn bán, để ghi vào chú thích như app thật ("Giường nằm 230.000đ").
  const prices = [...new Set(decks.flatMap((d) => d.seats.filter((s) => s.status !== 'BLOCKED').map((s) => s.price)))].sort((a, b) => a - b);

  return (
    <div className="c-seatmap" data-testid="seat-map">
      <ul className="c-legend" aria-label="Chú thích màu">
        <li><i className="c-seat-dot sold" /> Đã bán</li>
        <li><i className="c-seat-dot selected" /> Đang chọn</li>
        {prices.slice(0, 3).map((p) => (
          <li key={p}><i className="c-seat-dot available" /> {kindLabel} {money(p)}</li>
        ))}
      </ul>

      <div className={'c-decks' + (decks.length === 1 ? ' one' : '')}>
        {decks.map((d, i) => (
          <DeckView key={d.deck} deck={d} first={i === 0} selected={selected} busy={busy} onPress={press} />
        ))}
      </div>

      {hint && (
        <div className="c-seat-hint" role="status">
          {hint}
        </div>
      )}
    </div>
  );
}

function statusText(cls: string) {
  return { available: 'còn trống', selected: 'đang chọn', sold: 'đã có khách', blocked: 'bị chặn' }[cls] ?? cls;
}
