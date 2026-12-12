import { copyText } from '../utils/clipboard.js'
import { InlineNotice, MissingPage, Pending, RecoveryBoundary } from './Recovery.jsx'
import { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { motion } from 'motion/react'
import { useLocation, useParams, Link } from 'react-router-dom'
import {
  FaCalendar,
  FaClock,
  FaUser,
  FaTag,
  FaArrowLeft,
  FaArrowRight,
  FaGithub,
  FaShare,
  FaFileAlt,
  FaSync
} from 'react-icons/fa'
import Badge from './Badge'
import Button from './Button'
import BlogVisual from './BlogVisual'
import MarkdownRenderer from './MarkdownRenderer'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap.js'
import { GITHUB_URL } from '../data/social.js'
import './BlogPost.css'

import blogIndex from '../data/blog/index.json'
import { loadedText, prepareText } from '../utils/reading.js'
import { LuGlasses, LuMinus, LuPlus, LuMinimize2 } from 'react-icons/lu'
import { useReadingPlace } from '../hooks/useReadingPlace.js'
import ReturnLink from './study/ReturnLink.jsx'
import { ChapterIndex } from './ui/FoldMenu.jsx'

const standalone = !!document.getElementById('root')?.dataset.post
function ArticleLink({ to, ...props }) {
  if (standalone) return <a href={to === '/blog' ? '/#/blog' : to + '/'} {...props} />
  return <Link to={to} {...props} />
}

function BackToBlog({ className }) {
  if (standalone) return <a className={className} href="/#/blog"><FaArrowLeft aria-hidden /> 返回博客</a>
  return <ReturnLink to="/blog" label="返回博客" className={className} />
}

const BlogPost = () => {
  const { slug } = useParams()
  const { state } = useLocation()
  const allPosts = blogIndex.posts
  const post = allPosts.find(item => item.slug === slug)
  const [current, setCurrent] = useState(null)
  const content = post && (current?.id === post.id ? current.text : loadedText(post.id))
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

  useEffect(() => {
    let active = true
    setToc([])
    setActiveId('')
    setError(null)
    if (post && content === undefined) {
      prepareText(post.id).then(text => {
        if (active) setCurrent({ id: post.id, text })
      }).catch(() => { if (active) setError('加载文章失败') })
    }
    return () => { active = false }
  }, [post, attempt])

  // 提取 H2/H3 → 注入 id → 构建 TOC（scroll-spy 改由 GSAP ScrollTrigger 处理，见下方 useGSAP）
  useEffect(() => {
    if (!content) return
    const timer = setTimeout(() => {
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
    }, 120)
    return () => clearTimeout(timer)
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
  // 文末哨兵 IO 兜底——哨兵进入视口 → 锁定最后一个标题。
  useEffect(() => {
    if (!toc.length) return
    const heads = toc.map(t => document.getElementById(t.id)).filter(Boolean)
    if (!heads.length) return

    const OFFSET = 130
    let scrollRafId = 0
    const compute = () => {
      scrollRafId = 0
      const liveHeads = Array.from(document.querySelectorAll('.blog-post-content h2, .blog-post-content h3'))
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

    compute()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (scrollRafId) cancelAnimationFrame(scrollRafId)
    }
  }, [toc])

  // GSAP:仅保留阅读进度条 scrub(scroll-spy 已改用 IntersectionObserver)
  useGSAP(() => {
    if (!rootRef.current) return
    const mm = gsap.matchMedia()
    mm.add({
      isReduce: '(prefers-reduced-motion: reduce)',
      isNormal: '(prefers-reduced-motion: no-preference)'
    }, () => {
      gsap.fromTo('.reading-progress',
        { scaleX: 0 },
        {
          scaleX: 1, ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'max',
            scrub: 0.2
          }
        }
      )
      // NOTE: TOC 侧栏进度线(.toc-progress)的 scaleY 改由下方 scroll-spy 的 compute
      // 直接设,与 active 高亮同帧同步(比独立 ScrollTrigger 稳,避开 rerun 时序竞态)
    })
    return () => mm.revert()
  }, { scope: rootRef, dependencies: [toc, reader.focused, reader.size], revertOnUpdate: true })

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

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

  const otherPosts = useMemo(
    () => allPosts.filter(p => p.slug !== slug).slice(0, 5),
    [allPosts, slug]
  )

  const renderMoreArticles = (variant) => {
    if (!otherPosts.length) return null
    return (
      <div className={`more-articles ${variant ? `more-articles--${variant}` : ''}`}>
        <h4 className="aside-label">MORE ARTICLES</h4>
        <ul className="more-list">
          {otherPosts.map(p => (
            <li key={p.id}>
              <ArticleLink to={`/blog/${p.slug}`} className="more-item">
                <span className="more-item-title">{p.title}</span>
                <span className="more-item-meta">
                  {p.category} · {p.readTime}
                </span>
              </ArticleLink>
            </li>
          ))}
        </ul>
        <ArticleLink to="/blog" className="more-all">
          查看全部 <FaArrowRight />
        </ArticleLink>
      </div>
    )
  }

  if (!post) return <MissingPage article />

  return (
    <div className={'blog-post' + (reader.focused ? ' reading-focus' : '')} ref={rootRef}
      style={{ '--reader-size': reader.size + 'px' }}>
      {/* 顶部阅读进度线 */}
      <div className="reading-progress" />

      {/* 分享 toast */}
      {toast && <div role="status" className="blog-toast">{toast}</div>}

      <div className="blog-post-shell">
        {/* ── 主栏：正文 ── */}
        <div className="blog-post-main">
          {/* 返回按钮 */}
          <motion.div
            className="blog-post-nav"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <BackToBlog className="back-button" />
          </motion.div>

          {/* 文章头部 */}
          <motion.header
            className="blog-post-header"
            initial={standalone || state?.sourcePanel ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="post-eyebrow">{post.category}</p>

            <div className="blog-post-cover blog-post-cover--visual">
              <BlogVisual postId={post.id} />
            </div>

            <div className="blog-post-meta">
              <div className="meta-primary">
                <h1 className="blog-post-title">{post.title}</h1>
                <p className="blog-post-excerpt">{post.excerpt}</p>
              </div>

              <div className="meta-secondary">
                <div className="meta-info">
                  <span className="meta-item">
                    <FaUser /> {post.author}
                  </span>
                  <span className="meta-item">
                    <FaCalendar /> {formatDate(post.date)}
                  </span>
                  {post.updated && post.updated !== post.date && (
                    <span className="meta-item meta-updated">
                      <FaSync /> 更新于 {formatDate(post.updated)}
                    </span>
                  )}
                  <span className="meta-item">
                    <FaClock /> {post.readTime}
                  </span>
                  {post.wordCount && (
                    <span className="meta-item">
                      <FaFileAlt /> {post.wordCount.toLocaleString()} 字
                    </span>
                  )}
                </div>

                <div className="meta-tags">
                  {post.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="blogpost-tag-badge">
                      <FaTag /> {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="blog-post-actions">
              {content && <button className="action-button" aria-pressed={reader.focused} onClick={reader.toggle}>
                <LuGlasses aria-hidden />专注阅读
              </button>}
              {manualLink && <input aria-label="请手动复制文章链接" readOnly value={manualLink} onFocus={e => e.target.select()} />}
              <button className="action-button" onClick={handleShare}>
                <FaShare aria-hidden /> 分享
              </button>
            </div>
          </motion.header>

          {content && <ChapterIndex id="post-chapters" items={toc} activeId={activeId} onSelect={handleSelect}>
            {reader.focused && <div className="reading-controls" role="group" aria-label="专注阅读">
              <button onClick={() => reader.resize(-2)} disabled={reader.size <= 16} aria-label="减小字号"><LuMinus /></button>
              <span>{reader.size}</span>
              <button onClick={() => reader.resize(2)} disabled={reader.size >= 24} aria-label="增大字号"><LuPlus /></button>
              <button onClick={reader.toggle} aria-label="退出专注阅读" title="退出专注阅读 (Esc)"><LuMinimize2 /></button>
            </div>}
          </ChapterIndex>}
          {/* 文章内容 */}
          <motion.article
            ref={articleRef}
            className="blog-post-content"
            initial={standalone || state?.sourcePanel ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {error ? <InlineNotice title="正文未能加载" action="重试正文"
              onRetry={() => { setError(null); setAttempt(n => n + 1) }}>
              <BackToBlog />
            </InlineNotice> : loading ? <Pending label="正在读取正文…" skeleton /> :
              <RecoveryBoundary path={slug} local={<p role="alert">正文无法显示，请刷新。</p>}>
                <MarkdownRenderer content={content} />
              </RecoveryBoundary>}
          </motion.article>

          {/* 窄屏：内联的更多文章（宽屏由右侧栏承接，CSS 控制显隐） */}
          {renderMoreArticles('inline')}

          {/* 文章底部 */}
          <motion.footer
            className="blog-post-footer"
            initial={standalone || state?.sourcePanel ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <div className="footer-content">
              <div className="author-info">
                <div className="author-info__head">
                  <h3>关于作者</h3>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="author-link"
                  >
                    <FaGithub /> GitHub
                  </a>
                </div>
                <p>
                  我是Qingyu Ge，一名在读硕士研究生，专注于AI辅助科研工具开发。
                  热衷于分享技术经验和学习心得。
                </p>
              </div>

              <div className="article-navigation">
                <ArticleLink to="/blog">
                  <Button variant="outline" className="nav-button">
                    <FaArrowLeft /> 查看更多文章
                  </Button>
                </ArticleLink>
              </div>
            </div>
          </motion.footer>
        </div>

        {/* ── 右侧栏：TOC + 更多文章（宽屏 sticky） ── */}
        <aside className="blog-post-aside">
          <div className="aside-inner">
            {toc.length > 0 && (
              <nav className="toc" aria-label="文章目录">
                <h4 className="aside-label">ON THIS PAGE</h4>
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
            {renderMoreArticles('aside')}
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
