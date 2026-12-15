import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import TopicBody from '../src/components/TopicBody.js'
import { projectSearchInfo, projectSearchTitle } from "../src/data/projectSearch.js"
import { origin as site, revision } from './search-revisions.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { accounts, interests, introduction, tagline } from '../src/data/identity.js'
import { topics } from '../src/data/topics.js'
import { profiles } from '../src/data/projectProfiles.js'
import { readingNote } from "../src/components/study/readingNotes.js"
import portfolio from '../src/data/project-portfolio.js'
import { showcases, showcasePath } from '../src/data/showcase.js'
import { timelineStages } from '../src/data/timeline.js'
import { GIT_COURSE as course } from '../src/data/gitCourse.js'

const siteName = '葛庆宇的交互书房'
const person = {
  '@type': 'Person', '@id': site + '/about/#person', name: '葛庆宇',
  alternateName: ['Qingyu Ge', 'gqy20'], url: site + '/about/', sameAs: Object.values(accounts),
}
const author = { '@id': person['@id'] }
const website = { '@type': 'WebSite', '@id': site + '/#website', url: site + '/', name: siteName, alternateName:'gqy20', author }
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const link = (href, label) => `<a href="${esc(href)}">${esc(label)}</a>`
const postPath = p => '/blog/' + encodeURIComponent(p.slug) + '/'
const projectPath = name => showcasePath(encodeURIComponent(name.toLowerCase()))
const topicPath = t => '/topics/' + t.slug + '/'
const sections = `${link('/projects/', '项目')} ${link('/blog/', '博客')} ${link('/courses/git/', '课程')} ${link('/about/', '关于')}`
const nav = `<nav>${link('/', 'gqy20')} ${sections}</nav>`
const topicLinks = topics.map(t => link(topicPath(t), t.title)).join(' · ')
const topicList = '<h2>按主题阅读</h2>' + topicLinks
const postList = posts => posts.map(p => `<p>${link(postPath(p), p.title)}<br>${esc(p.excerpt)}</p>`).join('')
const projectList = names => names.map(name => `<p>${link(projectPath(name), name + ' · ' + profiles[name].title)}<br>${esc(profiles[name].summary)}</p>`).join('')
const jsonLD = graph => '<script type="application/ld+json">' + JSON.stringify({
  '@context': 'https://schema.org', '@graph': [person, website, ...graph],
}).replaceAll('<', '\\u003c') + '</script>'

function verification() {
  const tokens = {
    'google-site-verification': process.env.GOOGLE_SITE_VERIFICATION,
    'msvalidate.01': process.env.BING_SITE_VERIFICATION,
    'baidu-site-verification': process.env.BAIDU_SITE_VERIFICATION,
  }
  return Object.entries(tokens).filter(([, value]) => value)
    .map(([name,value]) => `<meta name="${name}" content="${esc(value)}">`).join('\n')
}

const style = `<style>
.static-post { max-width: 52rem; margin: auto; padding: 2rem 1.25rem 5rem; font: 17px/1.85 var(--dt-font-serif,serif); overflow-wrap: anywhere; }
.static-post nav { display:flex; flex-wrap:wrap; gap:1.2em; font-size:.95em; margin-bottom:3rem }
.static-post nav a:first-child { margin-right:auto; font-weight:bold }
.static-post :is(h1,h2,h3,p,pre,ul,ol,blockquote) { margin-block: 1em; }
.static-post :is(h1,h2,h3) { line-height: 1.35; }
.static-post :is(ol,ul,blockquote) { padding-left: 1.4rem; }
.static-post :is(pre,table) { display: block; overflow: auto; padding: 1em; background: var(--dt-surface); }
.static-post img { max-width: 100%; height: auto; }
.static-post a { color: var(--dt-accent,inherit); text-underline-offset:.25em; text-decoration:underline; }
.static-post a:hover { text-decoration-thickness:2px; }
</style>`

export function publishPages(dir, posts, articles) {
  function write(file, content) {
    const target = path.join(dir, file)
    fs.mkdirSync(path.dirname(target), {recursive:true})
    fs.writeFileSync(target, content)
  }
  const projects = JSON.parse(fs.readFileSync('src/data/projects.json', 'utf8')).allProjects.filter(p => profiles[p.name])
  const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  const assets = index.match(/<script id="site-theme">[\s\S]*?<\/script>|<script type="module"[^>]*src="[^"]+"[^>]*><\/script>|<link rel="(?:modulepreload|stylesheet|icon|alternate)"[^>]*>/g)
  const analytics = `<script defer src="/visits.js"></script>
<script defer src="https://cloud.umami.is/script.js" data-website-id="8e418f0d-4e76-41d7-a3ce-b6ce9797adf2"
  data-domains="home.gqy20.top" data-do-not-track="true" data-exclude-search="true" data-before-send="homePageview"></script>`
  const common = `${analytics}
<meta property="og:site_name" content="${siteName}"><meta property="og:locale" content="zh_CN">`
  const urls = [`<url><loc>${site}/</loc></url>`]
  const revisions = {}
  const links = [`# 葛庆宇 Qingyu Ge (gqy20)\n\n> Turning curiosity into code. AI Agents · Developer Tools · Open Source\n\n${interests}\n`]
  function page(route, title, description, body, {
    type = 'CollectionPage', data = {}, parent, attr = 'data-page="true"',
    image = '/study/share.jpg', alt = siteName, date, inSitemap = true,
  } = {}) {
    const url = site + route
    const cover = esc(new URL(image, site).href)
    const crumbs = [['/', siteName], ...(parent ? [parent] : []), [route, title]]
    const graph = jsonLD([
      { '@type': type, url, name:title, description, image:cover, inLanguage:'zh-CN',
        isPartOf:{ '@id':website['@id'] }, ...data },
      { '@type':'BreadcrumbList', itemListElement:crumbs.map(([href,name], i) =>
        ({ '@type':'ListItem', position:i+1, name, item:site+href })) },
    ])
    if (inSitemap) {
      urls.push(`<url><loc>${url}</loc>${date ? '<lastmod>' + date.slice(0,10) + '</lastmod>' : ''}</url>`)
      links.push(`- [${title}](${url}): ${description}`)
    }
    const label = esc(title + (type === 'SoftwareSourceCode' ? '｜gqy20 · 葛庆宇' : ' · 葛庆宇'))
    const topic = route.startsWith('/topics/')
    const header = topic ? `<header class="site-masthead page-header">
      <div class="masthead-origin"><a class="plan-logo" href="/">gqy20</a></div>
      <nav class="masthead-links" aria-label="主导航"><span class="masthead-cursor" style="transform:translateX(100%)"></span>
      ${sections.replace('href="/blog/"','aria-current="page" href="/blog/"')}</nav></header>` : nav
    const html = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${label}</title><meta name="description" content="${esc(description)}">
<meta name="author" content="葛庆宇 Qingyu Ge">
<link rel="canonical" href="${url}">
${common}
<meta property="og:type" content="${type === 'BlogPosting' ? 'article' : 'website'}"><meta property="og:url" content="${url}">
<meta property="og:title" content="${label}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${cover}"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${label}">
<meta name="twitter:image" content="${cover}"><meta name="twitter:image:alt" content="${esc(alt)}">
<meta name="twitter:description" content="${esc(description)}">
${graph}
${assets.join('\n')}
${style}
</head><body><div id="root" ${attr}><main class="${topic?'topic-page':'static-post'}">${header}${body}</main></div></body></html>`
    write(decodeURIComponent(route) + 'index.html', html)
    if (inSitemap) revisions[url] = revision(html)
  }

  const home = `<main class="blueprint">
  <header class="site-masthead plan-header"><div class="masthead-origin"><a class="plan-logo" href="/">gqy20</a></div>
  <nav class="masthead-links" aria-label="首页导航">${sections}</nav></header>
  <div class="plan-hero"><div class="plan-intro"><span class="plan-id">Turning curiosity into code.</span>
  <h1>葛庆宇 <i lang="en">Qingyu Ge</i></h1><p>${tagline}<br>${interests}</p></div>
  <div class="plan-map"><a href="/#/study"><img src="/study/blueprint.webp" width="1254" height="1254" alt="进入书房"
  srcset="${index.match(/imagesrcset="([^"]+)"/)[1]}" sizes="${index.match(/imagesizes="([^"]+)"/)[1]}"></a></div></div>
  <section class="plan-index"><h2>精选项目</h2>${showcases.map(p => link(projectPath(p.name),p.name)).join(' ')}</section></main>`
  const homepage = index.replace('</head>', common + verification() + jsonLD([{
    '@type':'ProfilePage', url:site+'/', mainEntity:author, isPartOf:{'@id':website['@id']},
    name:'葛庆宇 Qingyu Ge（gqy20）',
  }]) + '</head>')
    .replace('<div id="home-preview"></div>', home)
  write('index.html', homepage)
  revisions[site + '/'] = revision(homepage)

  page('/about/', '关于葛庆宇 Qingyu Ge（gqy20）', tagline + interests,
    `<h1>葛庆宇 Qingyu Ge</h1><p>gqy20 · Turning curiosity into code.</p><h2>关于好奇心</h2>
    ${introduction.map(s => '<p>' + s + '</p>').join('')}
    <p>${link('/journey/', '成长历程')}</p>${Object.entries(accounts).map(([name,url]) => link(url, name)).join(' · ')}`,
    { type:'ProfilePage', data:{ mainEntity:author } })
  page('/journey/', '成长历程', '葛庆宇的开源项目时间线，从调用模型到构建 MCP 工具与智能体。',
    '<h1>成长历程</h1>' + timelineStages.map(s => `<h2>${esc(s.theme)}</h2><p>${esc(s.period)} · ${esc(s.stageInsight)}</p>` +
      s.projects.map(p => `<p>${profiles[p.name] ? link(projectPath(p.name),p.name) : esc(p.name)} · ${esc(profiles[p.name]?.title || p.name)}</p>`).join('')).join(''))
  page('/courses/git/', course.title, course.description,
    `<h1>${course.title}</h1><p>${course.description} · ${course.episodes.length} 集 · ${course.totalDuration}</p>` + course.episodes.filter(e => e.url).map(e =>
      `<h2>${link(e.url,e.number + ' · ' + e.title)}</h2><p>${esc(e.description)}</p>`).join('') + link('/projects/vid-agent/', '课程制作工具 vid-agent'),
    { type:'Course', data:{ provider:author, hasPart:course.episodes.filter(e => e.url).map(e => ({ '@type':'VideoObject', name:e.title, url:e.url, description:e.description, thumbnailUrl:site+e.cover })) } })
  const blogList = posts.map(p => {
    const [title, intro] = readingNote(p)
    return `<p><small>${esc(p.date)} · ${esc(p.readTime || "")}</small><br>${link(postPath(p), title)}<br>${esc(intro || "")}</p>`
  }).join("")
  page("/blog/", "博客", "AI 编程、Claude Agent SDK、检索与工具开发的实战笔记。", "<h1>博客</h1>" + blogList + topicList)
  page('/projects/', '开源项目', '探索智能体协作、MCP 工具、科研工作流与开发工具。', '<h1>开源项目</h1>' + projectList(projects.map(p => p.name).sort()) + topicList)

  links.push('\n## 专题\n')
  for (const t of topics) {
    const body = renderToStaticMarkup(createElement(TopicBody, {topic:t,posts}))
    page(topicPath(t), t.title, t.intro, body, {parent:['/blog/', '博客']})
  }
  const mentions = (p,name) => p.projects?.some(id => id.toLowerCase() === name.toLowerCase())
  links.push('\n## 文章\n')
  for (const p of posts) {
    const related = projects.filter(r => mentions(p,r.name)).sort((a,b) => a.name.localeCompare(b.name, 'en'))
    const {html, body, full} = articles.get(p.id)
    page(postPath(p), p.title, p.excerpt,
      `<article><h1>${esc(p.title)}</h1><p>${link('/about/', '葛庆宇')} · ${esc(p.date)}</p>${html}</article>` +
      (related.length ? '<h2>相关项目</h2>' + related.map(r => link(projectPath(r.name),r.name)).join(' · ') : ''),
      {type:'BlogPosting', attr:`data-post="${esc(p.id)}"`, parent:['/blog/', '博客'],
        image:p.coverImage || undefined, date:p.updated || p.date,
        data:{ headline:p.title, author, datePublished:p.date, dateModified:p.updated || p.date, keywords:p.tags }})
    if (full) write('blog/' + p.slug + '.md', '# ' + p.title + '\n\n' + body + '\n')
  }
  links.push('\n## 项目\n')
  const catalog = []
  for (const {name, url, language} of projects) {
    const route = projectPath(name)
    const profile = profiles[name]
    const demo = showcases.find(d => d.name === name)
    const story = portfolio.projects[name]?.narrative
    const related = posts.filter(p => mentions(p,name))
    const groups = topics.filter(t => t.projects.includes(name))
    const [purpose, example] = projectSearchInfo[name.toLowerCase()] || []
    const inSitemap = !!(demo || story || related.length || groups.length || name === 'vid-agent' || example)
    const image = demo && '/covers/' + demo.id + '.jpg'
    page(route, purpose ? projectSearchTitle(name) : name + ' · ' + profile.title, profile.summary,
      `<h1>${esc(name)}</h1><p>${esc(profile.summary)}</p>
      ${demo ? `<img src="${image}" alt="${esc(demo.alt)}" width="1200" height="630">
      ${link('/#/study?project=' + demo.id + '&lab=1','进入实验室')} · ` : ''}
      ${link(url,'GitHub 源码')}<h2>${esc(profile.title)}</h2>
      ${example ? '<p>'+esc(example)+'</p>' : ''}
      ${story ? '<p>' + esc(story.problem) + '</p><p>' + esc(story.built.join(' · ')) + '</p>' : ''}
      ${profile.steps ? '<p>' + esc(profile.steps.join(' → ')) + '</p>' : ''}
      ${profile.command ? '<pre><code>' + esc(profile.command) + '</code></pre>' : ''}
      ${name === 'vid-agent' ? link('/courses/git/',course.title) : ''}
      ${groups.map(t => link(topicPath(t), t.title)).join(' · ')}
      ${related.length ? '<h2>相关文章</h2>' + postList(related) : ''}`,
      {type:'SoftwareSourceCode', parent:['/projects/', '开源项目'], inSitemap, image, alt:demo?.alt,
        attr:`data-project="${esc(name.toLowerCase())}"`, data:{author, codeRepository:url, programmingLanguage:language && language !== "Unknown" ? language : undefined}})
    catalog.push({name, url:site+route, repository:url, language, summary:profile.summary})
  }

  write('projects.json', JSON.stringify(catalog,null,2))
  write('blog/index.json', JSON.stringify(posts.map(({slug,title,excerpt,date,tags,id}) =>
    ({title,excerpt,date,tags,url:site+postPath({slug}), markdown:articles.get(id).full ? site+'/blog/'+slug+'.md' : undefined})),null,2))
  write('urls.txt', Object.keys(revisions).join('\n') + '\n')
  write('search-revisions.json', JSON.stringify(revisions))
  write('llms.txt', links.join('\n') + '\n')
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`)
  console.log(`Generated ${projects.length} projects, ${posts.length} posts, ${urls.length} sitemap entries`)
}
