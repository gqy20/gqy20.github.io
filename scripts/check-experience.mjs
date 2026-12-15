import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const browser = await chromium.launch({ channel:'chrome' })
const base = process.env.WEBSITE_URL || 'http://127.0.0.1:5417'
const page = await browser.newPage({ viewport:{width:1366,height:850}, reducedMotion:'reduce' })
const errors = []
page.on('pageerror', e => errors.push(e.message))
const go = path => page.goto(new URL(path,base).href)
const button = name => page.getByRole('button',{name,exact:true})
const ticket = () => page.evaluate(() => JSON.parse(localStorage.getItem('gqy20:last-experiment')))
try {
  const staticPage = await browser.newPage({javaScriptEnabled:false})
  for (const id of ['article-mcp','issuelab','trumanworld']) {
    await staticPage.goto(new URL('/projects/'+id+'/',base).href)
    assert.equal((await staticPage.locator('h1').innerText()).toLowerCase(),id)
    assert.ok(await staticPage.locator('main img').evaluate(img=>img.naturalWidth===1200))
  }
  await staticPage.close()
  await go('/about/')
  await page.locator('.note-page').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.plan-terminal').waitFor()
  await page.locator('.site-masthead a[href="/blog/"]').click()
  await page.locator('.blog-item-link').first().click()
  await page.locator(".blog-post-content .markdown-content").waitFor()
  await page.locator('.author-info').waitFor()
  // In reduced motion the layout change must not move the reading anchor.
  const readingBlock = () => page.evaluate(() => [...document.querySelectorAll('.markdown-content > *')]
    .findIndex(block => block.getBoundingClientRect().bottom > 94))
  await page.evaluate(() => window.scrollTo(0, 1800))
  const mark = await readingBlock()
  assert.ok(mark >= 0)
  await button('专注阅读').click()
  await page.locator('.reading-focus').waitFor()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await readingBlock(),mark)
  await page.keyboard.press('Escape')
  await page.locator('.reading-focus').waitFor({state:'detached'})
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await readingBlock(),mark)
  await go('/projects/cc_plugins/')
  await page.locator('.profile-notes a').first().click()
  await page.locator(".post-projects").waitFor()
  if (!await page.locator('.post-projects a[href="/projects/cc_plugins/"]').count()) await page.locator(".post-projects button").click()
  await page.locator('.post-projects a[href="/projects/cc_plugins/"]').click()
  await page.locator('.profile-notes').waitFor()
  await go('/#/study?project=trumanworld&lab=1&trial=3')
  await button('保存实验票根').click()
  const saved = await ticket()
  assert.equal(saved.resume.mask,3)
  await go('/#/study')
  await page.reload()
  await page.locator('.obj-drawer').click()
  await page.locator('.drawer-ticket[data-lab]').click()
  await button('推进时间').waitFor()
  await button('保存实验票根').click()
  assert.deepEqual((await ticket()).resume,saved.resume)

  await go('/#/study?project=article-mcp&lab=1')
  const node = page.locator('.atlas-paper').nth(5)
  await node.hover()
  const before = await node.boundingBox()
  await page.mouse.wheel(0,-100)
  await page.waitForFunction(()=>document.querySelector('.atlas')?.offsetWidth > document.querySelector('.atlas-clip')?.clientWidth)
  const after = await node.boundingBox()
  assert.ok(Math.hypot(after.x-before.x,after.y-before.y)<3,'pointer moved off the selected paper')
  await go('/#/')
  await button('快捷终端').click()
  const input = page.getByLabel('终端命令')
  await input.fill('cd projects/')
  await input.press('Tab')
  await page.locator('.sh-hints').waitFor()
  await page.keyboard.type('cc')
  await input.press('ArrowDown')
  await input.press('Escape')
  assert.equal(await input.inputValue(),'cd projects/')
  await input.press('Escape')
  await page.locator('.st-shell').waitFor({state:'hidden'})

  const {allProjects} = JSON.parse(fs.readFileSync('src/data/projects.json'))
  for (const theme of ['light','dark']) {
    await page.setViewportSize(theme === 'light' ? {width:320,height:740} : {width:1440,height:900})
    await page.evaluate(value=>localStorage.setItem('gqy20-theme',value),theme)
    await page.reload()
    const failures = await page.evaluate(async names => {
      const bad = []
      for (const name of names) {
        location.hash='/projects/'+encodeURIComponent(name)
        const rendered = () => document.querySelector('.profile-text h1')?.textContent === name ||
          document.querySelector('.featured-page .cover')?.dataset.project === name.toLowerCase()
        for (let i=0; i<100 && !rendered(); i++) await new Promise(resolve=>setTimeout(resolve,35))
        if (!rendered() || document.documentElement.scrollWidth > innerWidth+1) bad.push(name)
      }
      return bad
    }, allProjects.map(p=>p.name))
    assert.deepEqual(failures,[])
  }
  assert.deepEqual(errors,[])
  console.log('Passed article and project links, static covers, ticket restoration, zoom, terminal and '+allProjects.length+' project routes in two themes')
} finally { await browser.close() }
