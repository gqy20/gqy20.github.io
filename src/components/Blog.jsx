import { msg } from '../i18n/reading.js'
import { isHomeDocument, localPath } from '../i18n/routes.js'
import { useNavigate } from 'react-router-dom'
import { LuRss, LuNetwork, LuBookOpen, LuTerminal, LuLayers } from 'react-icons/lu'
import { topics } from '../data/topics.js'
import blogData from '../data/blog/index.js'
import { useCatalog } from '../hooks/useCatalog.js'
import { readingNote } from './study/readingNotes.js'
import PageHeader from './PageHeader'
import './Blog.css'

const topicIcons = { 'ai-agents': LuNetwork, 'ai-research': LuBookOpen, 'claude-code': LuTerminal, 'agent-memory': LuLayers }
const types = { all: msg('all'), survey: msg('surveys'), tutorial: msg('tutorials') }
const published = blogData.posts.filter(post => post.published !== false)

export default function Blog() {
  const navigate = useNavigate()
  const { root, params, update } = useCatalog()
  const type = params.get('type')
  const active = Object.hasOwn(types, type) ? type : 'all'
  const posts = published.filter(post => active === 'all' || post.type === active)

  function read(event, slug) {
    if (!isHomeDocument() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const sourcePath = '/blog' + (active === 'all' ? '' : '?type=' + active)
    navigate('/blog/' + slug, { state: { sourcePanel: 'blog', sourcePath } })
  }

  return (
    <section className="blog" ref={root}>
      <PageHeader />
      <div className="blog-shell">
        <div className="blog-toolbar">
          <h1>{msg('blog')}</h1>
          <nav aria-label={msg('postType')}>
            {Object.entries(types).map(([id, label]) => (
              <button key={id} aria-pressed={id === active}
                onClick={() => id !== active && update({ type: id === 'all' ? null : id })}>
                {label}
              </button>
            ))}
          </nav>
          <a className="blog-rss-link" href={localPath('/rss.xml')} target="_blank"
            rel="noreferrer" aria-label={msg('rssFeed')} data-tip={msg('subscribe')}><LuRss aria-hidden /></a>
        </div>
        <ol className="blog-list" key={active}>
          {!posts.length && <li className="blog-empty">{msg('noPostsIn')}{types[active]}{msg('categorySuffix')}</li>}
          {posts.map(post => {
            const [title, intro] = readingNote(post)
            return (
              <li key={post.id}>
                <a href={localPath('/blog/' + post.slug + '/')} className="blog-item-link"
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
        <nav className="blog-topics" aria-label={msg('browseByTopic')}>
          <strong>{msg('topics')}</strong>
          {topics.map(t => {
            const Icon = topicIcons[t.slug] || LuBookOpen
            return (
              <a key={t.slug} href={localPath('/topics/' + t.slug + '/')}>
                <Icon aria-hidden />
                <span>{t.title}</span>
                <small>{t.posts.length} {msg('postCount', { count: t.posts.length })} {t.projects.length} {msg('projects')}</small>
              </a>
            )
          })}
        </nav>
      </div>
    </section>
  )
}
