import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const base = process.env.WEBSITE_URL || 'http://127.0.0.1:5417'
const output = process.env.REPORT_DIR || 'performance-reports'
const browser = await chromium.launch({channel:'chrome'})
const samples = []
const flows = [
  ['study', '/', '.plan-map > a', '.study-layer .obj-projects', '.study-layer .obj-projects'],
  ['search', '/', '.search-hits [aria-selected=true]', '.profile-hero .demo-console', '.profile-hero .hook-line'],
  ['atlas', '/projects/article-mcp', '.cover [data-lab]', '.atlas-paper', '.atlas-paper'],
]
try {
  for (const reducedMotion of ['no-preference','reduce']) {
    for (const [name,path,trigger,content,ready] of flows) {
      for (let run = 1; run <= (process.argv.includes('--repeat') ? 3 : 1); run++) {
        const page = await browser.newPage({reducedMotion, viewport:{width:1366,height:850}})
        await page.goto(base + '/#' + path)
        for (const visit of ['first','repeat']) {
          if (name === 'search') {
            await page.locator('.open-search').click()
            await page.locator('.site-search input').fill('plugins')
            await page.locator('.search-hits [href*="cc_plugins"]').waitFor()
          }
          const control = page.locator(trigger).first()
          // Sample in the page so the driver's retry/backoff does not count as animation.
          await control.evaluate((el, selector) => el.addEventListener('click', () => {
            performance.mark('start')
            performance.clearMarks('hit')
            let previous
            function probe() {
              const node = document.querySelector(selector)
              const rect = node?.getBoundingClientRect()
              if (rect?.width && rect.height && !node.closest('[inert]') && !node.disabled) {
                const hit = document.elementFromPoint(rect.x+rect.width/2, rect.y+rect.height/2)
                const position = [rect.x,rect.y,rect.width,rect.height].join(',')
                if (node.contains(hit) && previous === position) {
                  performance.mark('hit')
                  return
                }
                previous = node.contains(hit) ? position : null
              } else previous = null
              requestAnimationFrame(probe)
            }
            requestAnimationFrame(probe)
          }, {once:true,capture:true}), ready)
          await control.click()
          await page.locator(content).first().waitFor()
          const elapsed = () => page.evaluate(() => Math.round(performance.now()-performance.getEntriesByName('start').at(-1).startTime))
          const visibleMs = await elapsed()
          await page.locator(ready).first().click({trial:true})
          const actionableMs = await elapsed()
          await page.waitForFunction(() => performance.getEntriesByName('hit').length > 0)
          const hitMs = await page.evaluate(() => Math.round(performance.getEntriesByName('hit')[0].startTime -
            performance.getEntriesByName('start').at(-1).startTime))
          samples.push({name,reducedMotion,visit,run,visibleMs,hitMs,actionableMs})
          if (visit === 'first') {
            await page.goBack()
            if (name === 'search') {
              await page.locator('.site-search input').waitFor()
              await page.keyboard.press('Escape')
              await page.locator('.site-search').waitFor({state:'hidden'})
            }
          }
        }
        await page.close()
      }
    }
  }
  mkdirSync(output,{recursive:true})
  writeFileSync(output+'/flows.json', JSON.stringify(samples,null,2))
  console.table(samples)
} finally { await browser.close() }
