import { useEffect, useState } from 'react'

// A switch loads another document. Only transfer view state to the matching
// URL in this tab. Nothing is added to public URLs or to the saved ticket.
const key = 'gqy20:language-switch'
export function carryView(href, kind, state) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ href, kind, state, at: Date.now() }))
  } catch { /* Navigation still works with storage disabled. */ }
}

export function useCarriedView(kind) {
  const [item] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key))
      if (saved?.href === window.location.href && saved.kind === kind && Date.now() - saved.at < 60000)
        return saved
    } catch { /* Invalid or disabled tab storage. */ }
    return null
  })
  useEffect(() => {
    if (!item) return
    try { sessionStorage.removeItem(key) } catch { /* Optional. */ }
  }, [item])
  return item?.state
}
