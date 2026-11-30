interface Props {
  value: number;
  onChange?: (v: number) => void;
  label: string;
}

/** Chấm sao 1–5; không truyền onChange thì chỉ hiển thị. */
export default function Stars({ value, onChange, label }: Props) {
  return (
    <div className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${label}: ${value} sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          className={n <= value ? 'star on' : 'star'}
          onClick={() => onChange?.(n)}
          aria-label={`${n} sao`}
          role={onChange ? 'radio' : undefined}
          aria-checked={onChange ? n === value : undefined}
        >
          ★
        </button>
      ))}
    </div>
  );
}
