import { useNavigate } from 'react-router-dom'
import { LuRss, LuNetwork, LuBookOpen, LuTerminal, LuLayers } from 'react-icons/lu'
import { topics } from '../data/topics.js'
import blogData from '../data/blog/index.json'
import { useCatalog } from '../hooks/useCatalog.js'
import { readingNote } from './study/readingNotes.js'
import PageHeader from './PageHeader'
import './Blog.css'

const topicIcons = { 'ai-agents': LuNetwork, 'ai-research': LuBookOpen, 'claude-code': LuTerminal, 'agent-memory': LuLayers }
const types = { all: '全部', survey: '调研', tutorial: '实操' }
const published = blogData.posts.filter(post => post.published !== false)

export default function Blog() {
  const navigate = useNavigate()
  const { root, params, update } = useCatalog()
  const type = params.get('type')
  const active = Object.hasOwn(types, type) ? type : 'all'
  const posts = published.filter(post => active === 'all' || post.type === active)

  function read(event, slug) {
    if (window.location.pathname !== '/' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const sourcePath = '/blog' + (active === 'all' ? '' : '?type=' + active)
    navigate('/blog/' + slug, { state: { sourcePanel: 'blog', sourcePath } })
  }

  return (
    <section className="blog" ref={root}>
      <PageHeader />
      <div className="blog-shell">
        <div className="blog-toolbar">
          <h1>博客</h1>
          <nav aria-label="文章类型">
            {Object.entries(types).map(([id, label]) => (
              <button key={id} aria-pressed={id === active}
                onClick={() => id !== active && update({ type: id === 'all' ? null : id })}>
                {label}
              </button>
            ))}
          </nav>
          <a className="blog-rss-link" href="/rss.xml" target="_blank"
            rel="noreferrer" aria-label="RSS 订阅" data-tip="订阅博客"><LuRss aria-hidden /></a>
        </div>
        <ol className="blog-list" key={active}>
          {!posts.length && <li className="blog-empty">暂无{types[active]}文章</li>}
          {posts.map(post => {
            const [title, intro] = readingNote(post)
            return (
              <li key={post.id}>
                <a href={'/blog/' + post.slug + '/'} className="blog-item-link"
                  onClick={event => read(event, post.slug)} aria-label={title} aria-description={post.title}>
                  <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
                  <div>
                    <h2>{title}</h2>
                    {intro && <p>{intro}</p>}
                  </div>
                  <span>{post.readTime}</span>
                </a>
              </li>
            )
          })}
        </ol>
        <nav className="blog-topics" aria-label="按主题阅读">
          <strong>专题</strong>
          {topics.map(t => {
            const Icon = topicIcons[t.slug] || LuBookOpen
            return (
              <a key={t.slug} href={'/topics/' + t.slug + '/'}>
                <Icon aria-hidden />
                <span>{t.title}</span>
                <small>{t.posts.length} 篇博客 · {t.projects.length} 个项目</small>
              </a>
            )
          })}
        </nav>
      </div>
    </section>
  )
}
