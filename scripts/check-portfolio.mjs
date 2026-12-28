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
    await button('短暂停电').click()
    assert.equal(await page.locator('.town-pin time').innerText(), '06:20')
    assert.equal(await page.locator('.town-pin b').innerText(), '广场')
    await button('持续停电').click()
    assert.equal(await page.locator('.town-pin b').innerText(), '咖啡馆')
    await button('播放 Truman World 实机录像').click()
    await page.waitForFunction(() => document.querySelector('.town-movie video').currentTime > 0)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.querySelector('.town-movie video').paused)
    await link('fakeOS').click()
    await page.waitForFunction(() => document.querySelector('#fakeos').getBoundingClientRect().top < 80)
    await button('播放 fakeOS 实机录像').click()
    await page.waitForFunction(() => document.querySelector('.folio-trial video').currentTime > 0)
    await link('Truman World').click()
    await button('短暂停电').click()
    await link('逐步回放赴约过程').click()
    await page.locator('.folio-page .phase-bar').waitFor()
    await page.waitForFunction(() => document.getElementById('stages').getBoundingClientRect().top < 80)
    assert.equal(await button('短暂停电').getAttribute('aria-pressed'), 'true')
    await button('会面').click()
    for (const [condition, result] of [
      ['短暂停电', '06:20 · 广场'],
      ['正常供电', '06:15 · 广场'],
      ['持续停电', '06:25 · 咖啡馆'],
    ]) {
      await button(condition).click()
      assert.equal(await page.locator('.phase-panel h3').innerText(), result)
    }
    await button('从头回放').click()
    assert.ok(await button('上一步').isDisabled())
    await page.locator('.layer-stack button').last().click()
    assert.match(await page.locator('.layer-note').innerText(), /149/)
    await button('Emma').click()
    assert.match(await page.locator('.folio-notebook').innerText(), /1 条/)
    await button('导演').click()
    assert.match(await page.locator('.folio-notebook').innerText(), /0 条/)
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
      const video = page.locator('video')
      await button('播放 ' + demo.name + ' 实机录像').click()
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.05)
      assert.ok(Math.abs((await video.evaluate((el) => el.duration)) - demo.duration) < 0.2)
      await video.evaluate((el) => {
        el.textTracks[0].mode = 'hidden'
      })
      await page.waitForFunction(
        (count) => document.querySelector('video').textTracks[0].cues?.length === count,
        demo.chapters.length,
      )
      await page.locator('.reel-script button').nth(2).click()
      await page.waitForFunction((t) => document.querySelector('video').currentTime >= t, demo.chapters[2][0])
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
    if (width === 1366 || width === 390) {
      await button('回看这 5 秒').click()
      await page.waitForFunction(() => {
        const v = document.querySelector('video')
        return v.paused && v.currentTime === 36 && !v.seeking
      })
    }
    await button('回看 00:31').click()
    await page.waitForFunction(() => {
      const v = document.querySelector('video')
      return v.paused && v.currentTime === 31 && v.readyState >= 2
    })
    await page.locator('.feedback-layout .frame-tabs button').last().click()
    await button('放大 00:36 画面').click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    await dialog.getByRole('button', { name: /00:31/ }).click()
    assert.match(await dialog.locator('img').getAttribute('src'), /31/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await button('回看 00:36').click()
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
    console.log(width, 'OK: both videos, captions, branching, inspection, zoom and share')
  }
  for (const [url, path] of [
    ['/portfolio/ai-games/?demo=fakeos', fakePage.path],
    ['/portfolio/ai-games/', townPage.path],
    ['/portfolio/agent-engineering/', townPage.path + '#harness'],
    ['/portfolio/developer-tools/', fakePage.path + '#permissions'],
  ]) {
    await visit(url)
    assert.equal(page.url(), base + path)
  }
  const plain = await browser.newPage({ baseURL: base, javaScriptEnabled: false })
  for (const entry of [townPage, fakePage]) {
    await plain.goto(entry.path)
    assert.equal(await plain.locator('video').count(), 1)
  }
  assert.deepEqual(errors, [])
  console.log('Portfolio checks passed.')
} finally {
  await browser.close()
}
