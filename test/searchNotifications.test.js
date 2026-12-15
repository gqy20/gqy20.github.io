import { describe, expect, it, vi } from 'vitest'
import { baidu, indexNow, plan, verify } from '../scripts/notify-search.mjs'
import { origin, revision } from '../scripts/search-revisions.mjs'

const home = origin + '/'
const article = origin + '/blog/note/'
const page = `<title>书房</title><meta name="description" content="学习笔记">
<link rel="canonical" href="${home}"><script src="v1.js"></script>
<main class="day"><a href="/projects/">项目</a><p>测试文本</p></main>`
const current = { [home]: revision(page) }
const jsonResponse = (data, status = 200) => async () => ({ status, json: async () => data })

describe('搜索更新清单', () => {
  it('首次发布覆盖全部，拒绝把其他读取故障当作首次发布', async () => {
    expect(await plan(current, jsonResponse(null, 404))).toEqual(current)
    await expect(plan(current, jsonResponse(null, 502))).rejects.toThrow('502')
    await expect(plan(current, jsonResponse({}))).rejects.toThrow('manifest')
  })

  it('忽略构建资源、布局、下架和未改动页面，识别正文、链接与新地址', async () => {
    const restyled = page.replace('v1.js', 'v2.js').replace('day', 'night')
    const previous = { [home]: revision(restyled), [origin + '/old/']: revision(page) }
    expect(await plan(current, jsonResponse(previous))).toEqual({})
    const next = { ...current, [article]: revision(page) }
    expect(await plan(next, jsonResponse(previous))).toEqual({ [article]: next[article] })
    for (const word of ['测试文本', '学习笔记', '/projects/', '书房']) {
      expect(revision(page.replace(word, 'changed'))).not.toEqual(current[home])
    }
  })

  it('只验证本站规范地址，无变化不发请求', async () => {
    const read = vi.fn(async () => ({ status: 200, text: async () => page }))
    expect(await verify({}, read)).toEqual([])
    for (const suffix of ['.evil.test/', '/#/blog/', '/?q=1/', '/about']) {
      await expect(verify({ [origin + suffix]: 'bad' }, read)).rejects.toThrow('canonical')
    }
    expect(read).not.toHaveBeenCalled()
    expect(await verify(current, read)).toEqual([home])
    expect(read.mock.calls[0][1].redirect).toBe('error')
  })

  it('旧缓存和重定向无法通过上线检查', async () => {
    vi.useFakeTimers()
    try {
      for (const response of [
        { status: 302 },
        { status: 200, text: async () => page.replace('测试文本', '旧版') },
        { status: 200, text: async () => page.replace(home, article) },
      ]) {
        const check = expect(verify(current, async () => response)).rejects.toThrow('尚未匹配')
        await vi.runAllTimersAsync()
        await check
      }
    } finally { vi.useRealTimers() }
  })
})

describe('搜索通知', () => {
  it('IndexNow 先确认公开验证文件，再批量提交', async () => {
    const key = '0123456789abcdef'
    const request = vi.fn().mockResolvedValueOnce({status:200, text:async () => key + '\n'})
      .mockResolvedValueOnce({status:202})
    expect(await indexNow([home, article], key, request)).toContain('202')
    expect(request.mock.calls[0][0]).toBe(origin + '/indexnow.txt')
    const [endpoint, options] = request.mock.calls[1]
    expect(endpoint).toBe('https://api.indexnow.org/indexnow')
    expect(JSON.parse(options.body)).toEqual({ host:new URL(origin).host, key,
      keyLocation:origin + '/indexnow.txt', urlList:[home, article] })
  })

  it('没有百度密钥或没有更新时不推送', async () => {
    const request = vi.fn()
    expect(await baidu([home], '', request)).toContain('手动提交')
    await baidu([], 'placeholder', request)
    await indexNow([], 'placeholder', request)
    expect(request).not.toHaveBeenCalled()
  })

  it('百度使用平台提供的 HTTP 接口，按行推送并记录配额，区分部分接收和失败', async () => {
    const request = vi.fn(jsonResponse({success:2, remain:48}))
    expect(await baidu([home,article], 'example', request)).toContain('剩余配额 48')
    const [url, options] = request.mock.calls[0]
    expect(url.origin).toBe('http://data.zz.baidu.com')
    expect(url.search).toBe('?site=' + origin + '&token=example')
    expect(url.pathname).toBe("/urls")
    expect(url.searchParams.get("token")).toBe("example")
    expect(options.headers["Content-Type"]).toBe("text/plain")
    expect(url.searchParams.get('site')).toBe(origin)
    expect(options).toMatchObject({method:'POST', redirect:'error', body:home + '\n' + article})
    await expect(baidu([home], 'example', jsonResponse({success:0,remain:0,not_valid:[home]}))).rejects.toThrow(home)
    await expect(baidu([home], 'example', jsonResponse({},401))).rejects.toThrow('401')
    await expect(baidu([home], 'example', jsonResponse({message:'site init fail'},400))).rejects.toThrow('站点初始化失败')
    await expect(baidu([home], 'example', jsonResponse({message:'example'},400))).rejects.not.toThrow('example')
    const broken = vi.fn(async url => { throw new Error(String(url)) })
    await expect(baidu([home], 'example', broken)).rejects.not.toThrow('example')
    expect(broken).toHaveBeenCalledTimes(1)
  })
})
