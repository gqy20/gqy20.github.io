import { MemoryRouter } from "react-router-dom"
import { turnPage } from '../../src/components/study/turnPage.js'
import { shelfBooks } from '../../src/components/study/Collection.jsx'
import Drawer, { getStamps } from '../../src/components/study/Drawer.jsx'
import { simulate } from '../../src/components/study/Experiment.jsx'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { growPlant } from '../../src/components/study/Garden.jsx'
import { findContent } from '../../src/utils/findContent.js'
import { savedProgress, saveVisit } from '../../src/components/study/visits.js'
import SiteSearch, { SearchButton, searchLayout } from '../../src/components/ui/SiteSearch.jsx'

beforeEach(() => {
  window.localStorage.clear()
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal) proto.showModal = function () { this.open = true }
  if (!proto.close) proto.close = function () { this.open = false }
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('每个本地日期只长一次，月底换日和花开满后仍能浇水', () => {
  const first = growPlant({ level: 0 }, new Date(2026,11,31,7))
  const same = growPlant(first, new Date(2026,11,31,23))
  expect(first.level).toBe(1)
  expect(same).toBe(first)
  expect(growPlant(first, new Date(2027,0,1,0)).level).toBe(2)
  expect(growPlant({ level:5 }).level).toBe(5)
})

it('搜索优先进入项目介绍，支持多个关键词与课程直达', () => {
  const projects = [{name:'IssueLab'}, {name:'note-cli', language:'Go', description:'笔记导出'}]
  expect(findContent('issuelab', projects)[0].path).toBe('/projects/IssueLab')
  expect(findContent('go 笔记', projects)[0].path).toContain('/projects/note-cli')
  expect(findContent('rebase').some(r => r.path === '/courses/git?episode=07')).toBe(true)
  expect(findContent('未收录的词语')).toHaveLength(0)
})

it('阅读进度只恢复对应的文章，忽略损坏的坐标', () => {
  saveVisit('reading', JSON.stringify({ slug:'one', index:5, fraction:.4, percent:45 }))
  expect(savedProgress('one').percent).toBe(45)
  expect(savedProgress('two')).toBeNull()
  saveVisit('reading', JSON.stringify({ slug:'one', index:-1, fraction:4, percent:45 }))
  expect(savedProgress('one')).toBeNull()
})

it('短列表居中，长列表上移，超出上限后输入框位置保持稳定', () => {
  const center = searchLayout(900, 72, 60)
  expect(center.top + 36).toBe(450)
  expect(searchLayout(900, 72, 120).top).toBe(center.top)
  const medium = searchLayout(900, 72, 250)
  const many = searchLayout(900, 72, 800)
  expect(medium.top).toBeLessThan(center.top)
  expect(many.top).toBeLessThan(medium.top)
  expect(searchLayout(900, 72, 3000)).toEqual(many)
  for (const height of [210, 320, 390, 667, 844]) {
    const {top, space} = searchLayout(height, 60, 900)
    expect(top).toBeGreaterThan(0)
    expect(top + 60 + space).toBeLessThan(height)
  }
})

it('快捷键打开搜索，Escape 返回到原页', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ allProjects: [] })))
  render(<MemoryRouter><SearchButton /><SiteSearch /></MemoryRouter>)
  fireEvent.keyDown(window, { key:'k', metaKey:true })
  const input = await screen.findByRole('combobox')
  fireEvent.change(input, { target:{ value:'TrumanWorld' } })
  expect(screen.getAllByRole('option')[0].getAttribute('href')).toBe('/#/projects/TrumanWorld')
  fireEvent.keyDown(input, { key:'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('书架随文章增减，不展示草稿，并保留末端书签', () => {
  const posts = Array.from({ length:12 }, (_, i) => ({ slug:String(i), published:i !== 0 }))
  const books = shelfBooks(posts, '11')
  expect(books).toHaveLength(10)
  expect(books[0].slug).toBe('1')
  expect(books.at(-1).slug).toBe('11')
})

it('四张卡片按时段收藏，重复打开不覆盖原日期', () => {
  const scene = { scene:'night', setMode:vi.fn() }
  const close = vi.fn()
  const view = render(<Drawer ambience={scene} close={close} />)
  fireEvent.click(screen.getByRole('button', { name:'盖章收藏' }))
  expect(screen.getByText('已收藏 1 / 4')).toBeDefined()
  const date = getStamps().night
  expect(date).toMatch(/^\d{4}\.\d{2}\.\d{2}$/)
  view.unmount()
  render(<Drawer ambience={scene} close={close} />)
  expect(screen.queryByText('盖章收藏')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name:'晨光' }))
  fireEvent.click(screen.getByText('去看晨光'))
  expect(scene.setMode).toHaveBeenCalledWith('day')
  expect(close).toHaveBeenCalledOnce()
  expect(getStamps()).toEqual({night:date})
})

it('空白、损坏和未知时段的收藏不影响打开抽屉', () => {
  saveVisit('stamps', '{"night":"yesterday","evil":"2026.12.01"}')
  expect(getStamps()).toEqual({})
  saveVisit('stamps', '{')
  expect(getStamps()).toEqual({})
})

it('传播按接收人去重，文献按标识符合并，讨论选项邀请角色而非预定裁决', () => {
  expect([0,1,2,3].map(mask => simulate('trumanworld',mask).count)).toEqual([0,3,4,6])
  expect([0,1,2,3].map(mask => simulate('article-mcp',mask).count)).toEqual([0,4,3,5])
  expect(simulate('issuelab',0).result).toBe('选择评审角色')
  expect(simulate('issuelab',2).result).toBe('1 位评审参与')
  expect(simulate('issuelab',3).result).toBe('2 位评审参与')
})

it('慢转场在上限内释放，仍执行一次导航', async () => {
  vi.useFakeTimers()
  const original = document.startViewTransition
  const skipTransition = vi.fn()
  const go = vi.fn()
  document.startViewTransition = change => ({
    skipTransition, ready: Promise.resolve(), finished: Promise.resolve().then(change),
  })
  try {
    turnPage('out', go)
    await Promise.resolve()
    expect(go).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(550)
    expect(skipTransition).toHaveBeenCalledTimes(1)
    expect(document.documentElement.dataset.turn).toBeUndefined()
  } finally {
    document.startViewTransition = original
    vi.useRealTimers()
  }
})
