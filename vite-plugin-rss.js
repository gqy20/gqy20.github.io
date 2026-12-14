import fs from 'node:fs'
import path from 'node:path'
import { Feed } from 'feed'
import { publishPages } from "./scripts/publish-pages.mjs"
import matter from 'gray-matter'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkHtml from 'remark-html'

const SITE = 'https://home.gqy20.top'
const BLOG_DIR = path.join(process.cwd(), 'src', 'data', 'blog')
const INDEX_FILE = path.join(BLOG_DIR, 'index.json')
const DIST_DIR = path.join(process.cwd(), 'dist')

// Build the clean URLs, feeds and sitemap from the same published entries.
export function rssPlugin() {
  return {
    name: 'vite-plugin-rss',
    apply: 'build',
    async closeBundle(buildError) {
      if (buildError) return
      const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))
      const posts = index.posts.filter(p => p.published !== false)
      const articles = new Map()
      const feed = new Feed({
        title: "Qingyu Ge's Blog",
        description: 'AI 编程 / RAG / 工程实践笔记',
        id: SITE,
        link: SITE,
        language: 'zh-cn',
        favicon: `${SITE}/favicon.svg`,
        copyright: `© ${new Date().getFullYear()} Qingyu Ge`,
        feedLinks: { rss: `${SITE}/rss.xml`, atom: `${SITE}/atom.xml` },
        updated: posts[0] ? new Date(posts[0].updated || posts[0].date) : new Date(),
      })

      for (const p of posts) {
        const raw = fs.readFileSync(path.join(BLOG_DIR, p.id + '.md'), 'utf8')
        const { content, data: fm } = matter(raw)
        const body = content.trim().replace(/^#\s+[^\n]*\n+/, '')
        const html = String(await remark().use(remarkGfm).use(remarkHtml).process(body))
        const url = `${SITE}/blog/${encodeURIComponent(p.slug)}/`
        const date = new Date(p.updated || p.date)
        feed.addItem({
          title: p.title,
          id: url,
          link: url,
          guid: p.slug,
          date,
          description: p.excerpt,
          ...(fm.fullContent === true && { content: html }),
          author: [{ name: p.author || 'Qingyu Ge' }],
          category: (p.tags || []).map(t => ({ name: t })),
          image: p.coverImage ? `${SITE}${p.coverImage}` : undefined,
        })
        articles.set(p.id, {html, body, full:fm.fullContent === true})
      }

      fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), feed.rss2())
      fs.writeFileSync(path.join(DIST_DIR, 'atom.xml'), feed.atom1())
      publishPages(DIST_DIR, posts, articles)
    },
  }
}
