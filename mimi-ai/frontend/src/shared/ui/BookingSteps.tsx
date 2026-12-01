import { Icon } from './Icon'
import styles from './BookingFlow.module.css'

export function BookingSteps({
  labels,
  current,
  onSelect,
}: {
  labels: string[]
  current: number
  onSelect: (index: number) => void
}) {
  return (
    <ol className={styles.steps} aria-label="Tiến trình đặt vé">
      {labels.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? 'step' : undefined}
          data-done={index < current}
        >
          <button
            type="button"
            className={styles.stepButton}
            disabled={index >= current}
            onClick={() => onSelect(index)}
            aria-label={`Quay lại bước ${label}`}
          >
            <span aria-hidden="true">
              {index < current ? <Icon name="check" size={13} /> : index + 1}
            </span>
            <small>{label}</small>
          </button>
        </li>
      ))}
    </ol>
  )
}
