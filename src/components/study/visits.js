// Only the last public identifiers are persisted, never a browsing log.
export function lastVisit(kind) {
  try { return window.localStorage.getItem('gqy20:last-' + kind) }
  catch { return null }
}

export function saveVisit(kind, value) {
  try { window.localStorage.setItem('gqy20:last-' + kind, value) }
  catch { /* Browsing still works without persistent storage. */ }
}
