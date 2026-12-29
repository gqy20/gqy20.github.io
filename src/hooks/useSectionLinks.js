import { msg } from '../i18n/common.js'
import { isHomeDocument, localPath, routePath, localeOf, locale } from '../i18n/routes.js'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { turnPage } from '../components/study/turnPage.js'

const sections = {
  projects: { source:'catalog', label:msg('projectDirectory'), path:'/projects?view=all' },
  blog: { source:'blog', label:msg('blogIndex'), path:'/blog' },
}

// The selected tab restores its own list, even when Esc leads back to a different source.
export function useSectionLinks(enabled = true) {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const [, section, slug] = pathname.split('/')
  const parent = slug && sections[section]
  const native = !isHomeDocument()
  const restore = parent && state?.sourcePanel === parent.source
  const referrer = native && document.referrer ? new URL(document.referrer) : null
  const nativeList = parent && referrer?.origin === location.origin && localeOf(referrer.pathname) === locale &&
    routePath(referrer.pathname).replace(/\/$/, '') === '/' + section && window.history.length > 1

  function link(path) {
    const up = (parent && path === section) || (!enabled && path === "projects")
    const dest = up ? (restore && state.sourcePath ? state.sourcePath : sections[path].path) : '/' + path
    const href = up && nativeList ? referrer.pathname + referrer.search :
      dest.replace(/\/?(\?|$)/, '/$1')
    return {
      href: localPath(href),
      'data-tip': up ? msg('backTo', { destination: sections[path].label }) : undefined,
      onClick(event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        if (native && !(up && nativeList)) return
        event.preventDefault()
        if (up && nativeList) window.history.back()
        else if (up && restore) turnPage('back', () => navigate(-1))
        else navigate(dest)
      },
    }
  }

  useEffect(() => {
    if (!enabled || (!state?.sourcePanel && !parent)) return
    function escape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
          event.target.closest?.('input, textarea, select, [contenteditable], .fold-menu') ||
          document.querySelector('dialog[open], [aria-expanded="true"].fold-trigger, .reading-focus, .player-retry')) return
      event.preventDefault()
      if (state?.sourcePanel) navigate(-1)
      else if (nativeList) window.history.back()
      else if (native) window.location.assign(link(section).href)
      else navigate(parent.path)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [state, parent, section, navigate, nativeList, native, enabled])
  return link
}
