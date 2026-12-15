import { expect, it, vi } from 'vitest'
import { drain } from '../scripts/search-queue.mjs'
import { origin } from '../scripts/search-revisions.mjs'

const today = '2026-12-15'
const home = origin + '/'
const digest = 'a'.repeat(64)
const urls = [home, ...Array.from({length:24}, (_,i) => home+'projects/'+i+'/')]
const pages = Object.fromEntries(urls.map(url => [url,digest]))
const initial = () => ({indexnow:{seen:{}},baidu:{seen:{}}})
const mock = () => ({
  verify:vi.fn(), report:vi.fn(),
  indexnow:vi.fn(async () => ({stats:'ok'})),
  baidu:vi.fn(async batch => ({stats:'ok',remain:10-batch.length})),
})

it('25 条分三天处理，重复部署不重复通知，已删除网址出队', async () => {
  const state = initial(), services = mock()
  await drain(state,pages,today,services)
  expect(state.baidu.queue).toEqual(urls.slice(10))
  expect(services.report).toHaveBeenCalledWith('百度 · 2026-12-15 · 当日可用配额 0 条')
  await drain(state,pages,today,services)
  expect(services.baidu).toHaveBeenCalledOnce()
  expect(services.indexnow).toHaveBeenCalledOnce()
  const updated = {...pages,[home]:'b'.repeat(64)}
  delete updated[urls.at(-1)]
  await drain(state,updated,'2026-12-16',services)
  expect(services.baidu.mock.calls[1][0]).toEqual(urls.slice(10,20))
  await drain(state,updated,'2026-12-17',services)
  expect(services.baidu.mock.calls[2][0]).toEqual([...urls.slice(20,-1),home])
  expect(state.baidu.seen).toEqual(updated)
  expect(services.indexnow).toHaveBeenLastCalledWith([home])
})

it('配额耗尽留队，下一天只记录有明确回执的条目', async () => {
  const state = initial(), services = mock()
  services.baidu.mockRejectedValueOnce(new Error('limit',{cause:'quota'}))
  await drain(state,pages,today,services)
  expect(state.baidu.remaining).toBe(0)
  expect(state.baidu.queue).toHaveLength(25)
  services.baidu.mockResolvedValueOnce({stats:'9',rejected:[home],remain:1})
  await expect(drain(state,pages,'2026-12-16',services)).rejects.toThrow('拒收')
  expect(state.baidu.queue).toEqual([home,...urls.slice(10)])
  expect(state.baidu.remaining).toBe(1)
})

it('超时后隔离批次，另一平台仍可推送，人工确认后再处理后续条目', async () => {
  const state = initial(), services = mock()
  services.indexnow.mockRejectedValueOnce(new Error('timeout',{cause:'unknown'}))
  await expect(drain(state,pages,today,services)).rejects.toThrow('timeout')
  expect(state.indexnow.hold).toEqual(pages)
  await expect(drain(state,pages,today,services)).rejects.toThrow('待确认')
  expect(services.baidu).toHaveBeenCalledOnce()
  await drain(state,pages,today,{...services,engine:'indexnow',resolve:'accepted'})
  expect(state.indexnow.seen).toEqual(pages)
  expect(services.indexnow).toHaveBeenCalledOnce()
})

it('未验证通过的链接不发送，也不覆盖历史', async () => {
  const state = initial(), services = mock()
  services.verify.mockRejectedValue(Error('stale'))
  await expect(drain(state,pages,today,services)).rejects.toThrow('stale')
  expect(services.baidu).not.toHaveBeenCalled()
  expect(services.indexnow).not.toHaveBeenCalled()
  expect(state.baidu.queue).toEqual(urls)
  await expect(drain(state,{...pages,'https://other.test/':digest},today,services)).rejects.toThrow('canonical')
})
