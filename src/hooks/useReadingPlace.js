import { carryView, useCarriedView } from '../i18n/handoff.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { readStudy, remember } from '../components/study/ambience.js'
import { savedProgress, saveVisit } from '../components/study/visits.js'

// A local bookmark is anchored to a paragraph, not to the old screen height.
function blockAt(article) {
  const blocks = [...article.querySelectorAll('.markdown-content > *')]
  const index = blocks.findIndex(el => el.getBoundingClientRect().bottom > 94)
  if (index < 0) return null
  const rect = blocks[index].getBoundingClientRect()
  return { index, fraction: Math.max(0, (94 - rect.top) / Math.max(1, rect.height)) }
}

function jump(article, mark) {
  const el = article.querySelectorAll('.markdown-content > *')[mark.index]
  if (!el) return
  const { top, height } = el.getBoundingClientRect()
  window.scrollTo(0, window.scrollY + top + height * mark.fraction - 94)
}

export function useReadingPlace(articleRef, slug, loaded, fromCatalog, entry) {
  const carried = useCarriedView('reading')
  const switched = carried?.slug === slug && entry === 'default'
  const [focused, setFocused] = useState(() => switched && carried.focused === true)

  // Translations keep the same section hierarchy, but paragraphs can split.
  function switchLanguage(href) {
    const heads = [...(articleRef.current?.querySelectorAll('h2,h3') || [])]
    const section = heads.findLastIndex(el => el.getBoundingClientRect().top <= 110)
    carryView(href, 'reading', { slug, section, focused })
  }
  const [size, setSize] = useState(lastSize)
  const anchor = useRef(null)
  const mode = useRef(focused)
  useLayoutEffect(() => { mode.current = focused }, [focused])
  function changeLayout(op) {
    const article = articleRef.current
    if (article && article.getBoundingClientRect().bottom > 94 && article.getBoundingClientRect().top < 94) anchor.current = blockAt(article)
    op()
  }
  useLayoutEffect(() => {
    if (anchor.current && articleRef.current) jump(articleRef.current, anchor.current)
    anchor.current = null
  }, [focused, size, articleRef])

  useLayoutEffect(() => {
    if (!loaded) return
    const article = articleRef.current
    const key = 'reading:' + slug
    saveVisit('article', slug)
    const handoff = readStudy('terminalArticle')
    if (handoff) remember('terminalArticle', null)
    const viaTerminal = handoff?.path === '/blog/' + slug && Date.now() - handoff.time < 60000
    const last = readStudy('readingPlace')
    const returning = last?.slug === slug && (viaTerminal || fromCatalog ||
      (entry !== 'default' && last.entry === entry) || window.history.state?.readingSlug === slug)
    if (switched && Number.isInteger(carried.section) && carried.section >= 0) {
      const heading = article.querySelectorAll('h2,h3')[carried.section]
      if (heading) window.scrollBy(0, heading.getBoundingClientRect().top - 94)
    } else if (returning || fromCatalog || viaTerminal) {
      const mark = returning ? last.mark : savedProgress(slug)
      if (returning && last.focused !== mode.current) {
        anchor.current = mark
        setFocused(last.focused)
      } else if (mark) jump(article, mark)
      else window.scrollTo(0, readStudy(key, 0))
    }
    let timer
    let moved = false
    function store() {
      if (!moved) return
      const rect = article.getBoundingClientRect()
      const percent = Math.round(100 * Math.min(1, (94 - rect.top) / Math.max(1, rect.height - window.innerHeight + 94)))
      if (percent <= 0) {
        if (fromCatalog) remember(key, 0)
        return
      }
      const place = blockAt(article)
      if (place) saveVisit('reading', JSON.stringify({ slug, percent, ...place }))
      if (fromCatalog) remember(key, percent < 100 ? window.scrollY : 0)
    }
    function scroll() {
      moved = true
      clearTimeout(timer)
      timer = setTimeout(store, 250)
    }
    function escape(e) {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open],.mermaid-block.is-fullscreen')) {
        changeLayout(() => setFocused(false))
      }
    }
    // Store just the last article in this tab. Static links can unload the
    // document before the debounced scroll write or React cleanup runs.
    function leave(event) {
      store()
      const mark = article.getBoundingClientRect().top < 94 ? blockAt(article) : null
      remember('readingPlace', { slug, entry, mark, focused: mode.current })
      if (event?.type === 'pagehide') {
        window.history.replaceState({ ...window.history.state, readingSlug: slug }, '')
      }
    }
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('pagehide', leave)
    window.addEventListener('keydown', escape)
    return () => {
      clearTimeout(timer)
      leave()
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('keydown', escape)
    }
  }, [loaded, slug, fromCatalog, articleRef, entry, switched, carried])

  return {
    focused, size, switchLanguage, toggle: () => changeLayout(() => setFocused(!focused)),
    resize: delta => changeLayout(() => {
      remember('textSize', size + delta)
      setSize(size + delta)
    }),
  }
}

function lastSize() {
  const size = readStudy('textSize', 18)
  return [16,18,20,22,24].includes(size) ? size : 18
}
