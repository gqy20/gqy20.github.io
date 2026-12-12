import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from '../../src/components/study/Home.jsx'
import { worldAt, timeLabel, interventions, DAY } from '../../src/components/lab/town.js'
import { filterPapers, related, papers } from '../../src/components/lab/papers.js'
import { projectFromSearch, projectSearch } from '../../src/components/study/links.js'

describe('小镇时间线', () => {
  it('时间回溯不泄漏未来事件，同一输入得到同一条时间线', () => {
    const events = [
      { kind: 'closed', tick: 8 },
      { kind: 'music', tick: 30 },
    ]
    expect(worldAt(7, events)).toEqual(worldAt(7))
    const before = worldAt(21, events)
    worldAt(DAY, events)
    expect(worldAt(21, events)).toEqual(before)
    expect(before.people.some((p) => p.memory.some((m) => m.text.includes('闭馆')))).toBe(true)
    expect(before.people.every((p) => p.memory.every((m) => m.tick <= 21))).toBe(true)
    expect(timeLabel(DAY)).toBe('19:00')
  })
  it('四种干预都能影响路线或相遇，同时保留成对关系', () => {
    const base = worldAt(32)
    for (const kind of Object.keys(interventions)) {
      const world = worldAt(32, [{ kind, tick: 8 }])
      expect(world.meetings).not.toBe(base.meetings)
      for (const p of world.people) {
        for (const id of p.friends) expect(world.people[id].friends.has(p.id)).toBe(true)
      }
    }
  })
  it('走路沿街道，五分钟最多移动半格', () => {
    const events = [
      { kind: 'coffee', tick: 7 },
      { kind: 'rain', tick: 19 },
    ]
    let last = worldAt(0, events)
    for (let t = 1; t < 55; t++) {
      const frame = worldAt(t, events)
      for (const p of frame.people) {
        const prev = last.people[p.id]
        expect(Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y)).toBeLessThanOrEqual(0.5)
        expect(p.x % 2 === 0 || p.y % 2 === 0).toBe(true)
      }
      last = frame
    }
  })
})

it('图谱按共同主题连接，按作者、主题和年份筛选', () => {
  expect(filterPapers('agent memory', 2023).map((p) => p.name)).toContain('MemGPT')
  expect(filterPapers('Packer', 2022)).toHaveLength(0)
  expect(filterPapers('反思', 2024)[0].name).toBe('Generative Agents')
  expect(related(papers[0], papers[1])).toEqual(['记忆'])
  expect(projectFromSearch(projectSearch({ project: 'article-mcp', lab: true }))).toMatchObject({
    lab: true,
    depth: 0,
  })
})

beforeEach(() => {
  window.sessionStorage.clear()
  window.localStorage.clear()
  vi.stubGlobal(
    'Image',
    class {
      decode() {
        return Promise.resolve()
      }
    },
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ allProjects: [] })),
  )
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(window.HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal)
    proto.showModal = function () {
      this.open = true
    }
  if (!proto.close)
    proto.close = function () {
      this.open = false
    }
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('从图谱送审，复核后逐层返回，保留原论文和实验票根', async () => {
  render(
    <MemoryRouter initialEntries={['/study?project=article-mcp&lab=1']}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const dialog = await screen.findByRole('dialog', { name: '智能体实验室' }, { timeout: 5000 })
  const click = (name) => fireEvent.click(within(dialog).getByRole('button', { name }))
  click(/MemGPT/)
  click('加入复核')
  click(/送到 IssueLab/)
  click(/MemGPT/)
  expect(within(dialog).getByRole('button', { name: '保留' }).disabled).toBe(true)
  click('核对记录')
  click('保留')
  expect(JSON.parse(window.localStorage.getItem('gqy20:last-experiment')).text).toContain('保留 1')
  click('返回工作台')
  click('返回图谱')
  expect(within(dialog).getByRole('heading', { name: 'MemGPT' })).toBeDefined()
  click('返回图谱')
  click('返回项目')
  expect(screen.getByText('一句提问怎样变成一份文献清单？')).toBeDefined()
}, 20000)
