// Exercise real document changes as well as hash routes. Run against pnpm preview.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { blogFor } from '../src/data/blog/index.js'
import { profilesFor } from '../src/data/projectProfiles.js'
import { localeOf } from '../src/i18n/routes.js'
import { demosFor } from '../src/data/gameEvidence.js'
import data from '../src/data/projects.json' with { type: 'json' }

const origin = process.env.WEBSITE_URL || 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const page = await browser.newPage({
  baseURL: origin, viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce', locale: 'en-US', permissions: ['clipboard-read', 'clipboard-write'],
})
page.setDefaultTimeout(10000)
await page.route('https://**/*', route => route.abort())
page.on('pageerror', error => errors.push([page.url(), error.message]))
page.on('response', response => {
  if (response.url().startsWith(origin) && response.status() >= 400) errors.push([response.status(), response.url()])
})
const button = name => page.getByRole('button', { name, exact: true })
const go = async (path, selector) => {
  await page.goto(path)
  await page.locator(selector).first().waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), localeOf(path), path)
}
async function switchTo(path, scope, ready) {
  const toggle = page.locator(scope + ' a.language-link').first()
  const target = await toggle.getAttribute('href')
  assert.equal(target, path, 'language link on ' + page.url())
  await toggle.click()
  await page.waitForURL(new URL(path, origin).href)
  await page.locator(ready).first().waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), localeOf(path))
}
async function checkEnglish(selector) {
  const leftovers = await page.locator(selector).first().evaluate(root => {
    const found = new Set()
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (el.closest('[lang="zh-CN"],.language-link,[inert],[aria-hidden=true],textarea,script,style') ||
          !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue
      const text = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('')
      for (const value of [text, el.getAttribute('aria-label'), el.getAttribute('data-tip'), el.getAttribute('placeholder')]) {
        if (value && /\p{Script=Han}/u.test(value)) found.add(value.trim().slice(0, 90))
      }
    }
    return [...found]
  })
  assert.deepEqual(leftovers, [], 'Unexpected Chinese copy on ' + page.url() + ': ' + leftovers.join(' / '))
}
async function singleLine(selector) {
  await page.evaluate(() => document.fonts.ready)
  const labels = await page.locator(selector).filter({ visible: true }).evaluateAll(nodes => nodes.map(el => {
    const box = (el.closest('button') || el).getBoundingClientRect()
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    const lines = new Set()
    let overflow = false
    while (text.nextNode()) {
      if (!text.currentNode.textContent.trim()) continue
      range.selectNodeContents(text.currentNode)
      for (const rect of range.getClientRects()) {
        lines.add(Math.round(rect.top))
        if (rect.left < box.left - 1 || rect.right > box.right + 1) overflow = true
      }
    }
    return { text: el.textContent, lines: lines.size, overflow }
  }))
  assert.ok(labels.length, selector)
  assert.deepEqual(labels.filter(l => l.lines !== 1 || l.overflow), [], page.url() + ' ' + selector)
  return labels.map(l => l.text)
}
async function bounds(selector) {
  await page.evaluate(() => document.fonts.ready)
  const result = await page.evaluate(selector => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    offscreen: [...document.querySelectorAll(selector)].filter(el => {
      const r = el.getBoundingClientRect()
      return r.width && (r.left < -1 || r.right > innerWidth + 1)
    }).map(el => el.outerHTML.slice(0, 90)),
  }), selector)
  assert.ok(result.overflow < 2, page.url() + ' overflow ' + result.overflow)
  assert.deepEqual(result.offscreen, [], page.url())
}

try {
  await go('/', '.app .plan-intro')
  await switchTo('/en/', '.plan-header', '.app .plan-intro')
  await checkEnglish('.blueprint')
  await page.locator('.masthead-links a').first().click()
  await page.locator('.featured-showcase').waitFor()
  await button('All projects').click()
  await page.locator('.directory-item').first().waitFor()
  await switchTo('/#/projects?view=all', '.page-header', '.directory-item')
  await switchTo('/en/#/projects?view=all', '.page-header', '.directory-item')
  assert.equal(await page.locator('.directory-item').count(), data.allProjects.length)
  await checkEnglish('.projects')
  await button('Site search').click()
  const query = page.getByRole('combobox')
  for (const term of ['记忆', 'memory']) {
    await query.fill(term)
    await page.locator('.search-hits a[href="/en/topics/agent-memory/"]').waitFor()
  }
  await query.fill('issuelab')
  await query.press('Enter')
  await page.locator('.cover[data-project="issuelab"]').waitFor()
  await checkEnglish('.cover')
  await page.locator('.cover [data-lab]').click()
  await page.locator('.issue-voices button').first().waitFor()
  await checkEnglish('.laboratory')
  console.log('Passed bilingual search, hash routing and filters')

  await go('/en/#/?project=trumanworld', '.town-preview .town-site')
  const map = page.locator('.town-preview .town-map').first()
  for (const name of ['Library', 'Studio', 'Café', 'Park', 'Station']) {
    assert.ok((await map.textContent()).includes(name), 'Missing town label ' + name)
  }
  await checkEnglish('.cover')
  await page.locator('.town-preview [data-site=coffee]').click()
  await page.locator('.laboratory .town-status').waitFor()
  await checkEnglish('.laboratory')
  await page.locator('.laboratory .resident-list button').first().click()
  await page.locator('.decision-track').waitFor()
  await checkEnglish('.laboratory')
  const path = new URL(page.url())
  const ticks = await page.locator('.sim-time input').inputValue()
  await switchTo('/' + path.hash, '.lab-header', '.decision-track')
  assert.equal(await page.locator('.sim-time input').inputValue(), ticks)
  assert.equal(await page.locator('.laboratory .lab-side h2').innerText(), '林舟')
  await switchTo('/en/' + path.hash, '.lab-header', '.decision-track')
  assert.equal(await page.locator('.laboratory .lab-side h2').innerText(), 'Lin Zhou')
  await go('/en/#/study?project=issuelab&lab=1', '.issue-voices')
  await page.locator('.issue-voices button').nth(3).click()
  await switchTo('/#/study?project=issuelab&lab=1', '.lab-header', '.issue-voices')
  assert.equal(await page.locator('.issue-voices button').nth(3).getAttribute('aria-pressed'), 'true')
  const lab = '/#/study?project=article-mcp&lab=1&paper=2310.08560'
  await go('/en' + lab, '.laboratory .lab-reference')
  await checkEnglish('.laboratory')
  await page.getByLabel('Notes on this paper').fill('private test 123')
  await button('Copy paper link').click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), origin + '/en' + lab)
  await switchTo(lab, '.lab-header', '.laboratory .lab-reference')
  assert.equal(await page.getByLabel('论文批注').inputValue(), 'private test 123')
  await switchTo('/en' + lab, '.lab-header', '.laboratory .lab-reference')
  await button('Add to review').click()
  await page.locator('.atlas-queue .lab-primary').click()
  await page.locator('.review-slip').first().click()
  await button('Check record').click()
  await button('Keep').click()
  await page.locator('[data-decision=keep]').waitFor()
  await checkEnglish('.review-desk')
  await switchTo('/#/study?project=issuelab&lab=1&view=review', '.lab-header', '.review-slip')
  assert.equal(await page.locator('[data-decision=keep]').innerText(), '保留')
  console.log('Passed town map, resident memories, paper sharing, notes and review decisions')

  await go('/en/projects/cc_plugins/', '.demo-console')
  await button('Quick terminal').click()
  const command = page.getByLabel('Terminal command', { exact: true })
  await command.fill('cat README.md')
  await command.press('Enter')
  await page.locator('.st-log pre').first().waitFor()
  assert.match(await page.locator('.st-log').innerText(), /Claude Code/)
  await checkEnglish('.st-terminal')
  await command.fill('help')
  await command.press('Enter')
  await page.locator('.q-guide').waitFor()
  await checkEnglish('.q-guide')
  await page.keyboard.press('Escape')
  await command.fill('life --glider')
  await command.press('Enter')
  await button('Step').click()
  await checkEnglish('.sh-sandbox')
  await page.keyboard.press('Escape')
  await command.fill('open /en/blog/261214_agent_sandbox/')
  await command.press('Enter')
  await page.waitForURL('**/en/blog/261214_agent_sandbox/')
  await page.locator('.markdown-content').waitFor()
  console.log('Passed the local terminal and command controls')

  for (const post of blogFor('en').posts) {
    await go('/en/blog/' + post.slug + '/', '.markdown-content h2')
    assert.equal(await page.locator('.blog-post-title').textContent(), post.title)
    await checkEnglish('.blog-post')
    await button('Focus mode').click()
    await page.locator('.reading-focus').waitFor()
    if (post.id === '261214_agent_sandbox') {
      await page.locator('.markdown-content h2').nth(3).evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 94))
      await switchTo('/blog/' + post.slug + '/', '.reading-controls', '.reading-focus .reading-controls')
      await page.waitForFunction(() => {
        const heading = document.querySelectorAll('.markdown-content h2')[3]
        return heading && Math.abs(heading.getBoundingClientRect().top - 94) < 8
      })
    }
    await page.keyboard.press('Escape')
  }
  for (const [name, demo] of Object.entries(demosFor('en'))) {
    const time = name === 'town' ? 16 : 36
    const path = '/portfolio/' + (name === 'town' ? 'truman-world' : 'fakeos') + '/?t=' + time
    const player = name === 'town' ? '.town-movie video' : '.folio-trial video'
    await go('/en' + path, player)
    await page.waitForFunction(({ time, player }) => {
      const video = document.querySelector(player)
      return video.readyState >= 2 && !video.seeking && video.currentTime === time
    }, { time, player })
    const captions = await page.locator(player).evaluate(async video => {
      const track = video.textTracks[0]
      track.mode = 'hidden'
      if (!track.cues?.length) await new Promise(resolve => video.querySelector('track').addEventListener('load', resolve, { once:true }))
      return [track.language, [...track.cues].map(cue => cue.text)]
    })
    assert.deepEqual(captions, ['en', demo.chapters.map(c => c[2])])
    await switchTo(path, name === 'town' ? '.town-movie .movie-head' : '.page-header', player)
    await page.waitForFunction(({ player, time }) => document.querySelector(player).currentTime === time, { player, time })
  }
  console.log('Passed all English articles and both timed caption tracks')

  for (const [width, height] of [[1366,768], [390,844], [320,568], [844,390]]) {
    await page.setViewportSize({ width, height })
    for (const [prefix, labels] of [
      ['', ['终端', '台球厅', '狼人杀', '精选项目']],
      ['/en', ['Terminal', 'Pool', 'Werewolf', 'Projects']],
    ]) {
      await go(prefix + '/#/study?studio', '.st-dock')
      assert.deepEqual(await singleLine('.st-dock button span'), labels)
      await bounds('.st-dock button')
    }
    await page.evaluate(() => localStorage.removeItem('gqy20:last-project'))
    const projects = page.locator('.st-dock').getByRole('button', { name: 'Featured projects' })
    assert.equal(await projects.getAttribute('data-tip'), 'Featured projects')
    await projects.click()
    await page.locator('.from-studio .bench[data-project="issuelab"]').waitFor()
    await page.locator('.cover-origin').click()
    await page.locator('.st-dock').waitFor()
    await go('/en/#/study?project=trumanworld&lab=1', '.resident-list')
    await singleLine('.event-buttons button,.resident-list button')
    for (const [route, ready] of [
      ['/en/', '.app .blueprint'], ['/en/projects/?view=all', '.directory-item'],
      ['/en/about/', '.note-spread'], ['/en/portfolio/', '.folio-page'],
      ['/en/portfolio/truman-world/', '.folio-page'], ['/en/portfolio/fakeos/', '.folio-page'],
      ['/en/topics/ai-agents/', '.app .topic-shell'], ['/en/journey/', '.journey-layout'],
      ['/en/blog/', '.app .blog-list'], ['/en/blog/260627_rag_kb_survey/', '.markdown-content'],
    ]) {
      await go(route, ready)
      if (route === '/en/portfolio/') {
        await singleLine('.scenario-compare button')
        await singleLine('.reel-script strong')
        await page.locator('.town-tools .work-play').click()
        await page.locator('.meeting-film[open]').waitFor()
        await page.keyboard.press('Escape')
      }
      if (route === '/en/portfolio/truman-world/') {
        await singleLine('.folio-switch button')
        await page.locator('.case-play').click()
        await page.locator('.town-movie[open]').waitFor()
        await singleLine('.town-movie .reel-script strong')
        await page.keyboard.press('Escape')
      }
      await bounds('.site-masthead a,.site-masthead button,.catalog-tools button,.folio-shell :is(button,a,p),.note-text nav button')
    }
    await go('/en/projects/trumanworld/', '.town-preview .town-site')
    await checkEnglish('.town-preview')
    await page.locator('.town-preview .town-map').evaluate(map => map.scrollIntoView({ block: 'center' }))
    const covered = await page.locator('.town-preview .town-site span').evaluateAll(signs =>
      signs.filter(sign => {
        const { left, top, width, height } = sign.getBoundingClientRect()
        return !sign.contains(document.elementFromPoint(left + width / 2, top + height / 2))
      }).map(sign => sign.textContent))
    assert.deepEqual(covered, [], 'Covered town labels at ' + width)
    for (const number of ['02', '04', '08']) {
      const path = '/courses/git/?episode=' + number + '&mode=lab'
      await go('/en' + path, '.git-lab')
      await checkEnglish('.git-lab')
      await bounds('.lesson-heading button,.lesson-mobile button,.git-lab button')
      await switchTo(path, '.page-header', '.git-lab')
    }
    console.log('Passed English layout and Git labs at', width, height)
  }

  for (const [width, height, theme] of [[1366,768,'light'], [390,844,'dark']]) {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: theme })
    await go('/en/#/projects', '.featured-showcase')
    for (const { name } of data.allProjects) {
      await page.goto('/en/#/projects/' + encodeURIComponent(name))
      await page.locator('.featured-page .cover[data-project="' + name.toLowerCase() + '"]')
        .or(page.locator('.profile-text h1').filter({hasText: new RegExp('^' + name + '$')})).first().waitFor()
      await bounds('.profile-wrap h1, .profile-actions a, .cover .project-actions button')
      await checkEnglish('.profile-text, .featured-page')
      if (await page.locator('.profile-text').count()) {
        assert.ok((await page.locator('.profile-text').textContent()).includes(profilesFor('en')[name].summary))
      }
    }
    console.log('Passed', data.allProjects.length, 'English projects at', width, theme)
  }
  assert.deepEqual(errors, [])
} catch (error) {
  console.error('Failed on', page.url(), errors, error.message)
  throw error
} finally {
  await browser.close()
}
