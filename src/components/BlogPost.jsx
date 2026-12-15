import { profiles } from "../data/projectProfiles.js"
import ReadingLinks from './ReadingLinks.jsx'
import { topics } from '../data/topics.js'
import { relatedNotes, illustrations } from './study/readingNotes.js'
import { copyText } from '../utils/clipboard.js'
import { InlineNotice, MissingPage, Pending, RecoveryBoundary } from './Recovery.jsx'
import { useState, useLayoutEffect, useEffect, useRef, useCallback, memo } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { BlogVisual } from './DeferredVisuals'
import './BlogPost.css'

import blogIndex from '../data/blog/index.json'
import { loadedArticle, prepareArticle } from '../utils/reading.js'
import { LuBookOpen, LuImages, LuShare2, LuGlasses, LuMinus, LuPlus, LuMinimize2 } from 'react-icons/lu'
import { useReadingPlace } from '../hooks/useReadingPlace.js'
import ReturnLink from './study/ReturnLink.jsx'
import PageHeader from './PageHeader.jsx'
import BackControl from './ui/BackControl.jsx'
import { ChapterIndex } from './ui/FoldMenu.jsx'

const allPosts = blogIndex.posts.filter(p => p.published !== false)
const standalone = !!document.getElementById('root')?.dataset.post

function BackToBlog({ className }) {
  if (standalone) return <BackControl icon={LuBookOpen} as="a" href="/blog/" className={className} label="博客列表" />
  return <ReturnLink to="/blog" label="博客列表" className={className} />
}

const BlogPost = () => {
  const { slug } = useParams()
  const { state } = useLocation()
  const post = allPosts.find(item => item.slug === slug)
  const related = Object.keys(profiles).filter(name => post?.projects?.includes(name.toLowerCase()))
  const [illustrated, setIllustrated] = useState(null)
  const [current, setCurrent] = useState(null)
  const article = post && (current?.id === post.id ? current : loadedArticle(post.id))
  const content = article?.text
  const MarkdownRenderer = article?.Renderer
  const loading = !!post && content === undefined
  const [error, setError] = useState(null)
  const [toc, setToc] = useState([])
  const [activeId, setActiveId] = useState('')
  const [toast, setToast] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [manualLink, setManualLink] = useState(null)

  const articleRef = useRef(null)
  const rootRef = useRef(null)
  const [indexed, setIndexed] = useState(null)
  const reader = useReadingPlace(articleRef, slug, !!content && indexed === slug, !!state?.sourcePanel)

  useLayoutEffect(() => {
    setIllustrated(null)
    setToc([])
    setActiveId('')
    setError(null)
    if (!standalone) window.scrollTo(0, 0)
  }, [slug])

  useEffect(() => {
    let active = true
    if (post && content === undefined) {
      prepareArticle(post.id).then(value => {
        if (active) setCurrent(value)
      }).catch(() => { if (active) setError('加载文章失败') })
    }
    return () => { active = false }
  }, [post, attempt, content])

  useLayoutEffect(() => {
    if (!content) return
    const root = articleRef.current
    if (!root) return
    const heads = Array.from(root.querySelectorAll('h2, h3'))
    const seen = new Set()
    const items = heads.map((h, i) => {
      let id = h.id || `bp-heading-${i}`
      if (!h.id) h.id = id
      if (seen.has(id)) { id = `${id}-${i}`; h.id = id }
      seen.add(id)
      return {
        id,
        text: (h.textContent || '').replace(/[#*`]/g, '').trim(),
        level: h.tagName.toLowerCase()
      }
    })
    setToc(items)
    setIndexed(slug)
    if (items.length) setActiveId(items[0].id)
  }, [content, slug])

  // cursor 指示条对齐 active 标题;active 项离开侧栏可视区时手动滚 aside(用 scrollTop,
  // 避免 scrollIntoView 的跨容器副作用——它会滚 window,干扰主滚动)。
  useEffect(() => {
    if (!activeId) return
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector('.toc-item.is-active')
      if (!el) return
      const cursor = document.querySelector('.toc-cursor')
      if (cursor) {
        cursor.style.top = `${el.offsetTop}px`
        cursor.style.height = `${el.offsetHeight}px`
      }
      const aside = document.querySelector('.blog-post-aside')
      const list = document.querySelector('.toc-list')
      if (aside && list) {
        const er = el.getBoundingClientRect()
        const ar = aside.getBoundingClientRect()
        if (er.top < ar.top - 2 || er.bottom > ar.bottom + 2) {
          aside.scrollTop = el.offsetTop + list.offsetTop - aside.clientHeight / 2 + el.offsetHeight / 2
        }
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [activeId])

  // TOC scroll-spy:scroll + rAF 调度 + 范围模式遍历(标题越线后保持高亮,直到下一个越线)。
  // 渲染轻量靠 TocItem 的 memo(activeId 变化只重渲染 2 项),故可直接 setActiveId 保证连续。
  useEffect(() => {
    if (!content) return
    const bar = rootRef.current.querySelector('.reading-progress')

    const OFFSET = 130
    let scrollRafId = 0
    const compute = () => {
      scrollRafId = 0
      if (!articleRef.current || !bar?.isConnected) return
      const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, window.scrollY / range)) + ')'
      const liveHeads = articleRef.current.querySelectorAll('h2, h3')
      let current = liveHeads[0]?.id || ''
      for (const h of liveHeads) {
        if (h.getBoundingClientRect().top <= OFFSET) current = h.id
        else break
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!scrollRafId) scrollRafId = requestAnimationFrame(compute)
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const observer = new ResizeObserver(onScroll)
    observer.observe(rootRef.current)
    window.addEventListener('resize', onScroll)
    compute()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scroll', onScroll)
      if (scrollRafId) cancelAnimationFrame(scrollRafId)
    }
  }, [toc, content])

  useLayoutEffect(() => {
    if (illustrated !== slug) return
    const figure = document.getElementById('post-illustration')
    if (figure && figure.getBoundingClientRect().top < 0) {
      figure.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
  }, [illustrated, slug])

  const handleShare = async () => {
    const url = import.meta.env.PROD
      ? new URL('/blog/' + encodeURIComponent(slug) + '/', window.location.origin).href
      : window.location.href
    const shareData = { title: post?.title, text: post?.excerpt, url }
    // 移动端优先系统分享
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
    if (isMobile && navigator.share) {
      try { await navigator.share(shareData) } catch (e) { if (e.name !== "AbortError") setManualLink(url) }
      return
    }
    if (!await copyText(url)) {
      setManualLink(url)
      return
    }
    setManualLink(null)
    setToast("链接已复制到剪贴板")
    setTimeout(() => setToast(''), 2000)
  }

  const handleSelect = useCallback((id) => {
    const el = document.getElementById(id)
    if (!el) return
    // 手动计算位置,避免 sticky 父级下 scrollIntoView 失常;顶部留 90px 偏移
    const y = el.getBoundingClientRect().top + window.scrollY - 90
    el.tabIndex = -1
    el.focus({ preventScroll: true })
    window.scrollTo({ top: y, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    setActiveId(id)
  }, [])


  if (!post) return <MissingPage article />

  return (
    <div className={'blog-post' + (reader.focused ? ' reading-focus' : '')} ref={rootRef}
      style={{ '--reader-size': reader.size + 'px' }}>
      {/* 顶部阅读进度线 */}
      <div className="reading-progress" />

      {/* 分享 toast */}
      {toast && <div role="status" className="blog-toast">{toast}</div>}

      <PageHeader />
      <div className="blog-post-shell">
        <div className="blog-post-layout">
          <h1 className="blog-post-title">
            {post.title.split(/(?<=：)/).map((phrase, index) => (
              <span key={index}>{phrase}</span>
            ))}
          </h1>
          <div className="post-byline">
            <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
            <span>{post.readTime}</span>
            <div className="blog-post-actions">
              {illustrations[post.id] && !reader.focused &&
                <button aria-expanded={illustrated === slug} aria-controls="post-illustration"
                  onClick={() => setIllustrated(illustrated === slug ? null : slug)}>
                  <LuImages aria-hidden />图解
                </button>}
              <button disabled={!content} aria-pressed={reader.focused} onClick={reader.toggle}>
                <LuGlasses aria-hidden />专注阅读
              </button>
              <button onClick={handleShare} data-tip="分享" aria-label="分享"><LuShare2 aria-hidden /><span>分享</span></button>
            </div>
            {manualLink && <input className="manual-link" aria-label="请手动复制文章链接" readOnly value={manualLink} onFocus={e => e.target.select()} />}
          </div>
          <div className="blog-post-main">
            {illustrations[post.id] && !reader.focused && (
              <div id="post-illustration" hidden={illustrated !== slug}>
                {illustrated === slug && <BlogVisual postId={post.id} />}
              </div>
            )}

            {loading && !error && <div aria-hidden className="chapter-index chapter-placeholder" />}
            {content && <ChapterIndex id="post-chapters" items={toc} activeId={activeId} onSelect={handleSelect}>
              {reader.focused && <div className="reading-controls" role="group" aria-label="专注阅读">
                <button onClick={() => reader.resize(-2)} disabled={reader.size <= 16} aria-label="减小字号"><LuMinus /></button>
                <span>{reader.size}</span>
                <button onClick={() => reader.resize(2)} disabled={reader.size >= 24} aria-label="增大字号"><LuPlus /></button>
                <button onClick={reader.toggle} aria-label="退出专注阅读" data-tip="退出专注阅读" data-key="Esc"><LuMinimize2 /></button>
              </div>}
            </ChapterIndex>}
            {/* 文章内容 */}
            <article
              ref={articleRef}
              className="blog-post-content"
            >
              {error ? <InlineNotice title="正文未能加载" action="重试正文"
                onRetry={() => { setError(null); setAttempt(n => n + 1) }}
              /> : loading ? <Pending label="正在读取正文…" skeleton /> :
                <RecoveryBoundary path={slug} local={<p role="alert">正文无法显示，请刷新。</p>}>
                  <MarkdownRenderer content={content} />
                </RecoveryBoundary>}
            </article>

            {content && <footer className="blog-post-footer">
              <div className="author-info">
                <a href="/about/">葛庆宇 Qingyu Ge</a>
                {post.updated && post.updated !== post.date &&
                  <time dateTime={post.updated}>更新于 {post.updated}</time>}
                <BackToBlog className="back-at-end" />
              </div>
              <RelatedProjects key={slug} names={related} />
              <ReadingLinks posts={relatedNotes(post, allPosts, topics)} heading="延伸阅读" className="more-articles" />
            </footer>}
          </div>
        </div>
        <aside className="blog-post-aside">
          <div className="aside-inner">
            {loading && !error && <div aria-hidden className="toc">
              <h4 className="aside-label">目录</h4>
              <div className="paper-lines"><i /><i /><i /></div>
            </div>}
            {toc.length > 0 && (
              <nav className="toc" aria-label="文章目录">
                <h4 className="aside-label">目录</h4>
                <ul className="toc-list">
                  <span className="toc-cursor" aria-hidden="true" />
                  {toc.map(item => (
                    <TocItem
                      key={item.id}
                      item={item}
                      isActive={activeId === item.id}
                      onSelect={handleSelect}
                    />
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

const TocItem = memo(function TocItem({ item, isActive, onSelect }) {
  return (
    <li>
      <button
        type="button"
        className={`toc-item toc-${item.level} ${isActive ? 'is-active' : ''}`}
        onClick={() => onSelect(item.id)}
      >
        {item.text}
      </button>
    </li>
  )
})

export default BlogPost

function RelatedProjects({ names }) {
  const [expanded, setExpanded] = useState(false)
  if (!names.length) return null
  return <nav className="post-projects" aria-label="相关项目">
    <h2>相关项目</h2>
    <div>
      {(expanded ? names : names.slice(0,3)).map(name =>
        <a key={name} href={'/projects/' + encodeURIComponent(name.toLowerCase()) + '/'}>{name}</a>
      )}
      {names.length > 3 && <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
        {expanded ? '收起' : '另有 ' + (names.length - 3) + ' 个'}
      </button>}
    </div>
  </nav>
}
