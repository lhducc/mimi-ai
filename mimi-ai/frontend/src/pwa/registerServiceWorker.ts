/** A new version activates as soon as it is installed and is used from the next page load; open pages are never reloaded. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        // Check right away too: a tab restored from history would otherwise keep the old version until it is hidden.
        if (navigator.onLine) void registration.update().catch(() => {})
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine) {
            void registration.update().catch(() => {
              /* Keep the installed UI available offline. */
            })
          }
        })
      })
      .catch(() => {
        /* Installation may be unavailable in private browsing or while offline. */
      })
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
