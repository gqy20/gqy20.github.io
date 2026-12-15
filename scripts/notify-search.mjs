import fs from 'node:fs'
import { changes, origin, revision } from './search-revisions.mjs'

const keyLocation = origin + '/indexnow.txt'
const options = () => ({ redirect: 'error', signal: AbortSignal.timeout(15000) })

export function report(message) {
  console.log(message)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n\n')
}

function output(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, name + '=' + JSON.stringify(value) + '\n')
}

export function validate(urls) {
  for (const url of urls) {
    const parsed = new URL(url)
    if (parsed.origin !== origin || url !== origin + parsed.pathname || !url.endsWith('/')) {
      throw new Error('Only canonical site URLs may be submitted')
    }
  }
}

export async function plan(current, request = fetch) {
  validate(Object.keys(current))
  const response = await request(origin + '/search-revisions.json', {
    ...options(), headers: { 'Cache-Control': 'no-cache' },
  })
  if (response.status === 404) return current
  if (response.status !== 200) throw new Error('Cannot read previous deployment: HTTP ' + response.status)
  const prior = await response.json()
  if (!prior?.[origin + '/'] || !Object.values(prior).every(hash => /^[a-f0-9]{64}$/.test(hash))) {
    throw new Error('Invalid previous deployment manifest')
  }
  return changes(prior, current)
}

// Retry reads during CDN propagation. A timed-out POST may already have been
// accepted and is never retried automatically.
async function confirm(url, matches, request) {
  for (const delay of [0, 3000, 10000]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay))
    try {
      const response = await request(url, { ...options(), headers: { 'Cache-Control': 'no-cache' } })
      if (response.status === 200 && matches(await response.text())) return
    } catch {
      // A stale edge, broken HTML or redirect must not reach a submission.
    }
  }
  throw new Error('线上内容尚未匹配本次构建 ' + url)
}

export async function verify(pending, request = fetch) {
  const urls = Object.keys(pending)
  validate(urls)
  for (let i = 0; i < urls.length; i += 4) {
    await Promise.all(urls.slice(i, i + 4).map(url => confirm(url, html =>
      html.includes('<link rel="canonical" href="' + url + '"') && revision(html) === pending[url], request)))
  }
  return urls
}

export async function indexNow(urls, key, request = fetch) {
  validate(urls)
  if (!urls.length) return
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) throw new Error('Invalid IndexNow key')
  await confirm(keyLocation, text => text.trim() === key, request)
  const response = await request('https://api.indexnow.org/indexnow', {
    ...options(), method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList: urls }),
  }).catch(() => { throw new Error('IndexNow 未取得回执', { cause:'unknown' }) })
  if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status, { cause:response.status >= 500 ? 'unknown' : 'rejected' })
  return 'IndexNow 已接收 ' + urls.length + ' 条，HTTP ' + response.status
}

export async function baidu(urls, token, request = fetch) {
  validate(urls)
  if (!urls.length) return
  if (!token) return '未配置 BAIDU_PUSH_TOKEN，可使用 urls.txt 手动提交百度。'
  const receipt = await submitBaidu(urls, token, request)
  if (receipt.rejected.length) throw new Error(receipt.stats + '，请核对未接收的链接 ' + receipt.rejected.join(' '))
  return receipt.stats
}

export async function submitBaidu(urls, token, request = fetch) {
  validate(urls)
  if (!token || !urls.length) throw new Error('百度密钥或待提交清单为空')
  // Baidu treats an encoded site (https%3A%2F%2F...) as a different site.
  const endpoint = new URL('http://data.zz.baidu.com/urls?site=' + origin + '&token=' + encodeURIComponent(token))
  let response
  try {
    response = await request(endpoint, {
      ...options(), method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: urls.join('\n'),
    })
  } catch {
    // Never print request URLs or third-party error bodies containing the token.
    throw new Error('百度请求异常，请先核对平台接收记录，避免重复推送。', { cause:'unknown' })
  }
  const result = await response.json().catch(() => null)
  if (response.status !== 200) {
    const reason = new Map([
      ['site init fail', '站点初始化失败'], ['site not exists', '未找到站点'],
      ['token is need', '缺少密钥'], ['token is not valid', '密钥无效'],
      ['token is wrong', '密钥错误'], ['over quota', '超出当天配额'],
      ['over quota today', '超出当天配额'], ['only 2000 urls are allowed once', '单次提交过多'],
    ]).get(result?.message)
    const cause = reason === '超出当天配额' ? 'quota' : response.status >= 500 ? 'unknown' : 'rejected'
    throw new Error('百度 HTTP ' + response.status + (reason ? ' · ' + reason : ''), { cause })
  }
  const { success, remain, not_same_site = [], not_valid = [] } = result || {}
  const rejected = urls.filter(url => not_same_site?.includes?.(url) || not_valid?.includes?.(url))
  if (!Number.isInteger(remain) || remain < 0 || !Array.isArray(not_same_site) || !Array.isArray(not_valid) ||
      success !== urls.length - rejected.length)
    throw new Error('百度未返回可逐条确认的推送统计', { cause:'unknown' })
  const stats = '百度已接收 ' + success + '/' + urls.length + ' 条，剩余配额 ' + remain
  return {stats, remain, rejected}
}

async function main(command) {
  if (command === 'plan' || command === 'preview') {
    const current = JSON.parse(fs.readFileSync('dist/search-revisions.json', 'utf8'))
    const delta = await plan(current)
    report('本次新增或更新 ' + Object.keys(delta).length + ' 个页面')
    if (command === 'preview') console.log(Object.keys(delta).join('\n'))
    else output('pending', delta)
    return
  }
  if (command === 'verify') {
    if (!process.env.SEARCH_PENDING) throw new Error('未获取发布前的内容清单，已暂停推送。')
    const urls = await verify(JSON.parse(process.env.SEARCH_PENDING))
    output('urls', urls)
    if (!urls.length) return report('公开内容没有变化，跳过通知。')
    report('### 已核对的公开链接\n\n```text\n' + urls.join('\n') + '\n```')
    return
  }
  const urls = JSON.parse(process.env.SEARCH_URLS)
  if (!urls.length) return
  if (command === 'indexnow') {
    const key = fs.readFileSync('public/indexnow.txt', 'utf8').trim()
    report(await indexNow(urls, key))
  } else if (command === 'baidu') {
    report(await baidu(urls, process.env.BAIDU_PUSH_TOKEN))
  } else throw new Error('Unknown search notification command')
}

if (import.meta.main) {
  try {
    await main(process.argv[2])
  } catch (error) {
    report('⚠️ ' + error.message)
    process.exitCode = 1
  }
}
