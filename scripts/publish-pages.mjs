import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import TopicBody from '../src/components/TopicBody.js'
import Signature from '../src/components/ui/Signature.js'
import { projectSearchFor, projectSearchTitle } from "../src/data/projectSearch.js"
import { origin as site, revision } from './search-revisions.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { accounts, identityFor } from '../src/data/identity.js'
import { portfolioFor, oldPortfolioPaths } from '../src/data/portfolio.js'
import { demosFor, pathsFor, integration, architecture, captions } from '../src/data/gameEvidence.js'
import { topicsFor } from '../src/data/topics.js'
import { profilesFor } from '../src/data/projectProfiles.js'
import { readingNote } from "../src/components/study/readingNotes.js"
import { catalogFor } from '../src/data/project-portfolio.js'
import { showcasesFor, showcasePath } from '../src/data/showcase.js'
import { timelineFor } from '../src/data/timeline.js'
import { courseFor } from '../src/data/gitCourse.js'

import { localPath, languages } from '../src/i18n/routes.js'
import { localizedHome } from './localized-home.mjs'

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

export function publishPages(dir, editions) {
  const write = (file, content) => fs.writeFileSync(path.join(dir, file), content)
  const template = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  const urls = []
  const revisions = {}
  const sharedPosts = new Set(editions[0].posts.map(p => p.slug)
    .filter(slug => editions.every(e => e.posts.some(p => p.slug === slug))))
  for (const edition of editions) publishEdition({ ...edition, template, dir, urls, revisions, sharedPosts })

  write('urls.txt', Object.keys(revisions).join('\n') + '\n')
  write('search-revisions.json', JSON.stringify(revisions))
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`)
  console.log('Generated', urls.length, 'sitemap entries')
}

function publishEdition({ language, dir, template, posts, articles, urls, revisions, sharedPosts }) {
  const en = language === 'en'
  const other = en ? 'zh-CN' : 'en'
  const copy = (zh, english) => en ? english : zh
  const local = route => localPath(route, language)
  const absolute = route => site + local(route)
  const authorName = copy('葛庆宇', 'Qingyu Ge')
  const { interests, introduction, tagline } = identityFor(language)
  const { indexPage, townPage, casePages } = portfolioFor(language)
  const profiles = profilesFor(language)
  const topics = topicsFor(language)
  const timelineStages = timelineFor(language)
  const showcases = showcasesFor(language)
  const course = courseFor(language)
  const portfolio = catalogFor(language)
  const projectSearchInfo = projectSearchFor(language)
  const demos = demosFor(language)
  const paths = pathsFor(language)
  const paired = route => !route.startsWith('/blog/') || route === '/blog/' || sharedPosts.has(decodeURIComponent(route.split('/')[2]))
  const switchLink = route => paired(route)
    ? `<a class="language-link" lang="${other}" hreflang="${other}" href="${localPath(route, other)}">${en ? '中文' : 'EN'}</a>` : ''
  const alternates = route => paired(route) ? languages.map(lang =>
    `<link rel="alternate" hreflang="${lang}" href="${site + localPath(route, lang)}">`).join('\n') : ''
  const write = (file, content) => {
    const target = path.join(dir, en ? 'en' : '', file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, content)
  }
  const siteName = copy('葛庆宇的交互书房', 'Qingyu Ge’s Interactive Study')
  const person = {
    '@type': 'Person', '@id': site + '/about/#person', name: authorName,
    alternateName: [copy('Qingyu Ge', '葛庆宇'), 'gqy20'], url: absolute('/about/'), sameAs: Object.values(accounts),
  }
  const author = { '@id': person['@id'] }
  const website = { '@type': 'WebSite', '@id': site + '/#website', url: absolute('/'), name: siteName, alternateName:'gqy20', author }
  const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  const link = (href, label) => `<a href="${esc(local(href))}">${esc(label)}</a>`
  const postPath = p => '/blog/' + encodeURIComponent(p.slug) + '/'
  const projectPath = name => showcasePath(encodeURIComponent(name.toLowerCase()))
  const topicPath = t => '/topics/' + t.slug + '/'
  const sections = `${link('/projects/', copy('项目', 'Projects'))} ${link('/blog/', copy('博客', 'Blog'))} ${link('/courses/git/', copy('课程', 'Courses'))} ${link('/about/', copy('关于', 'About'))}`
  const homeMark = `<a class="home-mark plan-logo" href="${local('/')}" aria-label="gqy20">${renderToStaticMarkup(createElement(Signature))}</a>`
  const nav = route => `<nav>${homeMark} ${sections} ${switchLink(route)}</nav>`
  const topicLinks = topics.map(t => link(topicPath(t), t.title)).join(' · ')
  const topicList = copy('<h2>按主题阅读</h2>', '<h2>Browse by topic</h2>') + topicLinks
  const postList = posts => posts.map(p => `<p>${link(postPath(p), p.title)}<br>${esc(p.excerpt)}</p>`).join('')
  const projectList = names => names.map(name => `<p>${link(projectPath(name), name + ' · ' + profiles[name].title)}<br>${esc(profiles[name].summary)}</p>`).join('')
  const jsonLD = graph => '<script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org', '@graph': [person, website, ...graph],
  }).replaceAll('<', '\\u003c') + '</script>'

  const projects = JSON.parse(fs.readFileSync('src/data/projects.json', 'utf8')).allProjects.filter(p => profiles[p.name])
  const index = localizedHome(template, language)
  const assets = index.match(/<script id="site-theme">[\s\S]*?<\/script>|<script type="module"[^>]*src="[^"]+"[^>]*><\/script>|<link rel="(?:modulepreload|stylesheet|icon|apple-touch-icon|mask-icon|alternate)"[^>]*>/g)
  const analytics = `<script defer src="/visits.js"></script>
<script defer src="https://cloud.umami.is/script.js" data-website-id="8e418f0d-4e76-41d7-a3ce-b6ce9797adf2"
  data-domains="home.gqy20.top" data-do-not-track="true" data-exclude-search="true" data-before-send="homePageview"></script>`
  const common = `${analytics}
<meta property="og:site_name" content="${siteName}"><meta property="og:locale" content="${en ? 'en_US' : 'zh_CN'}">`
  urls.push(`<url><loc>${absolute('/')}</loc></url>`)
  const links = [`# 葛庆宇 Qingyu Ge (gqy20)\n\n> Turning curiosity into code. AI Agents · Developer Tools · Open Source\n\n${interests}\n`]
  function page(route, title, description, body, {
    type = 'CollectionPage', data = {}, parent, attr = 'data-page="true"',
    image = '/study/share.jpg', alt = siteName, date, inSitemap = true,
  } = {}) {
    const url = absolute(route)
    const cover = esc(new URL(image, site).href)
    const crumbs = [['/', siteName], ...(parent ? [parent] : []), [route, title]]
    const graph = jsonLD([
      { '@type': type, url, name:title, description, image:cover, inLanguage:language,
        isPartOf:{ '@id':website['@id'] }, ...data },
      { '@type':'BreadcrumbList', itemListElement:crumbs.map(([href,name], i) =>
        ({ '@type':'ListItem', position:i+1, name, item:absolute(href) })) },
    ])
    if (inSitemap) {
      urls.push(`<url><loc>${url}</loc>${date ? '<lastmod>' + date.slice(0,10) + '</lastmod>' : ''}</url>`)
      links.push(`- [${title}](${url}): ${description}`)
    }
    const label = esc(title + (type === 'SoftwareSourceCode' ? '｜gqy20' : '') + ' · ' + authorName)
    const topic = route.startsWith('/topics/')
    const header = topic ? `<header class="site-masthead page-header">
      <div class="masthead-origin">${homeMark}</div>
      <nav class="masthead-links" aria-label="${copy('主导航', 'Main navigation')}"><span class="masthead-cursor" style="transform:translateX(100%)"></span>
      ${sections.replace('href="' + local('/blog/') + '"', 'aria-current="page" href="' + local('/blog/') + '"')}</nav>${switchLink(route)}</header>` : nav(route)
    const html = `<!doctype html>
<html lang="${language}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${label}</title><meta name="description" content="${esc(description)}">
<meta name="author" content="葛庆宇 Qingyu Ge">
<link rel="canonical" href="${url}">
${common}
${alternates(route)}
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
  <header class="site-masthead plan-header"><div class="masthead-origin">${homeMark}</div>
  <nav class="masthead-links" aria-label="${copy('首页导航', 'Home navigation')}">${sections}</nav>${switchLink('/')}</header>
  <div class="plan-hero"><div class="plan-intro"><span class="plan-id">Turning curiosity into code.</span>
  <h1>${authorName} <i lang="${other}">${en ? '葛庆宇' : 'Qingyu Ge'}</i></h1><p>${esc(tagline)}${en ? ' ' : '<br>'}${esc(interests)}</p><a class="plan-portfolio" href="${local(indexPage.path)}">${indexPage.title}</a></div>
  <div class="plan-map"><a href="${local('/#/study')}"><img src="/study/blueprint.webp" width="1254" height="1254" alt="${copy('进入书房', 'Enter the study')}"
  srcset="${index.match(/imagesrcset="([^"]+)"/)[1]}" sizes="${index.match(/imagesizes="([^"]+)"/)[1]}"></a></div></div>
  <section class="plan-index"><h2>${copy('精选项目', 'Featured projects')}</h2>${showcases.map(p => link(projectPath(p.name),p.name)).join(' ')}</section></main>`
  const homepage = index.replace('</head>', common + alternates('/') + verification() + jsonLD([{
    '@type':'ProfilePage', url:absolute('/'), inLanguage:language, mainEntity:author, isPartOf:{'@id':website['@id']},
    name:authorName + ' (gqy20)',
  }]) + '</head>')
    .replace('<div id="home-preview"></div>', home)
  write('index.html', homepage)
  revisions[absolute('/')] = revision(homepage)

  const portfolioLinks = casePages.map(p =>
    '<h2>' + link(p.path,p.title) + '</h2><p>' + esc(p.description) + '</p>' +
    link(p.path+'#'+p.section,p.action)).join('')
  page(indexPage.path,indexPage.title,indexPage.description,
    '<h1>'+esc(indexPage.title)+'</h1><p>'+esc(indexPage.description)+'</p>'+portfolioLinks+
    '<p>'+link('/journey/',copy('开发历程', 'Journey'))+' · '+link('/projects/',copy('全部项目', 'All projects'))+'</p>',
    {parent: ['/projects/', copy('项目', 'Projects')], image:'/portfolio/town.jpg', alt:copy('Truman World 海滨小镇', 'The seaside town in Truman World')})
  for (const entry of casePages) {
    const town = entry === townPage
    const demo = town ? demos.town : demos.fakeos
    const image = '/portfolio/' + demo.poster
    let body = link(indexPage.path,copy('技术作品集', 'Portfolio')) + '<h1>' + esc(entry.title) + '</h1><p>' + esc(entry.description) +
      '</p><h2>' + esc(demo.title) + '</h2>' +
      '<video id="reel" controls playsinline preload="none" style="width:100%" poster="' + image +
      '" src="/portfolio/' + demo.asset + '.mp4">' +
      [language, other].map(lang => {
        const recording = demosFor(lang)[town ? 'town' : 'fakeos']
        return `<track kind="captions" srclang="${lang === 'en' ? 'en' : 'zh'}" label="${lang === 'en' ? 'English steps' : '中文步骤摘要'}" src="${esc(captions(recording))}">`
      }).join('') + '</video><p>' + esc(demo.label) + '</p><ol>' +
      demo.chapters.map(([,label,note]) => '<li>' + esc(label + ' · ' + note) + '</li>').join('') + '</ol>'
    if (town) {
      body += copy(
          '<h2 id="compare">原定地点不可用，约定还算数吗？</h2><p id="stages">同一存档的三组规则模拟将停电的广场标为不可用，只有双方确认后才更换地点。</p>',
          '<h2 id="compare">What happens to a plan when the venue closes?</h2><p id="stages">Three simulations start from one save. The blackout closes the square. A proposed change takes effect only when both residents confirm it.</p>') +
        paths.map(p => '<p>' + esc([p.name,p.result,p.time,p.place].join(' · ')) + '</p>').join('') +
        link(integration,copy('查看联调记录', 'View integration tests')) + copy(
          '<h2 id="harness">智能体运行时</h2>',
          '<h2 id="harness">Agent runtime</h2>') +
        copy(
          '<p>居民提出行动，后端校验权限、位置和资源，再将执行结果同步到 UE5。</p>',
          '<p>Residents propose actions. The backend checks permissions, positions and resources, then sends the results to UE5.</p>')+link(architecture,copy('查看智能体架构', 'Agent architecture')) +
        copy(
          '<h2 id="engineering">UE5 长帧排查</h2><p>用 Unreal Insights 定位内嵌 Python 的垃圾回收开销。诊断时首次回收耗时 175 ms，停用插件后两次复测分别为 24 ms 和 82 ms。不同轮次还有加载与追踪配置差异。</p>',
          '<h2 id="engineering">Investigating long frames in UE5</h2><p>Unreal Insights traced garbage collection costs to embedded Python. The first collection took 175 ms during diagnosis and 24 ms and 82 ms in two retests with the plugin disabled. Loading and tracing settings also differed.</p>')
    } else {
      body += copy(
          '<h2 id="feedback">两次独立盲玩</h2><p>《潮落之前》七章主线的首次游玩设计时长约 120 分钟，尚无真人计时对照。两局分别重放 705 步和 604 步，最终状态与各自原局一致。</p>',
          '<h2 id="feedback">Two independent blind playtests</h2><p>Before the Tide Falls was designed for a first playthrough of about 120 minutes across seven chapters. No human timings are available. Replays of 705 and 604 steps each reproduced the final state of the original run.</p>') +
        copy(
          '<h2 id="performance">多窗口性能实测</h2><p>缩小窗口订阅范围后，打开文书耗时 P95 从 531 ms 降至 373 ms。两路 1440p 同时录制，每路 25 个窗口，优化前后各测 240 次。</p>',
          '<h2 id="performance">Multi-window performance</h2><p>After narrowing window subscriptions, P95 document open time fell from 531 ms to 373 ms. Two 1440p views ran concurrently, with 25 windows per view and 240 measurements each before and after.</p>') +
        copy(
          '<h2 id="permissions">开发者与试玩者</h2><p>开发者用命令行检查内部状态和重放会话。盲玩智能体只能依据游戏画面操作。</p>',
          '<h2 id="permissions">Developer and player access</h2><p>Developers can inspect state and replay sessions through the CLI. Playtest agents work from the screen alone.</p>')
    }
    page(entry.path,entry.title+' · '+entry.role,entry.description,body, {
      type:'WebPage', parent:[indexPage.path,copy('技术作品集', 'Portfolio')], image, alt:demo.name+' · '+demo.title,
    })
  }
  for (const route of Object.keys(oldPortfolioPaths)) {
    page(route,copy('游戏作品', 'Game projects'),copy('进入两款游戏的实机复盘。', 'Watch two recorded playthroughs and review the results.'),`<h1>${copy('游戏作品', 'Game projects')}</h1>`+portfolioLinks,{inSitemap:false})
  }

  page('/about/', copy('关于葛庆宇 Qingyu Ge（gqy20）', 'About Qingyu Ge (gqy20)'), tagline + (en ? ' ' : '') + interests,
    `<h1>${authorName}</h1><p>gqy20 · Turning curiosity into code.</p><h2>${copy('关于好奇心', 'On curiosity')}</h2>
    ${introduction.map(s => '<p>' + s + '</p>').join('')}
    <p>${link('/journey/', copy('成长历程', 'Journey'))}</p>${Object.entries(accounts).map(([name,url]) => link(url, name)).join(' · ')}`,
    { type:'ProfilePage', data:{ mainEntity:author } })
  page('/journey/', copy('成长历程', 'Journey'), copy('葛庆宇的开源项目时间线，从调用模型到构建 MCP 工具与智能体。', 'From calling models to building MCP tools and AI agents, a timeline of my open-source work.'),
    `<h1>${copy('成长历程', 'Journey')}</h1>` + timelineStages.map(s => `<h2>${esc(s.theme)}</h2><p>${esc(s.period)} · ${esc(s.stageInsight)}</p>` +
      s.projects.map(p => `<p>${profiles[p.name] ? link(projectPath(p.name),p.name) : esc(p.name)} · ${esc(profiles[p.name]?.title || p.name)}</p>`).join('')).join(''))
  page('/courses/git/', course.title, course.description,
    `<h1>${course.title}</h1><p>${course.description} · ${course.episodes.length} ${copy('集', 'episodes')} · ${course.totalDuration}</p>` + course.episodes.filter(e => e.url).map(e =>
      `<h2>${link(e.url,e.number + ' · ' + e.title)}</h2><p>${esc(e.description)}</p>`).join('') + link('/projects/vid-agent/', copy('课程制作工具 vid-agent', 'Made with vid-agent')),
    { type:'Course', data:{ provider:author, hasPart:course.episodes.filter(e => e.url).map(e => ({ '@type':'VideoObject', name:e.title, url:e.url, description:e.description, thumbnailUrl:site+e.cover })) } })
  const blogList = posts.map(p => {
    const [title, intro] = readingNote(p, language)
    return `<p><small>${esc(p.date)} · ${esc(p.readTime || "")}</small><br>${link(postPath(p), title)}<br>${esc(intro || "")}</p>`
  }).join("")
  page("/blog/", copy('博客', 'Blog'), copy('AI 编程、Claude Agent SDK、检索与工具开发的实战笔记。', 'Field notes on AI coding, the Claude Agent SDK, retrieval and developer tools.'), `<h1>${copy('博客', 'Blog')}</h1>` + blogList + topicList)
  page('/projects/', copy('开源项目', 'Open-source projects'), copy('探索智能体协作、MCP 工具、科研工作流与开发工具。', 'Explore agent collaboration, MCP tools, research workflows and developer tools.'), `<h1>${copy('开源项目', 'Open-source projects')}</h1>` + link(indexPage.path,indexPage.title) + projectList(projects.map(p => p.name).sort()) + topicList)

  links.push(`\n## ${copy('专题', 'Topics')}\n`)
  for (const t of topics) {
    const body = renderToStaticMarkup(createElement(TopicBody, {topic:t,posts,language}))
    page(topicPath(t), t.title, t.intro, body, {parent:['/blog/', copy('博客', 'Blog')]})
  }
  const mentions = (p,name) => p.projects?.some(id => id.toLowerCase() === name.toLowerCase())
  links.push(`\n## ${copy('文章', 'Articles')}\n`)
  for (const p of posts) {
    const related = projects.filter(r => mentions(p,r.name)).sort((a,b) => a.name.localeCompare(b.name, 'en'))
    const {html, body, full} = articles.get(p.id)
    page(postPath(p), p.title, p.excerpt,
      `<article><h1>${esc(p.title)}</h1><p>${link('/about/', authorName)} · ${esc(p.date)}</p>${html}</article>` +
      (related.length ? `<h2>${copy('相关项目', 'Related projects')}</h2>` + related.map(r => link(projectPath(r.name),r.name)).join(' · ') : ''),
      {type:'BlogPosting', attr:`data-post="${esc(p.id)}"`, parent:['/blog/', copy('博客', 'Blog')],
        image:p.coverImage || undefined, date:p.updated || p.date,
        data:{ headline:p.title, author, datePublished:p.date, dateModified:p.updated || p.date, keywords:p.tags }})
    if (full) write('blog/' + p.slug + '.md', '# ' + p.title + '\n\n' + body + '\n')
  }
  links.push(`\n## ${copy('项目', 'Projects')}\n`)
  const catalog = []
  for (const {name, url, language: codeLanguage} of projects) {
    const route = projectPath(name)
    const profile = profiles[name]
    const demo = showcases.find(d => d.name === name)
    const story = portfolio.projects[name]?.narrative
    const related = posts.filter(p => mentions(p,name))
    const groups = topics.filter(t => t.projects.includes(name))
    const [purpose, example] = projectSearchInfo[name.toLowerCase()] || []
    const inSitemap = !!(demo || story || related.length || groups.length || name === 'vid-agent' || example)
    const image = demo && '/covers/' + demo.id + '.jpg'
    page(route, purpose ? projectSearchTitle(name, language) : name + ' · ' + profile.title, profile.summary,
      `<h1>${esc(name)}</h1><p>${esc(profile.summary)}</p>
      ${demo ? `<img src="${image}" alt="${esc(demo.alt)}" width="1200" height="630">
      ${link('/#/study?project=' + demo.id + '&lab=1',copy('进入实验室', 'Enter the lab'))} · ` : ''}
      ${name === 'TrumanWorld' ? link(townPage.path+'#reel',copy('UE5 实机演示', 'UE5 gameplay'))+' · '+link(townPage.path+'#stages',copy('赴约实验与决策回放', 'Meeting experiment and replay')) + ' · ' : ''}${link(url,copy('GitHub 源码', 'Source on GitHub'))}<h2>${esc(profile.title)}</h2>
      ${example ? '<p>'+esc(example)+'</p>' : ''}
      ${story ? '<p>' + esc(story.problem) + '</p><p>' + esc(story.built.join(' · ')) + '</p>' : ''}
      ${profile.steps ? '<p>' + esc(profile.steps.join(' → ')) + '</p>' : ''}
      ${profile.command ? '<pre><code>' + esc(profile.command) + '</code></pre>' : ''}
      ${name === 'vid-agent' ? link('/courses/git/',course.title) : ''}
      ${groups.map(t => link(topicPath(t), t.title)).join(' · ')}
      ${related.length ? `<h2>${copy('相关文章', 'Related posts')}</h2>` + postList(related) : ''}`,
      {type:'SoftwareSourceCode', parent:['/projects/', copy('开源项目', 'Open-source projects')], inSitemap, image, alt:demo?.alt,
        attr:`data-project="${esc(name.toLowerCase())}"`, data:{author, codeRepository:url, programmingLanguage:codeLanguage && codeLanguage !== "Unknown" ? codeLanguage : undefined}})
    catalog.push({name, url:absolute(route), repository:url, language: codeLanguage, summary:profile.summary})
  }

  write('projects.json', JSON.stringify(catalog,null,2))
  write('blog/index.json', JSON.stringify(posts.map(({slug,title,excerpt,date,tags,id}) =>
    ({title,excerpt,date,tags,url:absolute(postPath({slug})), markdown:articles.get(id).full ? absolute('/blog/'+slug+'.md') : undefined})),null,2))
  write('llms.txt', links.join('\n') + '\n')
  console.log('Generated', language, projects.length, 'projects,', posts.length, 'posts')
}
