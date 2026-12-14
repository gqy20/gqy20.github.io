import fs from 'node:fs'
import path from 'node:path'
import { Feed } from 'feed'
import { showcases, showcasePath } from "./src/data/showcase.js"
import { profiles } from "./src/data/projectProfiles.js"
import matter from 'gray-matter'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkHtml from 'remark-html'

const SITE = 'https://home.gqy20.top'
const BLOG_DIR = path.join(process.cwd(), 'src', 'data', 'blog')
const INDEX_FILE = path.join(BLOG_DIR, 'index.json')
const DIST_DIR = path.join(process.cwd(), 'dist')

// Use the same hashed app entry and theme as the homepage, without copying its
// metadata, loading screen or blueprint preload into the article.
function readerAssets() {
  const index = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
  const tags = index.match(/<script id="site-theme">[\s\S]*?<\/script>|<script type="module"[^>]*src="[^"]+"[^>]*><\/script>|<link rel="(?:modulepreload|stylesheet|icon)"[^>]*>/g) || []
  if (!tags.some(tag => tag.includes('type="module"'))) throw new Error('Missing reader entry script')
  return tags.join('\n')
}

function escapeHtml(s = '') {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function buildArticle(post, url, html, assets) {
  const cover = escapeHtml(new URL(post.coverImage || '/study/share.jpg', SITE).href)
  const title = escapeHtml(post.title)
  const description = escapeHtml(post.excerpt || post.title)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="author" content="Qingyu Ge">
<title>${title} · 葛庆宇</title>
<meta name="description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${cover}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:image" content="${cover}">
<link rel="canonical" href="${url}">
${assets}
<style>
  .static-post { max-width: 50rem; margin: auto; padding: 2rem 1.25rem; font: 17px/1.85 var(--dt-font-serif,serif); overflow-wrap: anywhere; }
  .static-post :is(h1,h2,h3,p,pre,ul,ol,blockquote) { margin-block: 1em; }
  .static-post :is(h1,h2,h3) { line-height: 1.35; }
  .static-post :is(ol,ul,blockquote) { padding-left: 1.4rem; }
  .static-post :is(pre,table) { display: block; overflow: auto; padding: 1em; background: var(--dt-surface); }
  .static-post img { max-width: 100%; height: auto; }
  .static-post a { color: var(--dt-accent,inherit); }
</style>
</head>
<body>
<div id="root" data-post="${escapeHtml(post.id)}">
<main class="static-post">
<a href="/#/blog">← 技术笔记</a>
<article><h1>${title}</h1>
${html}</article>
</main>
</div>
</body>
</html>`
}

// Build the clean URLs, feeds and sitemap from the same published entries.
export function rssPlugin() {
  return {
    name: 'vite-plugin-rss',
    apply: 'build',
    async closeBundle(buildError) {
      if (buildError) return
      const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))
      const posts = index.posts.filter(p => p.published !== false)
      const assets = readerAssets()
      const pages = [`<url><loc>${SITE}/</loc></url>`]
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
        pages.push(`<url><loc>${url}</loc><lastmod>${date.toISOString().slice(0,10)}</lastmod></url>`)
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
        const slugDir = path.join(DIST_DIR, 'blog', p.slug)
        fs.mkdirSync(slugDir, { recursive: true })
        fs.writeFileSync(path.join(slugDir, 'index.html'), buildArticle(p, url, html, assets))
      }

      fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), feed.rss2())
      for (const {id,name,alt} of showcases) {
        const url = SITE + showcasePath(id)
        const image = SITE + '/covers/' + id + '.jpg'
        const title = escapeHtml(name + ' · ' + profiles[name].title)
        const summary = escapeHtml(profiles[name].summary)
        const dir = path.join(DIST_DIR, 'projects', id)
        fs.mkdirSync(dir, {recursive:true})
        pages.push(`<url><loc>${url}</loc></url>`)
        fs.writeFileSync(path.join(dir,'index.html'), `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${summary}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${summary}">
<meta property="og:image" content="${image}"><meta property="og:image:alt" content="${alt}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
<meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${alt}">
${assets}
</head><body><div id="root" data-project="${id}">
<main style="margin:6vh auto;width:min(90vw,960px);line-height:1.8">
<h1>${name}</h1><p>${summary}</p>
<img src="/covers/${id}.jpg" alt="${alt}" width="1200" height="630" style="width:100%;height:auto">
<a href="https://github.com/gqy20/${name}">GitHub 源码</a> · <a href="/#/study?project=${id}&amp;lab=1">进入实验室</a>
</main></div></body></html>`)
      }
      fs.writeFileSync(path.join(DIST_DIR, 'atom.xml'), feed.atom1())
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>\n`
      fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap)
      console.log(`[rss-plugin] generated feeds, sitemap and ${posts.length} articles`)
    },
  }
}
