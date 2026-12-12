const RUNTIME_ROOT = '/runtime/home'

export const GODOT_RUNTIME_URL = `${RUNTIME_ROOT}/index.html?embed=1`

const SHELL_ASSETS = [
  { href: `${RUNTIME_ROOT}/index.js`, as: 'script' },
  { href: `${RUNTIME_ROOT}/index.pck`, as: 'fetch' },
]

const ENGINE_ASSET = {
  href: `${RUNTIME_ROOT}/index.wasm`,
  as: 'fetch',
  type: 'application/wasm',
}

function appendPrefetch(asset) {
  if (document.head.querySelector(`link[data-godot-prefetch="${asset.href}"]`)) return

  const link = document.createElement('link')
  link.rel = 'prefetch'
  link.href = asset.href
  link.as = asset.as
  link.dataset.godotPrefetch = asset.href
  if (asset.type) link.type = asset.type
  if (asset.as === 'fetch') link.crossOrigin = 'anonymous'
  document.head.appendChild(link)
}

/**
 * Warm the small loader files while the browser is idle. The 39 MB engine is
 * only prefetched after explicit RUN intent, so mobile/save-data visitors do
 * not pay for Godot while reading the normal homepage.
 */
export function warmGodotRuntime({ includeEngine = false } = {}) {
  if (typeof document === 'undefined') return

  SHELL_ASSETS.forEach(appendPrefetch)
  if (includeEngine) appendPrefetch(ENGINE_ASSET)
}

export function getRuntimeSupportIssue({ probe = true } = {}) {
  if (typeof window === 'undefined' || window.isSecureContext === undefined) return null
  if (!window.isSecureContext) return 'secure-context'
  if (typeof window.WebAssembly === 'undefined') return 'webassembly'

  // Do not create a graphics context just to browse a project.
  if (!probe) return window.WebGL2RenderingContext ? null : 'webgl2'
  const canvas = document.createElement('canvas')
  if (!canvas.getContext('webgl2')) return 'webgl2'
  return null
}

// The same-origin Godot export writes real byte counts and errors into its
// startup overlay. Read the exported contract without modifying generated files.
export function watchStartup(frame, report) {
  const doc = frame.contentDocument
  const progress = doc?.getElementById('status-progress')
  const notice = doc?.getElementById('status-notice')
  if (!doc?.getElementById('canvas') || (progress && !frame.contentWindow.Engine)) {
    report({ failed: true })
    return
  }
  function update() {
    if (notice?.textContent.trim()) {
      report({ failed: true })
    } else if (!progress?.isConnected) {
      report({ starting: true })
    } else if (progress.position >= 0 && progress.hasAttribute('max')) {
      report({ loaded: progress.value, total: progress.max })
    }
  }
  const observer = new MutationObserver(update)
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'max'] })
  update()
  return () => observer.disconnect()
}
