// Capture the real, public scene. Run against a production preview when artwork changes.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const root = process.env.WEBSITE_URL || 'http://127.0.0.1:5417'
const browser = await chromium.launch({channel:'chrome',headless:true})
try {
  const page = await browser.newPage({viewport:{width:1200,height:630}, reducedMotion:'reduce'})
  await page.addInitScript(() => {
    localStorage.setItem('gqy20-theme','light')
    localStorage.setItem('gqy20-audio','off')
  })
  mkdirSync('public/covers',{recursive:true})
  for (const [id,selector] of Object.entries({trumanworld:'.town-preview svg',issuelab:'.scene-discussion', 'article-mcp':'.scene-query'})) {
    await page.goto(root + '/#/projects/' + id)
    await page.locator(selector).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path:'public/covers/'+id+'.jpg',quality:88})
  }
} finally { await browser.close() }
