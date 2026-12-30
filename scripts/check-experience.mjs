import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const browser = await chromium.launch({ channel:'chrome' })
const base = process.env.WEBSITE_URL || 'http://127.0.0.1:5417'
const page = await browser.newPage({ viewport:{width:1366,height:850}, reducedMotion:'reduce' })
const errors = []
await page.route('https://cloud.umami.is/**', route => route.abort())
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
  for (const [width,height] of [[1366,768],[390,844],[844,390]]) {
    await page.setViewportSize({width,height})
    await go('/courses/git/?episode=02')
    await page.locator('.lesson-cover').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    for (const practice of [false,true]) {
      if (practice) {
        await button('动手试试').click()
        await page.locator('.git-lab').waitFor()
      }
      assert.ok(await page.evaluate(()=>{
        const main = document.documentElement
        const panel = document.querySelector('.lesson-screen,.lesson-practice:not([hidden])')
        const bounds = panel.getBoundingClientRect()
        return scrollY === 0 && main.scrollHeight <= innerHeight+1 && main.scrollWidth <= innerWidth+1 &&
          bounds.height > 140 && bounds.top >= 0 && bounds.bottom <= innerHeight+1 &&
          panel.scrollHeight <= panel.clientHeight+1
      }), 'Course overflow at '+width+'×'+height+' in '+(practice?'practice':'video'))
    }
    if (width<=900) {
      await button('课程目录').click()
      await button('第二季').click()
      await page.keyboard.press('Escape')
      await page.locator('.lesson-drawer').waitFor({state:'hidden'})
      await page.locator('.git-lab').waitFor()
    }
  }
  await page.setViewportSize({width:1366,height:850})
  await go('/about/')
  await page.locator('.note-page').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.note-page').waitFor({state:'hidden'})
  await page.locator('.plan-header .plan-terminal').waitFor()
  await page.locator('.site-masthead a[href="/blog/"]').click()
  await page.locator('.blog-item-link').first().click()
  await page.locator(".blog-post-content .markdown-content").waitFor()
  await page.locator('.author-info').waitFor()
  assert.ok(await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect()
    const links = bounds('.blog-post-footer')
    return bounds('.post-return').top >= bounds('.blog-post-actions').bottom &&
      links.top >= bounds('.post-return').bottom && links.bottom <= innerHeight &&
      links.right < bounds('.blog-post-content').left
  }), 'Article links must fit below the controls in the left rail')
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
  const output = page.getByLabel("编辑模拟命令输出")
  await output.fill("ETIMEDOUT")
  await page.locator(".demo-console").getByText(/phase.*test.*TIMEOUT/).waitFor()
  assert.ok(await output.evaluate(el => el === document.activeElement))
  await page.locator('.profile-notes a').first().click()
  await page.locator(".post-projects").waitFor()
  const articlePath = new URL(page.url()).pathname
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo(0, 2400)
  })
  const original = await readingBlock()
  assert.ok(original > 0)
  await page.locator('.post-projects a[href="/projects/cc_plugins/"]').click()
  await page.locator('.profile-notes').waitFor()
  await button('快捷终端').click()
  const command = page.getByLabel('终端命令')
  await command.fill('open ' + articlePath.replace(/\/$/, ''))
  await command.press('Enter')
  await page.locator('.post-projects').waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(new URL(page.url()).pathname, articlePath)
  assert.equal(await readingBlock(), original, 'Lost the paragraph on a terminal return')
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
  await input.fill('help')
  await input.press('Enter')
  await page.getByLabel('搜索命令').waitFor()
  for (const key of ['ArrowRight','ArrowRight','ArrowDown']) await page.keyboard.press(key)
  assert.equal(await page.locator('.q-list [aria-selected=true] b').innerText(),'git graph')
  await page.keyboard.press('Enter')
  const selectedProject = page.locator('.q-graph .q-controls [aria-live=polite]')
  await selectedProject.waitFor()
  const first = await selectedProject.innerText()
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await selectedProject.innerText(),first)
  await page.keyboard.press('Escape')
  assert.ok(await input.evaluate(el => el===document.activeElement))
  await input.press('Escape')
  await page.locator('.st-shell').waitFor({state:'hidden'})
  const launcher = button('快捷终端')
  async function checkRestoredLauncher() {
    await page.waitForTimeout(350)
    const state = await launcher.evaluate(el => ({
      focused: el === document.activeElement,
      active: document.activeElement?.outerHTML.slice(0, 160),
      restored: el.dataset.restored,
      outlineStyle: getComputedStyle(el).outlineStyle,
      outlineWidth: getComputedStyle(el).outlineWidth,
      shadow: getComputedStyle(el).boxShadow,
    }))
    const diagnostic = JSON.stringify(state)
    assert.equal(state.focused, true, diagnostic)
    assert.equal(state.restored, 'true', diagnostic)
    // Chromium can report the default medium width (3px) even for outline: none.
    assert.equal(state.outlineStyle, 'none', diagnostic)
    assert.equal(state.shadow, 'none', diagnostic)
    assert.equal(await page.locator('.tool-hint[data-visible]').count(),0)
  }
  await checkRestoredLauncher()
  // Reopen by shortcut while the launcher still has focus.
  await page.keyboard.press('`')
  await input.waitFor()
  await input.press('Escape')
  await input.waitFor({state:'hidden'})
  await checkRestoredLauncher()
  await page.keyboard.press('Tab')
  assert.ok(await button('全站搜索').evaluate(el => el === document.activeElement))
  await page.keyboard.press('Shift+Tab')
  assert.ok(await launcher.evaluate(el => {
    const style = getComputedStyle(el)
    return el === document.activeElement && style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) > 0
  }), 'Tab must restore a visible terminal focus ring')

  // Exercise the IME event sequence separately from physical-device checks.
  await page.setViewportSize({width:320,height:568})
  await page.keyboard.press('`')
  await input.evaluate(field => {
    field.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
  })
  await input.fill('echo 中文草稿')
  await input.press('Enter')
  assert.equal(await input.inputValue(), 'echo 中文草稿')
  await input.evaluate(field => {
    field.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))
    field.setSelectionRange(5,7)
  })
  await button('命令帮助').click()
  await page.getByLabel('搜索命令').fill('sky')
  await page.getByLabel('搜索命令').press('Enter')
  await page.locator('.q-stage').waitFor()
  await page.setViewportSize({width:568,height:320})
  await page.keyboard.press('Escape')
  await page.locator('.q-stage').waitFor({state:'hidden'})
  assert.deepEqual(await input.evaluate(el => [el === document.activeElement, el.value,
    el.selectionStart, el.selectionEnd]), [true, 'echo 中文草稿', 5, 7])
  await page.keyboard.insertText('星空')
  assert.equal(await input.inputValue(), 'echo 星空草稿')
  await input.press('Escape')
  await input.waitFor({state:'hidden'})

  // A narrow desktop window has a scrollable study behind the full-screen
  // console. Neither the page nor the prompt should move while typing.
  await page.setViewportSize({width:732,height:828})
  await go('/#/study?studio=terminal')
  await input.waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const terminal = page.locator('.st-terminal')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY), 'hidden')
  const promptY = async () => Math.round((await input.boundingBox()).y)
  assert.equal(await page.locator('.q-touch-keys').isVisible(),false,'Touch keys should stay hidden without a software keyboard')
  assert.equal(await page.locator('.q-brand,.q-pick').evaluateAll(nodes => nodes.every(node => {
    const style=getComputedStyle(node)
    return style.borderTopWidth === '0px' && style.borderBottomWidth === '0px'
  })),true,'No horizontal separators in the terminal')
  const welcomeY = await promptY()
  await input.press('p')
  assert.equal(await promptY(),welcomeY)
  for (const command of ['ls','ls']) {
    await input.fill(command)
    await input.press('Enter')
  }
  const historyY = await promptY()
  for (const part of ['p','proj','projects']) {
    await input.fill(part)
    assert.equal(await promptY(),historyY)
  }
  await input.fill('bonsai --seed 42')
  const offset = await terminal.evaluate(el => (el.scrollTop = 100))
  await page.locator('.q-parameter canvas').waitFor({state:'attached'})
  const scrollTop = () => terminal.evaluate(el=>el.scrollTop)
  assert.equal(await scrollTop(),offset,'Preview interrupted history reading')
  await page.keyboard.press('F1')
  await page.locator('.q-guide').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await scrollTop(),offset,'Help changed history position')
  await page.keyboard.press('End')
  await page.keyboard.insertText('1')
  await page.locator('.q-parameter canvas').waitFor()
  assert.equal(await promptY(),historyY)

  const {allProjects} = JSON.parse(fs.readFileSync('src/data/projects.json'))
  for (const theme of ['light','dark']) {
    await page.setViewportSize(theme === 'light' ? {width:320,height:740} : {width:1440,height:900})
    await page.evaluate(value=>localStorage.setItem('gqy20-theme',value),theme)
    await go('/#/projects')
    await page.reload()
    await page.locator('.featured-showcase').waitFor()
    await button('全部项目').click()
    const rows = page.locator('.directory-item')
    await rows.first().waitFor()
    assert.equal(await rows.count(), allProjects.length)
    assert.ok((await rows.first().boundingBox()).y <= (theme === 'light' ? 280 : 220))
    await button('项目排序方式').click()
    await button('Stars').click()
    await page.locator('.directory-list[data-sort=stars]').waitFor()
    const stars = (await page.locator('.directory-stars').allTextContents()).map(Number)
    assert.deepEqual(stars, allProjects.map(p => p.stars ?? 0).sort((a,b) => b-a))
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
