import { useEffect, useEffectEvent } from 'react'
import type { Service } from '@/shared/types/services'
import type { UiController, UiHandler, UiState } from '@/shared/lib/uiActions'

export function useAiSurface(
  controller: UiController | undefined,
  service: Service | undefined,
  state: UiState,
  apply: UiHandler,
) {
  const applyCurrent = useEffectEvent(apply)
  const register = controller?.register
  const publish = controller?.publish
  useEffect(() => {
    if (register && service) return register(service, (patch) => applyCurrent(patch))
  }, [register, service])
  useEffect(() => {
    if (publish && service) publish(service, state)
  }, [publish, service, state])
}
