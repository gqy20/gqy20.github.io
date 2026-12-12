// Only successful results survive a failed request. Concurrent consumers share
// the same in-flight request, including React StrictMode's second effect.
export function resourceCache(load) {
  const entries = new Map()
  return key => {
    if (!entries.has(key)) {
      const task = load(key).catch(error => {
        entries.delete(key)
        throw error
      })
      entries.set(key, task)
    }
    return entries.get(key)
  }
}

export async function readResource(url, type) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('Resource unavailable: ' + response.status)
    }
    return await response[type]()
  } finally {
    clearTimeout(timer)
  }
}
