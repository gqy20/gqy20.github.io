import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LuSearch, LuCornerDownLeft, LuActivity } from 'react-icons/lu'
import { useProjectsData } from '../../hooks/useProjectsData.js'
import { findContent } from '../../utils/findContent.js'
import { health } from '../../utils/sessionHealth.js'
import './SiteSearch.css'

export function SearchButton() {
  return <button className="open-search" aria-label="全站搜索" title="全站搜索  Ctrl / ⌘ K"
    aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event('site-search'))}>
    <LuSearch aria-hidden />
  </button>
}

export default function SiteSearch() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    function show(event) {
      if (event.type === 'keydown') {
        if ((!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== 'k' || event.isComposing) return
        event.preventDefault()
      }
      if (!document.querySelector('dialog[open]')) setOpen(true)
    }
    window.addEventListener('site-search', show)
    window.addEventListener('keydown', show)
    return () => {
      window.removeEventListener('site-search', show)
      window.removeEventListener('keydown', show)
    }
  }, [])
  return open ? <Lookup dismiss={() => setOpen(false)} /> : null
}

function Lookup({ dismiss }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [selected, select] = useState(0)
  const [details, setDetails] = useState(false)
  const { data, loading, error, retry } = useProjectsData()
  const results = findContent(query, data?.allProjects)
  const index = Math.min(selected, results.length - 1)
  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    input.current.focus()
    return () => el.close()
  }, [])
  useEffect(() => {
    const close = () => dismiss()
    window.addEventListener('hashchange', close)
    return () => window.removeEventListener('hashchange', close)
  }, [dismiss])
  function keydown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      event.preventDefault()
      dismiss()
    }
    if (event.target !== input.current || event.nativeEvent.isComposing || !results.length) return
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
  return <dialog ref={dialog} className="site-search" aria-label="全站搜索" onKeyDown={keydown}
    onClick={event => { if (event.target === dialog.current) dismiss() }}
    onCancel={event => { event.preventDefault(); dismiss() }}>
    <div>
      <label>
        <LuSearch aria-hidden />
        <input ref={input} type="search" role="combobox" aria-label="搜索全站" aria-expanded="true"
          placeholder="项目、文章、课程…" autoComplete="off" spellCheck="false"
          aria-controls="search-hits" aria-activedescendant={index >= 0 ? 'hit-' + index : undefined}
          value={query} onChange={e => { setQuery(e.target.value); select(0); setDetails(false) }} />
      </label>
      <div key={query} className="search-hits" id="search-hits" role="listbox" aria-label="搜索结果">
        {results.map((result, i) => <a key={result.path} href={'/#' + result.path}
          id={'hit-' + i} role="option" aria-selected={index === i}
          onPointerMove={event => { if (event.pointerType === 'mouse') select(i) }}
          onClick={dismiss}>
          <small>{result.type}</small><span>{result.name}</span><LuCornerDownLeft aria-hidden />
        </a>)}
      </div>
      {!results.length && !loading && <p role="status">没有匹配内容，试试项目名或关键词。</p>}
      {error && <button onClick={retry}>重试项目目录</button>}
      <footer>
        <small role="status">{loading ? '读取目录…' : query.trim() ? results.length + ' 项' : '快速前往'}</small>
        <button aria-label="本页性能" title="本页性能" aria-expanded={details} onClick={() => setDetails(!details)}>
          <LuActivity aria-hidden />
        </button>
      </footer>
      {details && <section className="session-health">
        <h3>本页性能</h3>
        <dl>
          <div><dt>最大内容绘制</dt><dd>{health.paint ? health.paint + ' ms' : '—'}</dd></div>
          <div><dt>最慢交互</dt><dd>{health.interaction ? health.interaction + ' ms' : '—'}</dd></div>
          <div><dt>加载失败</dt><dd>{health.resources}</dd></div>
          <div><dt>脚本错误</dt><dd>{health.errors}</dd></div>
        </dl>
        <small>仅本页，从打开到现在。未测到的项目显示为 —。</small>
      </section>}
    </div>
  </dialog>
}
