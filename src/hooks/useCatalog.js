import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { readStudy, remember } from '../components/study/ambience.js'

// Filters belong to the address. Position and keyboard focus belong only to
// the current history entry, so sharing a link doesn't share private state.
export function useCatalog(ready = true) {
  const { pathname, search, key, state } = useLocation()
  const navigate = useNavigate()
  const root = useRef(null)
  const entry = useRef(key)
  const params = new URLSearchParams(search)

  function update(values) {
    const next = new URLSearchParams(search)
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    navigate({ pathname, search: next.toString() }, { replace: true, state })
  }

  useLayoutEffect(() => { entry.current = key }, [key])
  useLayoutEffect(() => {
    if (!ready) {
      window.scrollTo(0, 0)
      return
    }
    const el = root.current
    const saved = readStudy('catalog:' + pathname + entry.current)
    const items = () => [...el.querySelectorAll('a, button, input')]
    if (saved) {
      const target = saved.project && items().find(item => item.dataset.projectLink === saved.project)
      const focus = target || items()[saved.focus]
      focus?.focus({ preventScroll: true })
    }
    window.scrollTo(0, saved?.y || 0)
    return () => {
      remember('catalog:' + pathname + entry.current, {
        y: window.scrollY, focus: items().indexOf(document.activeElement),
        project: el.querySelector('[data-project-origin]')?.dataset.projectLink || document.activeElement?.dataset.projectLink,
      })
    }
  }, [pathname, ready])

  return { root, params, update }
}
