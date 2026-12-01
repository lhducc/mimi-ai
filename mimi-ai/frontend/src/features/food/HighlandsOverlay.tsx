import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from '@/shared/ui/Icon'
import styles from './HighlandsBooking.module.css'
export function HighlandsOverlay({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = overflow
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={styles.overlay}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className={styles.overlayHeader}>
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="soft-button"
          aria-label={`Đóng ${title.toLowerCase()}`}
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
