import { useState } from 'react';
import { formatTime } from '../format';

const pad = (n: number) => String(n).padStart(2, '0');
const toDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Mặc định: 30 phút nữa, làm tròn lên 5 phút. */
function defaultSlot(): Date {
  const d = new Date(Date.now() + 30 * 60_000);
  d.setSeconds(0, 0);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5);
  return d;
}

interface Props {
  /** ISO đang áp dụng cho giỏ; null = nhận ngay. */
  value: string | null;
  busy?: boolean;
  error?: string | null;
  onChange: (iso: string | null) => void;
}

/** "Nhận ngay / Hẹn giờ" với ô ngày và giờ, bước 5 phút (backend kiểm tra 15 phút - 7 ngày và giờ mở cửa). */
export default function ScheduleChooser({ value, busy, error, onChange }: Props) {
  const [mode, setMode] = useState<'now' | 'later'>(value ? 'later' : 'now');
  const init = value ? new Date(value) : defaultSlot();
  const [date, setDate] = useState(toDate(init));
  const [time, setTime] = useState(toTime(init));
  const today = new Date();
  const max = new Date(today.getTime() + 7 * 86_400_000);

  function submit() {
    const d = new Date(`${date}T${time}`);
    if (Number.isNaN(d.getTime())) return;
    onChange(d.toISOString());
  }

  return (
    <div className="schedule" data-testid="schedule">
      <h3>Thời gian nhận</h3>
      <div className="segmented">
        <button
          type="button"
          className={mode === 'now' ? 'active' : ''}
          disabled={busy}
          onClick={() => {
            setMode('now');
            if (value) onChange(null);
          }}
        >
          Nhận ngay
        </button>
        <button type="button" className={mode === 'later' ? 'active' : ''} disabled={busy} onClick={() => setMode('later')}>
          Hẹn giờ
        </button>
      </div>
      {mode === 'later' && (
        <div className="schedule-pick">
          <div className="row wrap">
            <label className="field">
              <span>Ngày nhận</span>
              <input type="date" aria-label="Ngày nhận" value={date} min={toDate(today)} max={toDate(max)} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="field">
              <span>Giờ nhận</span>
              <input type="time" aria-label="Giờ nhận" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <button type="button" className="btn primary" disabled={busy} onClick={submit} data-testid="schedule-apply">
              Đặt giờ nhận
            </button>
          </div>
          <p className="muted small">Hẹn sớm nhất sau 15 phút, muộn nhất 7 ngày, trong giờ mở cửa của cửa hàng, theo bước 5 phút.</p>
        </div>
      )}
      {value && mode === 'later' && !error && (
        <div className="alert success" data-testid="schedule-set">
          Hẹn nhận lúc <strong>{formatTime(value)}</strong>
        </div>
      )}
      {error && (
        <div className="alert error" role="alert" data-testid="schedule-error">
          {error}
        </div>
      )}
    </div>
  );
}
