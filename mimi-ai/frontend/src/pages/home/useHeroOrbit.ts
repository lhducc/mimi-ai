import { useEffect } from 'react'
import type { RefObject } from 'react'

const duration = 32000

export function useHeroOrbit(scene: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const element = scene.current
    if (!element) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animations: Animation[] = []
    let visible = true
    let ready = false
    let disposed = false
    let lastSize = ''
    let frameA = 0
    let frameB = 0
    let settleTimer = 0
    const sync = () => {
      for (const animation of animations) {
        if (!ready || reduce.matches || !visible) animation.pause()
        else animation.play()
      }
    }
    const rebuild = () => {
      const size = `${element.clientWidth}:${element.clientHeight}`
      if (size === lastSize) return
      lastSize = size
      const elapsed = Number(animations[0]?.currentTime ?? 0)
      for (const animation of animations) animation.cancel()
      const width = element.clientWidth
      const scale = Number(getComputedStyle(element).getPropertyValue('--orbit-scale')) || 1
      const rx = width * 0.36 * scale
      const ry = Math.min(element.clientHeight * 0.3, width * (width < 180 ? 0.34 : 0.25)) * scale
      const track = element.querySelector<HTMLElement>('[data-orbit-track]')
      if (track) {
        track.style.width = `${rx * 2}px`
        track.style.height = `${ry * 2}px`
      }
      const tilt = -Math.PI / 10
      const frames: Keyframe[] = Array.from({ length: 65 }, (_, i) => {
        const angle = (i / 64) * Math.PI * 2
        const depth = (Math.sin(angle) + 1) / 2
        const x = rx * Math.cos(angle) * Math.cos(tilt) - ry * Math.sin(angle) * Math.sin(tilt)
        const y = rx * Math.cos(angle) * Math.sin(tilt) + ry * Math.sin(angle) * Math.cos(tilt)
        return {
          offset: i / 64,
          transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${0.62 + depth * 0.43}) rotate(${Math.cos(angle) * 7}deg)`,
          opacity: 0.5 + depth * 0.5,
          filter: `blur(${(1 - depth) * 0.8}px)`,
          zIndex: depth >= 0.5 ? 4 : 1,
        }
      })
      animations = [...element.querySelectorAll<HTMLElement>('[data-orbit-item]')].map(
        (item, i) => {
          const animation = item.animate(frames, {
            duration,
            iterations: Infinity,
            easing: 'linear',
          })
          animation.pause()
          animation.currentTime = elapsed + (i * duration) / 5
          return animation
        },
      )
      sync()
    }
    const prepareMotion = () => {
      const images = [
        ...document.querySelectorAll<HTMLImageElement>('.home-hero img, .companion-orb img'),
      ]
      void Promise.allSettled([
        document.fonts.ready,
        ...images.map((image) => image.decode()),
      ]).then(() => {
        if (disposed) return
        frameA = requestAnimationFrame(() => {
          frameB = requestAnimationFrame(() => {
            settleTimer = window.setTimeout(() => {
              ready = true
              element.dataset.orbitReady = 'true'
              sync()
            }, 500)
          })
        })
      })
    }
    const resize = new ResizeObserver(rebuild)
    resize.observe(element)
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      sync()
    })
    intersection.observe(element)
    reduce.addEventListener('change', sync)
    rebuild()
    if (document.readyState === 'complete') prepareMotion()
    else window.addEventListener('load', prepareMotion, { once: true })
    return () => {
      disposed = true
      window.removeEventListener('load', prepareMotion)
      window.clearTimeout(settleTimer)
      cancelAnimationFrame(frameA)
      cancelAnimationFrame(frameB)
      resize.disconnect()
      intersection.disconnect()
      reduce.removeEventListener('change', sync)
      for (const animation of animations) animation.cancel()
    }
  }, [scene])
}
