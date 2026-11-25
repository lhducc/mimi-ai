/** Updates wait for existing app windows to close, preserving unfinished forms and bookings. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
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
