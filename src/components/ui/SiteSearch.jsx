import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LuSearch, LuActivity, LuBookOpen, LuFolder, LuFlaskConical, LuCompass, LuPlay } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'
import { projectLabel } from '../../data/portfolio.js'
import { profiles } from '../../data/projectProfiles.js'
import ProjectDemo from '../ProjectDemo.jsx'
import { useProjectsData } from '../../hooks/useProjectsData.js'
import { findContent } from '../../utils/findContent.js'
import { health } from '../../utils/sessionHealth.js'
import './SiteSearch.css'

export function SearchButton() {
  return (
    <button
      className="open-search"
      aria-label="全站搜索"
      data-tip="搜索" data-key={/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}
      aria-keyshortcuts="Control+k Meta+k"
      aria-haspopup="dialog"
      onClick={() => window.dispatchEvent(new Event('site-search'))}
    >
      <LuSearch aria-hidden />
    </button>
  )
}

export default function SiteSearch() {
  const location = useLocation()
  const navigate = useNavigate()
  const entries = useRef(new Map())
  const entryId = location.key + ":" + location.pathname + location.search
  const resume = useRef(null)
  const [open, setOpen] = useState(null)
  const dismiss = useCallback(() => setOpen(null), [])
  useLayoutEffect(() => {
    const saved = entries.current.get(entryId)
    entries.current.delete(entryId)
    setOpen(saved || null)
    resume.current = location.state?.searchOrigin ? entries.current.get(location.state.searchOrigin) : null
    // A static result loads a new document. Consume its tab-local handoff once.
    try {
      const handoff = JSON.parse(sessionStorage.getItem('search:handoff'))
      sessionStorage.removeItem('search:handoff')
      if (handoff?.url === window.location.href && Date.now() - handoff.time < 60000)
        resume.current = handoff.snapshot
    } catch { /* Browsing with storage disabled still supports in-page searches. */ }
    const html = document.documentElement
    html.toggleAttribute('data-search-resume', !!resume.current?.query)
    return () => html.removeAttribute('data-search-resume')
  }, [entryId, location.state?.searchOrigin])
  function visit(event, result, snapshot) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
    if (document.querySelector('#root[data-post],#root[data-project],#root[data-page]')) {
      try {
        sessionStorage.setItem('search:handoff', JSON.stringify({url:event.currentTarget.href, time:Date.now(), snapshot}))
      } catch { /* Follow the canonical link even without storage. */ }
      return
    }
    event.preventDefault()
    const sourcePath = location.pathname + location.search
    if (sourcePath === result.path) return dismiss()
    entries.current.set(entryId, snapshot)
    dismiss()
    navigate(result.path, { state:{ sourcePanel:'search', sourcePath, searchOrigin:entryId, fromCatalog:result.type === '实验室' } })
  }
  useEffect(() => {
    function show(event) {
      if (event.type === 'keydown') {
        if ((!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== 'k' || event.isComposing) return
        event.preventDefault()
      }
      if (document.querySelector('dialog[open]')) return
      setOpen(resume.current || {})
      resume.current = null
      document.documentElement.removeAttribute('data-search-resume')
    }
    window.addEventListener('site-search', show)
    window.addEventListener('keydown', show)
    return () => {
      window.removeEventListener('site-search', show)
      window.removeEventListener('keydown', show)
    }
  }, [])
  return open ? <Lookup dismiss={dismiss} initial={open} visit={visit} /> : null
}

// Leave space for two rows under a centered input. Longer lists lift the
// input only until scrolling the results becomes more useful than moving it.
export function searchLayout(height, bar, content) {
  const edge = Math.min(24, height * 0.04)
  const center = (height - bar) / 2
  const space = Math.max(0, Math.min(content, 448, height * 0.6, height - bar - 2 * edge))
  const lift = Math.max(0, space - 120) * 0.62
  const top = Math.max(edge, Math.min(center - lift, height - edge - bar - space))
  return { top: Math.round(top), space: Math.ceil(space) }
}

function useSearchPosition(dialog, body, reservePreview) {
  useLayoutEffect(() => {
    const el = dialog.current
    const content = body.current
    const viewport = window.visualViewport
    let previous
    function fit() {
      const height = viewport?.height || window.innerHeight
      // Reserve preview space before the pointer settles. Changing selection
      // must not move the list out from underneath the cursor.
      const reserve = reservePreview && height >= 560
      el.toggleAttribute('data-preview-space', reserve)
      const { top, space } = searchLayout(
        height,
        el.querySelector('.search-field').offsetHeight + (reserve ? 144 : 0),
        content.offsetHeight,
      )
      const y = top + (viewport?.offsetTop || 0)
      if (previous?.y === y && previous.space === space) return
      // Give a narrowing query time to settle before following it down.
      const narrowing =
        previous?.height === height && space < previous.space && el.querySelector('input').value.trim()
      el.style.setProperty('--return-delay', narrowing ? '150ms' : '0ms')
      el.style.setProperty('--search-y', y + 'px')
      el.style.setProperty('--results-space', space + 'px')
      previous = { y, space, height }
    }
    fit()
    const observer = window.ResizeObserver ? new window.ResizeObserver(fit) : new window.MutationObserver(fit)
    if (window.ResizeObserver) observer.observe(content)
    else observer.observe(content, { childList: true, subtree: true, characterData: true })
    window.addEventListener('resize', fit)
    viewport?.addEventListener('resize', fit)
    viewport?.addEventListener('scroll', fit)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', fit)
      viewport?.removeEventListener('resize', fit)
      viewport?.removeEventListener('scroll', fit)
    }
  }, [dialog, body, reservePreview])
}

const icons = { 项目:LuFolder, 笔记:LuBookOpen, 实验室:LuFlaskConical, 课程:LuPlay, 导航:LuCompass }

function Lookup({ dismiss, initial, visit }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const body = useRef(null)
  const [query, setQuery] = useState(initial.query || '')
  const [selected, select] = useState(initial.index || 0)
  const [preview, setPreview] = useState(null)
  const [details, setDetails] = useState(false)
  const [closing, setClosing] = useState(false)
  const { data, loading, error, retry } = useProjectsData()
  const quick = !query.trim()
  const results = findContent(query, data?.allProjects)
  const index = Math.min(selected, results.length - 1)
  const current = results[index]
  const profile = current?.type === '项目' && profiles[current.name]
  const projectSelected = !!profile && !quick
  useEffect(() => {
    if (projectSelected && !navigator.connection?.saveData) import('../ProjectDetail.jsx').catch(() => {})
  }, [projectSelected])
  useEffect(() => {
    setPreview(null)
    if (!profile?.steps) return
    const timer = setTimeout(() => setPreview(profile), 500)
    return () => clearTimeout(timer)
  }, [profile, query])

  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    input.current.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  useSearchPosition(dialog, body, results.some(item => item.type === '项目' && profiles[item.name]?.steps))
  useLayoutEffect(() => {
    body.current.parentElement.scrollTop = query === initial.query ? initial.scroll : 0
  }, [query, details, initial])
  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(dismiss, 180)
    return () => clearTimeout(timer)
  }, [closing, dismiss])

  function close() {
    if (!dialog.current.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) dismiss()
    else setClosing(true)
  }
  function keydown(event) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
      event.stopPropagation()
      event.preventDefault()
      close()
      return
    }
    if (closing || event.target !== input.current || !results.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      dialog.current.querySelector('[aria-selected=true]')?.click()
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const next = (index + (event.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length
      select(next)
      document.getElementById('hit-' + next)?.scrollIntoView({ block: 'nearest' })
    }
  }
  return (
    <dialog
      ref={dialog}
      className={'site-search' + (closing ? ' is-closing' : '')}
      aria-label="全站搜索"
      onKeyDown={keydown}
      onClick={(event) => {
        if (event.target === dialog.current) close()
      }}
      onAnimationEnd={(event) => {
        if (closing && event.animationName === 'search-out') dismiss()
      }}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <div className="search-field">
        <LuSearch aria-hidden />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-label="搜索全站"
          aria-expanded="true"
          placeholder="搜索项目、文章、课程…"
          autoComplete="off"
          enterKeyHint="search"
          spellCheck="false"
          aria-controls="search-hits"
          aria-activedescendant={index >= 0 ? 'hit-' + index : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            select(0)
            setDetails(false)
          }}
        />
        <small role="status">{!quick && (loading ? '…' : results.length + ' 项')}</small>
        {quick && (
          <button
            aria-label="本页性能"
            data-tip="本页性能"
            aria-expanded={details}
            onClick={() => setDetails(!details)}
          >
            <LuActivity aria-hidden />
          </button>
        )}
        <button className="search-dismiss" aria-label="收起搜索" onClick={close}>
          <kbd>esc</kbd>
          <span>取消</span>
        </button>
      </div>
      <div className="search-viewport">
        <div ref={body} className="search-content">
          {details && (
            <section className="session-health">
              <h3>本页性能</h3>
              <dl>
                <div>
                  <dt>最大内容绘制</dt>
                  <dd>{health.paint ? health.paint + ' ms' : '—'}</dd>
                </div>
                <div>
                  <dt>最长事件耗时</dt>
                  <dd>{health.interaction ? health.interaction + ' ms' : '—'}</dd>
                </div>
                <div>
                  <dt>加载失败</dt>
                  <dd>{health.resources}</dd>
                </div>
                <div>
                  <dt>脚本错误</dt>
                  <dd>{health.errors}</dd>
                </div>
              </dl>
              <small>仅本页，从打开到现在。未测到的项目显示为 —。</small>
            </section>
          )}
          {error && (
            <button className="search-retry" onClick={retry}>
              重试项目目录
            </button>
          )}
          <div
            className={'search-hits' + (quick ? ' quick-links' : '')}
            id="search-hits"
            role="listbox"
            aria-label={quick ? '快速前往' : '搜索结果'}
          >
            {results.map((result, i) => {
              const Icon = icons[result.type]
              return (
              <a
                key={result.path}
                href={result.publicPath || '/#' + result.path}
                id={'hit-' + i}
                role="option"
                aria-selected={index === i}
                onPointerMove={(event) => {
                  if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) select(i)
                }}
                onClick={event => visit(event, result, { query, index:i, scroll:body.current.parentElement.scrollTop })}
              >
                {!quick && <Icon aria-hidden />}
                {quick ? <span>{shortNames[result.path] || result.name}</span> :
                  <span><strong>{result.type==='项目'?projectLabel(result.name):result.name}</strong>{result.summary && <small>{result.summary}</small>}</span>}
              </a>
              )
            })}
          </div>
          {!results.length && (
            <p role="status">{loading ? '正在读取项目…' : '没有匹配内容，试试其他关键词。'}</p>
          )}
        </div>
      </div>
      {preview && preview === profile && <div aria-hidden className="search-sample">
        <ProjectDemo compact profile={preview} />
      </div>}
    </dialog>
  )
}

const shortNames = {
  '/projects?view=all': '项目',
  '/blog': '博客',
  '/courses/git': '课程',
  '/journey': '历程',
  '/about': '关于',
}
