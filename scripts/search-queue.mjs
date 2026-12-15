import fs from 'node:fs'
import { changes, origin } from './search-revisions.mjs'
import { indexNow, report, submitBaidu, validate, verify } from './notify-search.mjs'

const engines = ['indexnow', 'baidu']
const limit = 10
const stateFile = '.queue/state.json'

function checkManifest(manifest) {
  if (!manifest?.[origin + '/'] || !Object.values(manifest).every(hash => /^[a-f0-9]{64}$/.test(hash)))
    throw Error('线上内容清单无效，保留上次记录')
  validate(Object.keys(manifest))
}

// Each platform has its own acknowledged content hashes. Changed pages replace
// their older queued versions and removed pages disappear from the queue.
export async function drain(state, current, today, services) {
  checkManifest(current)
  if (!engines.every(engine => state[engine]?.seen)) throw Error('队列未初始化')
  const errors = []
  for (const engine of engines) {
    const item = state[engine]
    const baidu = engine === 'baidu'
    if (baidu && item.date !== today) {
      item.date = today
      item.remaining = limit
    }
    if (item.hold && services.engine === engine) {
      if (services.resolve === 'accepted') Object.assign(item.seen, item.hold)
      if (['accepted','retry'].includes(services.resolve)) delete item.hold
    }
    if (item.hold) {
      errors.push(engine + ' 有待确认的提交，请先核对回执')
      continue
    }
    for (const url of Object.keys(item.seen)) if (!current[url]) delete item.seen[url]
    const pending = changes(item.seen, current)
    let urls = Object.keys(pending)
    if (baidu) {
      // Keep older pending URLs ahead of new changes when the quota is small.
      urls = [...new Set([...(item.queue || []).filter(url => pending[url]), ...urls])]
      item.queue = urls
      urls = urls.slice(0, Math.min(limit, item.remaining))
    }
    const batch = Object.fromEntries(urls.map(url => [url, current[url]]))
    if (urls.length) {
      try {
        await services.verify(batch)
        const receipt = await services[engine](urls)
        const rejected = receipt.rejected || []
        for (const url of urls) if (!rejected.includes(url)) item.seen[url] = current[url]
        if (baidu) item.remaining = Math.min(item.remaining - urls.length + rejected.length, receipt.remain)
        services.report(receipt.stats)
        if (rejected.length) errors.push('百度拒收 ' + rejected.join(' '))
      } catch (error) {
        if (baidu && error.cause === 'quota') {
          item.remaining = 0
          services.report('百度配额不足，本批保留至次日')
        } else {
          if (error.cause === 'unknown') item.hold = batch
          errors.push(engine + ' · ' + error.message)
        }
      }
    }
    if (baidu) item.queue = item.queue.filter(url => item.seen[url] !== current[url])
    if (baidu) services.report('百度 · ' + today + ' · 当日可用配额 ' + item.remaining + ' 条')
    const waiting = baidu ? item.queue : Object.keys(changes(item.seen,current))
    services.report(engine + ' 待处理 ' + waiting.length + ' 条' + (waiting.length ? '\n\n' + waiting.join('\n') : ''))
  }
  if (errors.length) throw Error(errors.join('\n'))
}

async function main() {
  const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'))
  const response = await fetch(origin + '/search-revisions.json', {
    headers:{'Cache-Control':'no-cache'}, redirect:'error', signal:AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('读取线上清单失败 HTTP ' + response.status)
  const current = await response.json()
  const day = new Date(Date.now() + 8*3600000).toISOString().slice(0,10)
  try {
    await drain(state, current, day, {
      verify, report, engine:process.env.ENGINE, resolve:process.env.RESOLVE,
      indexnow:async urls => ({stats:await indexNow(urls, fs.readFileSync('public/indexnow.txt','utf8').trim())}),
      baidu:urls => submitBaidu(urls, process.env.BAIDU_PUSH_TOKEN),
    })
  } finally {
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2))
  }
}

if (import.meta.main) main().catch(error => {
  report('⚠️ ' + error.message)
  process.exitCode = 1
})
