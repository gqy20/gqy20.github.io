import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const base = process.env.WEBSITE_URL || 'http://127.0.0.1:5417'
const output = process.env.REPORT_DIR || 'performance-reports'
const browser = await chromium.launch({channel:'chrome'})
const samples = []
const flows = [
  ['study', '/', '.plan-map > a', '.study-layer .obj-projects', '.study-layer:not([data-moving]) .obj-projects'],
  ['search', '/', '.search-hits [aria-selected=true]', '.demo-console', '.demo-console'],
  ['atlas', '/projects/article-mcp', '.cover [data-lab]', '.atlas-paper', '.atlas-paper'],
]
try {
  for (const reducedMotion of ['no-preference','reduce']) {
    for (const [name,path,trigger,content,ready] of flows) {
      const page = await browser.newPage({reducedMotion, viewport:{width:1366,height:850}})
      await page.goto(base + '/#' + path)
      for (const visit of ['first','repeat']) {
        if (name === 'search') {
          await page.locator('.open-search').click()
          await page.locator('.site-search input').fill('plugins')
          await page.locator('.search-hits [href*="cc_plugins"]').waitFor()
        }
        const control = page.locator(trigger).first()
        await control.evaluate(el => el.addEventListener('click', () => performance.mark('start'), {once:true,capture:true}))
        await control.click()
        await page.locator(content).first().waitFor()
        const elapsed = () => page.evaluate(() => Math.round(performance.now()-performance.getEntriesByName('start').at(-1).startTime))
        const visibleMs = await elapsed()
        await page.locator(ready).first().click({trial:true})
        samples.push({name,reducedMotion,visit,visibleMs,actionableMs:await elapsed()})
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
  mkdirSync(output,{recursive:true})
  writeFileSync(output+'/flows.json', JSON.stringify(samples,null,2))
  console.table(samples)
} finally { await browser.close() }
