import { portfolioPages } from '../src/data/portfolio.js'
import { revision } from './search-revisions.mjs'
import { localeOf, localPath, routePath, languages } from '../src/i18n/routes.js'
import { blogFor } from '../src/data/blog/index.js'
import { projectSearchFor, projectSearchTitle } from '../src/data/projectSearch.js'
import { topics } from "../src/data/topics.js"
import { showcases, showcasePath } from "../src/data/showcase.js"
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM } from 'jsdom'

const origin = 'https://' + fs.readFileSync('CNAME', 'utf8').trim()
const read = file => fs.readFileSync(path.join('dist', file), 'utf8')
const postsByURL = new Map(languages.flatMap(language => blogFor(language).posts
  .filter(p => p.published !== false)
  .map(post => [origin + localPath('/blog/' + encodeURIComponent(post.slug) + '/', language), post])))

function checkAsset(url) {
  const asset = new URL(url, origin)
  if (asset.origin !== origin) return
  const filename = path.join('dist', decodeURIComponent(asset.pathname))
  assert.ok(fs.statSync(filename).size > 0, 'Empty asset ' + filename)
}

function checkPage(file, url, post) {
  const dom = new JSDOM(read(file), { url })
  const doc = dom.window.document
  const pathname = new URL(url).pathname
  const language = localeOf(pathname)
  const en = language === 'en'
  const route = routePath(pathname)
  const projectSearchInfo = projectSearchFor(language)
  assert.equal(doc.documentElement.lang, language, url)
  const mark = doc.querySelector('main .home-mark[aria-label="gqy20"]')
  assert.equal(mark?.pathname, localPath('/', language), url)
  assert.ok(mark.querySelector('svg.brand-symbol + svg.signature'), url)
  for (const rel of ['icon', 'apple-touch-icon', 'mask-icon']) {
    const icon = doc.querySelector('link[rel="' + rel + '"]')
    assert.ok(icon?.href, 'Missing ' + rel + ' on ' + url)
    checkAsset(icon.href)
  }
  assert.equal(doc.querySelector('meta[property="og:locale"]')?.content, en ? 'en_US' : 'zh_CN', url)
  const hasTranslation = !post || languages.every(lang => postsByURL.has(origin + localPath(route, lang)))
  for (const lang of languages) {
    const alternate = doc.querySelector('link[rel=alternate][hreflang="' + lang + '"]')
    assert.equal(alternate?.href, hasTranslation ? origin + localPath(route, lang) : undefined, url)
  }
  const toggle = doc.querySelector('main a.language-link')
  assert.equal(toggle?.pathname, hasTranslation ? localPath(route, en ? 'zh-CN' : 'en') : undefined, url)
  for (const feed of ['rss', 'atom']) {
    const link = doc.querySelector('link[rel=alternate][type="application/' + feed + '+xml"]')
    assert.equal(link?.href, origin + localPath('/' + feed + '.xml', language), url)
  }
  assert.equal(doc.querySelectorAll('script[src="https://cloud.umami.is/script.js"][data-before-send="homePageview"][data-domains="home.gqy20.top"]').length, 1, url)
  assert.ok(doc.querySelector('script[src="/visits.js"]'), url)
  assert.equal(doc.querySelector('link[rel=canonical]')?.href, url)
  assert.equal(doc.querySelector('meta[property="og:url"]')?.content, url)
  const cover = doc.querySelector('meta[property="og:image"]')?.content
  assert.ok(cover, 'Missing cover for ' + url)
  assert.equal(doc.querySelector('meta[name="twitter:image"]')?.content, cover)
  checkAsset(cover)
  assert.ok(doc.querySelector('script[type=module][src]'), 'Missing app entry for ' + url)
  if (route.startsWith('/topics/')) {
    const topic = topics.find(t=>url.endsWith('/'+t.slug+'/'))
    assert.equal(doc.querySelector('.masthead-links [aria-current]')?.textContent,en ? 'Blog' : '博客')
    assert.equal(doc.querySelectorAll('.topic-work').length,topic.projects.length)
    assert.equal(doc.querySelectorAll('.topic-note').length,topic.posts.filter(id => blogFor(language).posts.some(p => p.id === id)).length)
  }
  for (const el of doc.querySelectorAll('video[src]')) {
    checkAsset(el.src)
    checkAsset(el.poster)
    const kind = el.src.endsWith('/truman-meeting.mp4') ? 'subtitles' : 'captions'
    const captions = [...el.querySelectorAll('track[kind=' + kind + ']')]
    assert.deepEqual(captions.map(t => t.srclang), en ? ['en','zh'] : ['zh','en'])
    for (const track of captions) assert.match(decodeURIComponent(track.src), /WEBVTT[\s\S]+-->/)
  }
  for (const el of doc.querySelectorAll('script[src], img[src], link[rel=stylesheet]')) {
    checkAsset(el.src || el.href)
  }
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)["@graph"]
  assert.ok(graph.some(item => item["@type"] === "Person" && item.name === (en ? 'Qingyu Ge' : '葛庆宇')))
  assert.ok(graph.some(item => item.url === url && item.inLanguage === language), url)
  assert.ok(doc.querySelector("main h1")?.textContent, url)
  assert.ok(doc.querySelector("meta[name=description]")?.content, url)
  for (const a of doc.querySelectorAll("main a[href^='/']")) {
    if (a.pathname.endsWith("/")) {
      checkAsset(a.pathname + "index.html")
      if (a !== toggle && localeOf(a.pathname) !== language) {
        assert.ok(en && a.pathname.startsWith('/blog/') && a.textContent.endsWith(' (in Chinese)') &&
          !postsByURL.has(origin + localPath(a.pathname, 'en')), url + ' links to ' + a.href)
      }
    }
  }
  if (post) {
    assert.doesNotMatch(doc.querySelector('meta[name=robots]')?.content || '', /noindex/i)
    assert.equal(doc.querySelector('#root')?.dataset.post, post.id)
    assert.equal(doc.querySelector('article h1')?.textContent, post.title)
    assert.ok(doc.querySelector('article')?.textContent.trim().length > post.title.length, 'Missing body for ' + url)
    if (en) assert.doesNotMatch(doc.querySelector('article').textContent, /\p{Script=Han}/u, url)
  } else if (doc.querySelector("#root[data-project]")) {
    const name = doc.querySelector("h1").textContent
    assert.ok(doc.title.includes('gqy20'))
    assert.ok(doc.title.includes(projectSearchTitle(name, language)))
    const example = projectSearchInfo[name.toLowerCase()]?.[1]
    if (example) {
      assert.ok(doc.querySelector('main').textContent.includes(example))
      assert.ok(urls.includes(url))
    }
    assert.ok(doc.title.includes(name) && doc.querySelector("main p").textContent)
    assert.ok(doc.querySelector("meta[property=\"og:image:alt\"]")?.content)
    if (showcases.some(p => p.name === name)) assert.equal(doc.querySelector("main img").src, cover)
    assert.equal(doc.querySelector('a[href^="https://github.com/"]').href,"https://github.com/gqy20/"+name)
  } else if (route === "/") {
    const candidates = doc.querySelector('#plan-image')?.getAttribute('imagesrcset')
    assert.ok(candidates, 'Missing responsive homepage images')
    for (const image of candidates.split(',')) checkAsset(image.trim().split(/\s/)[0])
  }
  dom.window.close()
}

for (const file of fs.readdirSync("public").filter(name => /^(google.*\.html|baidu_verify.*\.html|BingSiteAuth\.xml)$/.test(name))) {
  assert.equal(read(file), fs.readFileSync(path.join("public", file), "utf8"), file)
}
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
const sitemap = new JSDOM(read('sitemap.xml'), { contentType: 'text/xml' })
const urls = [...sitemap.window.document.querySelectorAll('loc')].map(el => el.textContent)
sitemap.window.close()
const revisions = JSON.parse(read("search-revisions.json"))
assert.deepEqual(Object.keys(revisions), urls)
assert.deepEqual(read("urls.txt").trim().split("\n"), urls)
assert.match(read("indexnow.txt").trim(), /^[a-zA-Z0-9-]{8,128}$/)
for (const url of urls) {
  const file = decodeURIComponent(new URL(url).pathname) + "index.html"
  assert.equal(revisions[url], revision(read(file)), url)
}
assert.equal(new Set(urls).size, urls.length)
const required = ['/', '/about/', '/projects/', '/blog/', '/journey/', '/courses/git/',
  ...portfolioPages.map(p => p.path), ...topics.map(t => '/topics/' + t.slug + '/'), ...showcases.map(p => showcasePath(p.id))]
const pages = new Set(urls)
for (const language of languages) {
  const local = route => localPath(route, language)
  const folder = local('/portfolio/').slice(1)
  const portfolioFiles = fs.globSync(folder + '**/index.html', { cwd: 'dist' })
  assert.deepEqual(portfolioFiles.sort(), portfolioPages.map(p => local(p.path).slice(1) + 'index.html').sort())
  const posts = blogFor(language).posts.filter(p => p.published !== false)
  const projects = JSON.parse(read(local('/projects.json')))
  const publicPosts = JSON.parse(read(local('/blog/index.json')))
  assert.deepEqual(publicPosts.map(p => p.url), posts.map(p => origin + local('/blog/' + encodeURIComponent(p.slug) + '/')))
  for (const route of required) assert.ok(urls.includes(origin + local(route)), local(route))
  for (const post of publicPosts) {
    assert.ok(urls.includes(post.url))
    if (post.markdown) {
      checkAsset(post.markdown)
      if (language === 'en') assert.doesNotMatch(read(new URL(post.markdown).pathname), /\p{Script=Han}/u, post.url)
    }
  }
  for (const project of projects) {
    assert.equal(localeOf(new URL(project.url).pathname), language)
    pages.add(project.url)
  }
  assert.ok(read(local('/llms.txt')).includes(origin + local('/about/')))
  for (const [filename, item] of [['rss.xml', 'item'], ['atom.xml', 'entry']]) {
    const feed = new JSDOM(read(local('/' + filename)), { contentType: 'text/xml' })
    const entries = [...feed.window.document.querySelectorAll(item)]
    assert.equal(entries.length, posts.length)
    assert.deepEqual(entries.map(entry => entry.querySelector('title').textContent), posts.map(post => post.title))
    for (const entry of entries) {
      const link = entry.querySelector('link')
      const url = link.getAttribute('href') || link.textContent
      if (language === 'en') assert.doesNotMatch(entry.textContent, /\p{Script=Han}/u, url)
      assert.ok(postsByURL.has(url) && localeOf(new URL(url).pathname) === language, url)
    }
    feed.window.close()
  }
  console.log('Verified', language, projects.length, 'projects,', posts.length, 'articles and feeds.')
}
for (const url of pages) {
  assert.ok(url.startsWith(origin + '/') && url.endsWith('/') && !/[?#]/.test(url), url)
  checkPage(decodeURIComponent(new URL(url).pathname) + 'index.html', url, postsByURL.get(url))
}
console.log('Verified', urls.length, 'sitemap entries and', pages.size, 'static pages.')
