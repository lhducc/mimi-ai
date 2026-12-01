import type { ReactNode, Ref } from 'react'
import { Icon } from './Icon'
import styles from './ServiceHeader.module.css'

export function ServiceHeader({
  title,
  onBack,
  backLabel = 'Về trang chủ',
  headingRef,
  level = 1,
  action,
}: {
  action?: ReactNode
  level?: 1 | 2
  title: string
  onBack: () => void
  backLabel?: string
  headingRef?: Ref<HTMLHeadingElement>
}) {
  const Heading = level === 2 ? 'h2' : 'h1'
  return (
    <header className={styles.header}>
      <button className={styles.back} onClick={onBack} aria-label={backLabel}>
        <Icon name="arrowLeft" size={21} />
      </button>
      <Heading ref={headingRef} tabIndex={-1}>
        {title}
      </Heading>
      {action && <div className={styles.action}>{action}</div>}
    </header>
  )
}
