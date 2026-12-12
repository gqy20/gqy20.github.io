// Only aggregate numbers in the current page's memory. No URLs, IDs or beacons.
export const health = { errors: 0, resources: 0, paint: 0, interaction: 0 }

export function observePage() {
  window.addEventListener('error', event => {
    if (event.target === window) health.errors++
    else health.resources++
  }, true)
  window.addEventListener('unhandledrejection', () => health.errors++)
  const types = globalThis.PerformanceObserver?.supportedEntryTypes || []
  for (const [type, field] of [['largest-contentful-paint', 'paint'], ['event', 'interaction']]) {
    if (!types.includes(type)) continue
    const observer = new PerformanceObserver(list => {
      for (const item of list.getEntries()) {
        const value = field === 'paint' ? item.startTime : item.duration
        health[field] = Math.max(health[field], Math.round(value))
      }
    })
    observer.observe({ type, buffered: true, ...(type === 'event' && { durationThreshold: 40 }) })
  }
}
