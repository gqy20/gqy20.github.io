// Run against the built preview so direct loads exercise static pages as well.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { portfolioPages, indexPage, townPage, fakePage } from '../src/data/portfolio.js'
import { demos } from '../src/data/gameEvidence.js'

const base = process.env.WEBSITE_URL || 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    baseURL: base,
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  page.setDefaultTimeout(process.env.WEBSITE_URL ? 30000 : 8000)
  await page.route('https://cloud.umami.is/**', (r) => r.fulfill({ body: '' }))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.url())
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const link = (name) => page.getByRole('link', { name, exact: true })
  const visit = async (path) => {
    await page.goto(path)
    await page.locator('.folio-page').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.locator('#root .plan-portfolio').click()
    await page.locator('.folio-page .town-land').waitFor()
    assert.equal(await page.locator('.masthead-links [aria-current=page]').innerText(), '项目')
    const theme = page.locator('.theme-toggle')
    const ink = () => page.locator('.folio-page').evaluate((el) => getComputedStyle(el).color)
    const before = await ink()
    await theme.click()
    await page.waitForFunction(
      (prev) => getComputedStyle(document.querySelector('.folio-page')).color !== prev,
      before,
    )
    const timeline = page.locator('.replay-controls input')
    const finish = async () => {
      await timeline.press('End')
      await page.locator('.meeting-end').waitFor()
    }
    await button('短暂停电').click()
    await button('咖啡馆').click()
    assert.match(await page.locator('.exchange').innerText(), /等待确认/)
    await finish()
    assert.match(await page.locator('.meeting-end').innerText(), /06:20 · 广场/)
    await page.locator('.town-tools .work-play').click()
    await page.waitForFunction(() => document.querySelector('.meeting-film video').currentTime > 0)
    const film = page.locator('.meeting-film video')
    assert.equal(await film.evaluate(v => v.duration), 42)
    assert.equal(await page.locator('.town-tools time').innerText(), '00:42')
    assert.equal(await page.locator('.film-question').count(), 0)
    await film.evaluate(v => { v.currentTime = 30 })
    await page.locator('.film-question').waitFor()
    assert.match(await page.locator('.meeting-film').innerText(), /尚未实跑/)
    await film.evaluate(v => { v.currentTime = 28 })
    await page.locator('.film-question').waitFor({state:'hidden'})
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.querySelector('.meeting-film video').paused)
    await link('fakeOS').click()
    await page.waitForFunction(() => document.querySelector('#fakeos').getBoundingClientRect().top < 80)
    await button('播放 fakeOS 实机录像').click()
    await page.waitForFunction(() => document.querySelector('.folio-trial video').currentTime > 0)
    await link('Truman World').click()
    await page.waitForFunction(() => Math.abs(document.querySelector('#compare').getBoundingClientRect().top) < 8)
    const notes = link('切换身份，查看调查笔记')
    if (width === 390) {
      await notes.evaluate(el => el.scrollIntoView({block:'center'}))
      const y = await page.evaluate(() => scrollY)
      await notes.click()
      await page.locator('.folio-notebook').waitFor()
      await page.goBack()
      await page.locator('.folio-trial').waitFor()
      await page.waitForFunction(top => Math.abs(scrollY - top) < 10, y)
    }
    await notes.click()
    await page.locator('.folio-notebook').waitFor()
    assert.equal(await button('短暂停电').getAttribute('aria-pressed'), 'true')
    for (const [condition, result] of [
      ['正常供电', '06:15 · 广场'],
      ['持续停电', '06:25 · 咖啡馆'],
      ['短暂停电', '06:20 · 广场'],
    ]) {
      await button(condition).click()
      await finish()
      assert.equal(await page.locator('.meeting-end strong').innerText(), result)
    }
    await button('回到前一晚').click()
    assert.equal(await timeline.inputValue(), '0')
    await page.locator('.case-note').nth(1).click()
    await page.waitForFunction(() => document.querySelector('.town-movie video').currentTime >= 29)
    await page.keyboard.press('Escape')
    await button('Emma').click()
    assert.match(await page.locator('.folio-notebook').innerText(), /1 条/)
    await button('导演').click()
    assert.match(await page.locator('.folio-notebook').innerText(), /0 条/)
    await link('返回作品集').click()
    await page.locator('.folio-trial').waitFor()
    assert.equal(await button('短暂停电').getAttribute('aria-pressed'), 'true')
    await button('播放 fakeOS 实机录像').click()
    await page.waitForFunction(() => document.querySelector('.folio-trial video').readyState >= 2)
    await page.locator('.folio-trial video').evaluate((v) => {
      v.pause()
      v.currentTime = 36
    })
    await page.waitForFunction(
      () => document.querySelector('.folio-trial .script-heading time').innerText === '00:36',
    )
    await link(fakePage.action).click()
    await page.locator('.trial-stats').waitFor()
    assert.equal(new URL(page.url()).hash, '#feedback')
    await page.waitForFunction(() => document.querySelector('.folio-trial video')?.currentTime === 36)
    await link('技术作品集').click()
    await page.locator('.town-land').waitFor()
    await page.waitForFunction(() => document.querySelector('.folio-trial video')?.currentTime === 36)
    assert.equal(await button('短暂停电').getAttribute('aria-pressed'), 'true')
    assert.ok(Math.abs(await page.locator('#fakeos').evaluate((el) => el.getBoundingClientRect().top)) < 80)
    for (const entry of portfolioPages) {
      await visit(entry.path)
      assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), entry.title)
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            [...document.querySelectorAll('.folio-shell :is(a,button,p,h1,h2,h3,.town-pin)')].every((el) => {
              const rect = el.getBoundingClientRect()
              return !rect.width || (rect.left >= -1 && rect.right <= innerWidth + 1)
            }),
        ),
        entry.path + ' width ' + width,
      )
      assert.equal(await page.locator('.folio-shell details, .folio-shell hr').count(), 0)
      const rules = await page.locator('.folio-page').evaluate((root) =>
        [...root.querySelectorAll('*')]
          .filter((el) => {
            const style = getComputedStyle(el)
            return (
              el.clientWidth >= root.clientWidth * 0.8 &&
              (parseFloat(style.borderTopWidth) || parseFloat(style.borderBottomWidth))
            )
          })
          .map((el) => el.className),
      )
      assert.deepEqual(rules, [])
      if (entry === indexPage) continue
      const demo = entry === townPage ? demos.town : demos.fakeos
      const selector = entry === townPage ? '.town-movie video' : '.folio-trial video'
      const video = page.locator(selector)
      await button('播放 ' + demo.name + ' 实机录像').click()
      await page.waitForFunction(s => document.querySelector(s).currentTime > 0.05, selector)
      assert.ok(Math.abs((await video.evaluate((el) => el.duration)) - demo.duration) < 0.2)
      await video.evaluate((el) => {
        el.textTracks[0].mode = 'hidden'
      })
      await page.waitForFunction(
        ([s, count]) => document.querySelector(s).textTracks[0].cues?.length === count,
        [selector, demo.chapters.length],
      )
      await page.locator('.reel-script button').nth(2).click()
      await page.waitForFunction(([s, t]) => document.querySelector(s).currentTime >= t, [selector, demo.chapters[2][0]])
      await video.evaluate((el) => {
        el.pause()
        el.currentTime = 1
      })
      await page.locator('.reel-script li:first-child button[aria-current]').waitFor()
    }
    await visit(townPage.path + '?t=16')
    await page.locator('dialog[open] video').waitFor()
    await page.waitForFunction(() => {
      const v = document.querySelector('.town-movie video')
      return v.paused && v.currentTime === 16 && v.readyState >= 2
    })
    await page.keyboard.press('Escape')
    await visit(fakePage.path + '#feedback')
    assert.equal(await page.locator('#feedback h2').innerText(), '两次独立盲玩')
    assert.equal(await page.locator('.folio-trial dialog, .folio-trial .frame-zoom').count(), 0)
    assert.deepEqual(await page.locator('#feedback strong').allTextContents(), ['约 17 分钟', '约 20 分钟'])
    assert.equal(await page.locator('#feedback ~ section').count(), 0)
    await visit(fakePage.path + '?t=36')
    await page.waitForFunction(() => {
      const v = document.querySelector('video')
      return v.paused && v.currentTime === 36 && v.readyState >= 2
    })
    await button('按原速看').click()
    assert.equal(await page.locator('video').evaluate((v) => v.playbackRate), 0.5)
    await button('复制时间点').click()
    await button('已复制').waitFor()
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    assert.equal(copied, base + fakePage.path + '?t=36')
    await visit(copied)
    await page.waitForFunction(() => {
      const v = document.querySelector('video')
      return v.paused && v.currentTime === 36 && v.readyState >= 2
    })
    console.log(width, 'OK: both videos, captions, branching, playtest results and share')
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/projects/')
  await link('UE5 实机演示').click()
  await page.locator('.town-movie[open]').waitFor()
  await page.waitForFunction(() => document.querySelector('.town-movie video').currentTime > 0.05)
  await page.keyboard.press('Escape')
  await link('微型小镇实验').click()
  await page.locator('.town-view[aria-label^="干预线"]').waitFor()
  await button('保存实验票根').waitFor()
  const plain = await browser.newPage({ baseURL: base, javaScriptEnabled: false })
  for (const entry of [townPage, fakePage]) {
    await plain.goto(entry.path)
    assert.equal(await plain.locator('video').count(), entry === townPage ? 2 : 1)
    if (entry === fakePage) {
      assert.deepEqual(await plain.locator('#feedback small').allTextContents(), ['回放验证 705 步', '回放验证 604 步'])
    }
  }
  assert.deepEqual(errors, [])
  console.log('Portfolio checks passed.')
} finally {
  await browser.close()
}
