import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function PageHeader({
  title,
  icon,
  identity,
  detail,
  action,
}: {
  title: string
  icon: IconName
  identity?: string
  detail?: string
  action?: ReactNode
}) {
  return (
    <header className={`context-header${identity ? ' context-header-profile' : ''}`}>
      <span className="context-header-mark" aria-hidden="true">
        {identity ? (
          identity.trim().charAt(0).toLocaleUpperCase('vi')
        ) : (
          <Icon name={icon} size={23} />
        )}
      </span>
      <div className="context-header-copy">
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {action && <div className="context-header-action">{action}</div>}
    </header>
  )
}
