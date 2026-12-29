import { msg } from '../../i18n/study.js'
// The destination is prefetched by StudyLink. Release the new snapshot on
// router commit and abandon slow captures without blocking navigation.
let transition
let waiting

export function pageReady() {
  waiting?.()
}

export function turnPage(direction, go) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    go()
    return
  }
  if (transition) {
    transition.skipTransition()
    pageReady()
  }
  const root = document.documentElement
  root.dataset.turn = direction
  let timedOut = false
  const current = document.startViewTransition(() => new Promise(resolve => {
    if (transition !== current) return resolve()
    if (timedOut) {
      go()
      resolve()
      return
    }
    waiting = () => {
      waiting = null
      resolve()
    }
    go()
  }))
  transition = current
  // Skipping a slow or superseded snapshot rejects ready even when navigation succeeds.
  current.ready.catch(error => {
    if (error.name !== 'AbortError') console.warn(msg('pageSnapshotUnavailable'), error)
  })
  const clear = () => {
    clearTimeout(timer)
    if (transition !== current) return
    pageReady()
    transition = null
    delete root.dataset.turn
  }
  const timer = setTimeout(() => {
    // skipTransition still runs the DOM update if capture hasn't begun.
    if (transition !== current) return
    timedOut = true
    current.skipTransition()
    pageReady()
    delete root.dataset.turn
  }, 540)
  current.finished.then(clear, clear)
}
