import { topics } from '../data/topics.js'
import { useCatalog } from '../hooks/useCatalog.js'
import blogData from '../data/blog/index.json'
import { useNavigate } from 'react-router-dom'
import { FaCalendar, FaClock, FaCode, FaFileAlt, FaFolder, FaRss, FaSync, FaTag } from 'react-icons/fa'
import Badge from './Badge'
import { BlogVisual } from './DeferredVisuals'
import './Blog.css'
import PageHeader from './PageHeader'

const POST_TYPES = [
  { key: 'all', label: '全部' },
  { key: 'survey', label: '调研', icon: FaFileAlt },
  { key: 'tutorial', label: '实操', icon: FaCode },
]

const TYPE_LABEL = { survey: '调研', tutorial: '实操' }

const Blog = () => {
  const navigate = useNavigate()
  const { root: rootRef, params, update } = useCatalog()
  const activeType = POST_TYPES.find(t => t.key === params.get('type'))?.key || 'all'

  const posts = blogData.posts.filter(p => p.published !== false)
  const filteredPosts = activeType === 'all' ? posts : posts.filter(p => p.type === activeType)

  return (
    <section className="blog" ref={rootRef}>
      <PageHeader />
      <div className="blog-shell">
        {/* Inline hero */}
        <div className="blog-hero">
          <h1>技术笔记</h1>
          <div className="blog-hero-copy">
            <span>智能体与开发工具 · {filteredPosts.length} 篇</span>
          </div>
        </div>
        <div className="blog-toolbar">
          <nav className="blog-type-tabs" aria-label="文章类型">
            {POST_TYPES.map(t => (
              <button
                key={t.key}
                type="button"
                className={`blog-type-tab ${activeType === t.key ? 'is-active' : ''}`}
                aria-pressed={activeType === t.key}
                onClick={() => update({ type: t.key === 'all' ? null : t.key })}
              >
                {t.icon && <t.icon />} {t.label}
              </button>
            ))}
          </nav>
          <a
            className="blog-rss-link"
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="RSS 订阅"
            data-tip="订阅文章更新"
          >
            <FaRss /> RSS
          </a>
        </div>
        <div className="blog-list">
          {filteredPosts.length === 0 ? (
            <div className="blog-empty">{TYPE_LABEL[activeType] || ''}类暂无文章</div>
          ) : filteredPosts.map((post, index) => (
            <a
              key={post.id}
              href={`/blog/${post.slug}/`}
              className="blog-item-link"
              onClick={event => {
                if (window.location.pathname !== '/' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                navigate('/blog/' + post.slug, { state: { sourcePanel: 'blog', sourcePath: '/blog' + (activeType === 'all' ? '' : '?type=' + activeType) } })
              }}
              aria-label={post.title}
            >
              <article className="blog-item">
                <div className="blog-index">
                  <span className="blog-index-num">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="blog-date">
                    <FaCalendar /> {post.date}
                  </span>
                  {post.updated && post.updated !== post.date && (
                    <span className="blog-updated" aria-label="最近更新">
                      <FaSync /> {post.updated}
                    </span>
                  )}
                  <span className="blog-read-time">
                    <FaClock /> {post.readTime}
                  </span>
                </div>

                <div className="blog-main">
                  <h3 className="blog-title">{post.title}</h3>
                  <p className="blog-excerpt">{post.excerpt}</p>

                  <div className="blog-tags">
                    {post.type && (
                      <span className="blog-type-badge">{TYPE_LABEL[post.type]}</span>
                    )}
                    <Badge variant="secondary" className="blog-category-badge">
                      <FaFolder /> {post.category}
                    </Badge>
                    {post.tags.filter(tag => tag !== post.category).slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="blog-tag-badge">
                        <FaTag /> {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="blog-cover">
                  <BlogVisual postId={post.id} />
                </div>

              </article>
            </a>
          ))}
        </div>

        <div className="blog-footer">
          <nav className="blog-topics" aria-label="按主题阅读">
            {topics.map(t => <a key={t.slug} href={'/topics/' + t.slug + '/'}>{t.title}</a>)}
          </nav>
          <p className="last-updated">
            更新于 {blogData.lastUpdated?.slice(0, 10)}
          </p>
        </div>
      </div>
    </section>
  )
}

export default Blog
