import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'

const script = readFileSync('public/visits.js', 'utf8')
function tracker(hostname = 'home.gqy20.top', doNotTrack = '0') {
  const window = { location: { hostname, pathname:'/', hash:'' }, navigator: { doNotTrack },
    document: { referrer:'https://example.org/?private=true', title:'Page' }, addEventListener:vi.fn() }
  runInNewContext(script, { ...window, window })
  return window
}

it('counts public routes without search values or duplicate filters', () => {
  const w = tracker()
  const visit = () => w.homePageview('event', {url:'/?q=private'})
  expect(visit()).toMatchObject({url:'/',referrer:'https://example.org/'})
  w.location.hash = '#/blog?type=tutorial'
  expect(visit()).toMatchObject({url:'/blog/',referrer:'/'})
  w.location.hash = '#/blog?type=survey'
  expect(visit()).toBeUndefined()
  w.location.hash = '#/projects/IssueLab?view=all'
  expect(visit()).toMatchObject({url:'/projects/issuelab/',referrer:'/blog/'})
  w.location.pathname = '/blog/note/'
  w.location.hash = '#part-1'
  expect(visit().url).toBe('/blog/note/')
  w.location.pathname = '/home-insights/'
  expect(visit()).toBeUndefined()
})

it('skips local previews and Do Not Track', () => {
  expect(tracker('localhost').homePageview).toBeUndefined()
  expect(tracker(undefined,'1').homePageview).toBeUndefined()
})

it('英文哈希与独立页面合并访问，隐藏搜索和实验参数', () => {
  const w = tracker()
  const visit = () => w.homePageview('event', { url: '/en/?q=private' })
  w.location.pathname = '/en/'
  w.location.hash = '#/projects/IssueLab?view=all&q=private'
  expect(visit().url).toBe('/en/projects/issuelab/')
  w.location.pathname = '/en/projects/issuelab/'
  w.location.hash = ''
  expect(visit()).toBeUndefined()
  w.location.pathname = '/en/'
  w.location.hash = '#/study?project=issuelab&lab=1'
  expect(visit().url).toBe('/en/study/')
})
