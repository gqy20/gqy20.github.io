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
  assert.equal(doc.querySelector('link[rel=canonical]')?.href, url)
  assert.equal(doc.querySelector('meta[property="og:url"]')?.content, url)
  const cover = doc.querySelector('meta[property="og:image"]')?.content
  assert.ok(cover, 'Missing cover for ' + url)
  assert.equal(doc.querySelector('meta[name="twitter:image"]')?.content, cover)
  checkAsset(cover)
  assert.ok(doc.querySelector('script[type=module][src]'), 'Missing app entry for ' + url)
  for (const el of doc.querySelectorAll('script[src], img[src], link[rel=stylesheet]')) {
    checkAsset(el.src || el.href)
  }
  if (post) {
    assert.doesNotMatch(doc.querySelector('meta[name=robots]')?.content || '', /noindex/i)
    assert.equal(doc.querySelector('#root')?.dataset.post, post.id)
    assert.equal(doc.querySelector('article h1')?.textContent, post.title)
    assert.ok(doc.querySelector('article')?.textContent.trim().length > post.title.length, 'Missing body for ' + url)
  } else if (doc.querySelector("#root[data-project]")) {
    const name = doc.querySelector("h1").textContent
    assert.ok(doc.title.includes(name) && doc.querySelector("main p").textContent)
    assert.ok(doc.querySelector("meta[property=\"og:image:alt\"]")?.content)
    assert.equal(doc.querySelector("main img").src, cover)
    assert.equal(doc.querySelector("a").href,"https://github.com/gqy20/"+name)
  } else {
    const candidates = doc.querySelector('#plan-image')?.getAttribute('imagesrcset')
    assert.ok(candidates, 'Missing responsive homepage images')
    for (const image of candidates.split(',')) checkAsset(image.trim().split(/\s/)[0])
  }
  dom.window.close()
}

assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
const sitemap = new JSDOM(read('sitemap.xml'), { contentType: 'text/xml' })
const urls = [...sitemap.window.document.querySelectorAll('loc')].map(el => el.textContent)
sitemap.window.close()
assert.deepEqual(urls, [origin + '/', ...posts.map(post => origin + '/blog/' + encodeURIComponent(post.slug) + "/"), ...showcases.map(p=>origin+showcasePath(p.id))])
checkPage('index.html', urls[0])
for (const {id} of showcases) checkPage("projects/"+id+"/index.html", origin+showcasePath(id))
for (const [i, post] of posts.entries()) checkPage('blog/' + post.slug + '/index.html', urls[i + 1], post)
for (const [filename, item] of [['rss.xml', 'item'], ['atom.xml', 'entry']]) {
  const feed = new JSDOM(read(filename), { contentType: 'text/xml' })
  assert.equal(feed.window.document.querySelectorAll(item).length, posts.length)
  feed.window.close()
}
console.log('Verified homepage, ' + showcases.length + ' project covers, ' + posts.length + ' articles, share images, sitemap and feeds.')
