/** Register beside index.html so each GitHub Pages project has its own scope. */
export function registerOffline(): void {
  if (import.meta.env.DEV || !window.isSecureContext || !('serviceWorker' in navigator)) return
  const start = () => {
    const root = new URL('./', document.baseURI)
    navigator.serviceWorker
      .register(new URL('sw.js', root), {
        scope: root.href,
        updateViaCache: 'none',
      })
      .catch((error) => {
        // Private browsing and restricted web views may disable service workers.
        console.warn('Offline mode unavailable.', error)
      })
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
