import fs from 'node:fs'
import path from 'node:path'
import { Feed } from 'feed'
import { publishPages } from './scripts/publish-pages.mjs'
import { origin } from './scripts/search-revisions.mjs'
import { articleLink } from './src/data/blog/index.js'
import { languages } from './src/i18n/routes.js'
import matter from 'gray-matter'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkHtml from 'remark-html'

// Resolve links on Markdown nodes, never inside fenced examples or inline code.
function articleLinks(language) {
  return () => function visit(node) {
    if (node.type === 'link') {
      node.url = articleLink(node.url, language)
      if (language === 'en' && node.url.startsWith('/blog/')) {
        node.children.push({ type: 'text', value: ' (in Chinese)' })
      }
    }
    node.children?.forEach(visit)
  }
}

async function edition(dir, language) {
  const en = language === 'en'
  const folder = en ? 'en' : ''
  const site = origin + (en ? '/en' : '')
  const blog = path.join('src', 'data', 'blog', folder)
  const output = path.join(dir, folder)
  const index = JSON.parse(fs.readFileSync(path.join(blog, 'index.json'), 'utf8'))
  const posts = index.posts.filter(p => p.published !== false)
  const articles = new Map()
  const feed = new Feed({
    title: "Qingyu Ge's Blog",
    description: en ? 'Notes on AI coding, RAG and engineering' : 'AI 编程 / RAG / 工程实践笔记',
    id: site,
    link: site,
    language: language.toLowerCase(),
    favicon: origin + '/favicon.svg',
    copyright: '© ' + new Date().getFullYear() + ' Qingyu Ge',
    feedLinks: { rss: site + '/rss.xml', atom: site + '/atom.xml' },
    updated: index.lastUpdated ? new Date(index.lastUpdated) : new Date(),
  })
  for (const p of posts) {
    const raw = fs.readFileSync(path.join(blog, p.id + '.md'), 'utf8')
    const { content, data: fm } = matter(raw)
    const body = content.trim().replace(/^#\s+[^\n]*\n+/, '')
    const html = String(await remark().use(remarkGfm).use(articleLinks(language)).use(remarkHtml).process(body))
    const url = site + '/blog/' + encodeURIComponent(p.slug) + '/'
    feed.addItem({
      title: p.title,
      id: url,
      link: url,
      guid: en ? 'en/' + p.slug : p.slug,
      date: new Date(p.updated || p.date),
      description: p.excerpt,
      ...(fm.fullContent === true && { content: html }),
      author: [{ name: p.author || 'Qingyu Ge' }],
      category: (p.tags || []).map(t => ({ name: t })),
      image: p.coverImage ? origin + p.coverImage : undefined,
    })
    articles.set(p.id, { html, body, full: fm.fullContent === true })
  }
  fs.mkdirSync(output, { recursive: true })
  fs.writeFileSync(path.join(output, 'rss.xml'), feed.rss2())
  fs.writeFileSync(path.join(output, 'atom.xml'), feed.atom1())
  return { language, posts, articles }
}

// Render each language with its own data, then combine the discovery manifests.
export function rssPlugin() {
  let dir
  return {
    name: 'vite-plugin-rss',
    apply: 'build',
    configResolved(config) { dir = path.resolve(config.root, config.build.outDir) },
    async closeBundle(buildError) {
      if (buildError) return
      publishPages(dir, await Promise.all(languages.map(lang => edition(dir, lang))))
    },
  }
}
