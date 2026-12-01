import type { ComponentProps } from 'react'
import { useApp, type Page } from '@/app/AppContext'

type Props = Omit<ComponentProps<'a'>, 'href'> & { destination: Page }

export function LandingFeatureLink({ destination, onClick, ...props }: Props) {
  const { signedIn, requireLogin } = useApp()
  return (
    <a
      {...props}
      href={signedIn ? `#${destination}` : '#login'}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        requireLogin(destination)
      }}
    />
  )
}
