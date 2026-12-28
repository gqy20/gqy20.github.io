import { portfolioPages } from '../src/data/portfolio.js'
import { revision } from './search-revisions.mjs'
import { projectSearchInfo, projectSearchTitle } from '../src/data/projectSearch.js'
import { topics } from "../src/data/topics.js"
import { showcases, showcasePath } from "../src/data/showcase.js"
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM } from 'jsdom'

const origin = 'https://' + fs.readFileSync('CNAME', 'utf8').trim()
const read = file => fs.readFileSync(path.join('dist', file), 'utf8')
const posts = JSON.parse(fs.readFileSync('src/data/blog/index.json', 'utf8')).posts.filter(p => p.published !== false)

function checkAsset(url) {
  const asset = new URL(url, origin)
  if (asset.origin !== origin) return
  const filename = path.join('dist', decodeURIComponent(asset.pathname))
  assert.ok(fs.statSync(filename).size > 0, 'Empty asset ' + filename)
}

function checkPage(file, url, post) {
  const dom = new JSDOM(read(file), { url })
  const doc = dom.window.document
  assert.equal(doc.querySelectorAll('script[src="https://cloud.umami.is/script.js"][data-before-send="homePageview"][data-domains="home.gqy20.top"]').length, 1, url)
  assert.ok(doc.querySelector('script[src="/visits.js"]'), url)
  assert.equal(doc.querySelector('link[rel=canonical]')?.href, url)
  assert.equal(doc.querySelector('meta[property="og:url"]')?.content, url)
  const cover = doc.querySelector('meta[property="og:image"]')?.content
  assert.ok(cover, 'Missing cover for ' + url)
  assert.equal(doc.querySelector('meta[name="twitter:image"]')?.content, cover)
  checkAsset(cover)
  assert.ok(doc.querySelector('script[type=module][src]'), 'Missing app entry for ' + url)
  if (url.startsWith(origin+'/topics/')) {
    const topic = topics.find(t=>url.endsWith('/'+t.slug+'/'))
    assert.equal(doc.querySelector('.masthead-links [aria-current]')?.textContent,'博客')
    assert.equal(doc.querySelectorAll('.topic-work').length,topic.projects.length)
    assert.equal(doc.querySelectorAll('.topic-note').length,topic.posts.length)
  }
  for (const el of doc.querySelectorAll('video[src]')) {
    checkAsset(el.src)
    checkAsset(el.poster)
  }
  for (const el of doc.querySelectorAll('script[src], img[src], link[rel=stylesheet]')) {
    checkAsset(el.src || el.href)
  }
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)["@graph"]
  assert.ok(graph.some(item => item["@type"] === "Person" && item.name === "葛庆宇"))
  assert.ok(graph.some(item => item.url === url), url)
  assert.ok(doc.querySelector("main h1")?.textContent, url)
  assert.ok(doc.querySelector("meta[name=description]")?.content, url)
  for (const a of doc.querySelectorAll("main a[href^='/']")) {
    if (a.pathname.endsWith("/")) checkAsset(a.pathname + "index.html")
  }
  if (post) {
    assert.doesNotMatch(doc.querySelector('meta[name=robots]')?.content || '', /noindex/i)
    assert.equal(doc.querySelector('#root')?.dataset.post, post.id)
    assert.equal(doc.querySelector('article h1')?.textContent, post.title)
    assert.ok(doc.querySelector('article')?.textContent.trim().length > post.title.length, 'Missing body for ' + url)
  } else if (doc.querySelector("#root[data-project]")) {
    const name = doc.querySelector("h1").textContent
    assert.ok(doc.title.includes('gqy20'))
    assert.ok(doc.title.includes(projectSearchTitle(name)))
    const example = projectSearchInfo[name.toLowerCase()]?.[1]
    if (example) {
      assert.ok(doc.querySelector('main').textContent.includes(example))
      assert.ok(urls.includes(url))
    }
    assert.ok(doc.title.includes(name) && doc.querySelector("main p").textContent)
    assert.ok(doc.querySelector("meta[property=\"og:image:alt\"]")?.content)
    if (showcases.some(p => p.name === name)) assert.equal(doc.querySelector("main img").src, cover)
    assert.equal(doc.querySelector('a[href^="https://github.com/"]').href,"https://github.com/gqy20/"+name)
  } else if (url === origin + "/") {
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
const projects = JSON.parse(read('projects.json'))
const publicPosts = JSON.parse(read('blog/index.json'))
assert.deepEqual(publicPosts.map(p => p.url), posts.map(p => origin + '/blog/' + encodeURIComponent(p.slug) + '/'))
assert.equal(new Set(urls).size, urls.length)
const required = ['/', '/about/', '/projects/', '/blog/', '/journey/', '/courses/git/',
  ...portfolioPages.map(p => p.path), ...topics.map(t => '/topics/' + t.slug + '/'), ...showcases.map(p => showcasePath(p.id))]
for (const route of required) assert.ok(urls.includes(origin + route), route)
for (const post of publicPosts) {
  assert.ok(urls.includes(post.url))
  if (post.markdown) checkAsset(post.markdown)
}
for (const url of new Set([...urls, ...projects.map(p => p.url)])) {
  assert.ok(url.startsWith(origin + '/') && url.endsWith('/') && !/[?#]/.test(url), url)
  checkPage(decodeURIComponent(new URL(url).pathname) + 'index.html', url, posts[publicPosts.findIndex(p => p.url === url)])
}
assert.ok(read('llms.txt').includes(origin + '/about/'))
for (const [filename, item] of [['rss.xml', 'item'], ['atom.xml', 'entry']]) {
  const feed = new JSDOM(read(filename), { contentType: 'text/xml' })
  assert.equal(feed.window.document.querySelectorAll(item).length, posts.length)
  feed.window.close()
}
console.log("Verified", urls.length, "sitemap entries,", projects.length, "projects,", posts.length, "articles and feeds.")
