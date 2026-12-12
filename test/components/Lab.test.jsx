import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from '../../src/components/study/Home.jsx'
import { worldAt, timeLabel, interventions, DAY } from '../../src/components/lab/town.js'
import {
  filterPapers,
  related,
  papers,
  byId,
  catalog,
  candidates,
  connections,
  minYear,
  maxYear,
  themes,
} from '../../src/components/lab/papers.js'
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

describe('研究图谱数据', () => {
  it('精选和候选去重，年份从首发日期提取，检索可以覆盖最新论文', () => {
    expect(byId.size).toBe(catalog.length)
    expect(papers.length).toBeGreaterThanOrEqual(33)
    expect(candidates.length).toBeGreaterThanOrEqual(300)
    expect(minYear).toBe(2020)
    expect(maxYear).toBeGreaterThanOrEqual(2026)
    expect(filterPapers('MemCtrl', 2025)).toHaveLength(0)
    expect(filterPapers('MemCtrl 2026')[0].id).toBe('2612.16892')
    expect(filterPapers('Mem0 2025')[0].name).toBe('Mem0')
    expect(filterPapers(candidates[0].id, maxYear, catalog)).toEqual([candidates[0]])
    for (const p of catalog) {
      expect(p.year).toBe(Number(p.date.slice(0, 4)))
      expect(themes[p.group]).toBeDefined()
      expect(p.url).toMatch(/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}$/)
      expect(p.author && p.title).toBeTruthy()
    }
  })
  it('真实引用保留方向，候选不混入，时间回溯不留下未来连线', () => {
    const all = connections(papers)
    expect(all.filter((e) => e.citation).length).toBeGreaterThan(0)
    for (const p of papers) {
      expect(p.work).toMatch(/^W\d+$/)
      expect(p.cited).toBeGreaterThanOrEqual(0)
      expect(p.refs.every((id) => byId.get(id)?.work && id !== p.id)).toBe(true)
    }
    const earlier = connections(filterPapers('', 2024))
    expect(earlier.every(({ from, to }) => from.year <= 2024 && to.year <= 2024)).toBe(true)
    const [a, b, c] = papers.slice(0, 3).map((p) => ({ ...p, refs: [], tags: ['示例'] }))
    b.refs = [a.id]
    expect(connections([a, b, c], a)).toEqual([
      { from: b, to: a, citation: true },
      { from: a, to: c, citation: false },
    ])
  })
})

it('文献库支持批注、收藏、跨项目查看居民记忆和返回', async () => {
  render(
    <MemoryRouter initialEntries={['/study?project=article-mcp&lab=1']}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const dialog = await screen.findByRole('dialog', { name: '智能体实验室' })
  const click = (label) => fireEvent.click(dialog.querySelector('[aria-label="' + label + '"]'))
  const slider = dialog.querySelector('[aria-label="收录截至年份"]')
  expect(slider.max).toBe(String(maxYear))
  fireEvent.change(slider, { target: { value: '2024' } })
  expect(dialog.querySelector('[aria-label="MemCtrl · 2026"]')).toBeNull()
  click('重置图谱')
  click('MemCtrl · 2026')
  click('收藏论文')
  fireEvent.change(dialog.querySelector('textarea'), { target: { value: '关于遗忘' } })
  fireEvent.click(within(dialog).getByText('到小镇观察居民记忆'))
  expect(within(dialog).getByText('消息如何传开')).toBeDefined()
  click('返回图谱')
  expect(dialog.querySelector('textarea').value).toBe('关于遗忘')
  click('返回图谱')
  click('收藏与批注')
  expect(dialog.querySelectorAll('.atlas-list button')).toHaveLength(1)
  click('重置图谱')
  click('全部文献')
  fireEvent.change(dialog.querySelector('input[type=search]'), { target: { value: candidates[0].id } })
  expect(dialog.querySelector('.atlas-list strong').textContent).toBe(candidates[0].title)
  fireEvent.click(dialog.querySelector('.atlas-list button'))
  fireEvent.click(dialog.querySelector('.lab-primary'))
  fireEvent.click(dialog.querySelector('.atlas-queue .lab-primary'))
  expect(dialog.querySelector('.review-slip strong').textContent).toBe(candidates[0].name)
}, 20000)

it('在线检索必须主动发起，失败时仍可阅读本地精选', async () => {
  const { default: Library } = await import('../../src/components/lab/Library.jsx')
  render(<Library active queue={[]} select={vi.fn()} />)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'MemGPT' } })
  expect(fetch).not.toHaveBeenCalled()
  vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'))
  fireEvent.click(screen.getByText('用 OpenAlex 在线检索'))
  expect(await screen.findByText('重试 OpenAlex')).toBeDefined()
  expect(screen.getByRole('button', { name: 'MemGPT · 2023' })).toBeDefined()
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('分享链接直达论文，继续检索候选时不出现冲突空态', async () => {
  const path = projectSearch({ project: 'article-mcp', lab: true, inspect: '2612.16892' })
  expect(projectFromSearch(path).inspect).toBe('2612.16892')
  expect(projectFromSearch(path.replace('2612.16892', 'invalid')).inspect).toBeUndefined()
  render(
    <MemoryRouter initialEntries={['/study' + path]}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const dialog = await screen.findByRole('dialog', { name: '智能体实验室' }, { timeout: 5000 })
  expect(dialog.querySelector('.research h2').textContent).toBe('MemCtrl')
  const input = dialog.querySelector('.atlas-bar input')
  expect(input.disabled).toBe(false)
  expect(dialog.querySelector('.atlas-years input').disabled).toBe(false)
  fireEvent.change(input, { target: { value: candidates[0].id } })
  expect(dialog.querySelector('.atlas-empty')).toBeNull()
  expect(dialog.querySelector('.atlas-list strong').textContent).toBe(candidates[0].title)
  expect(dialog.querySelector('.lab-side h2').textContent).toContain('全部文献')
})
it('在线结果可收藏并送审，返回后保留检索结果', async () => {
  render(
    <MemoryRouter initialEntries={['/study?project=article-mcp&lab=1']}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const dialog = await screen.findByRole('dialog', { name: '智能体实验室' }, { timeout: 5000 })
  const click = (s) => fireEvent.click(dialog.querySelector(s))
  fireEvent.change(dialog.querySelector('.atlas-bar input'), { target: { value: 'testing' } })
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({
      results: [
        { id: 'https://openalex.org/W1234567', title: 'Testing retrieval', publication_year: 2025 },
      ],
    }),
  )
  click('.atlas-remote button')
  fireEvent.click(await within(dialog).findByText(/Testing retrieval/))
  click('[aria-label="收藏论文"]')
  click('.research .lab-primary')
  click('.atlas-queue .lab-primary')
  expect(dialog.querySelector('.review-slip strong').textContent).toBe('Testing retrieval')
  click('.lab-header .back-control')
  expect(dialog.querySelector('.research h2').textContent).toBe('Testing retrieval')
  click('.lab-header .back-control')
  expect(dialog.querySelector('.atlas-remote button').textContent).toContain('Testing retrieval')
})

it('按事件追踪消息来源，回溯不显示未来消息，同类事件单独记录', async () => {
  const { transmissions } = await import('../../src/components/lab/town.js')
  const a = { kind: 'coffee', tick: 5 },
    b = { kind: 'coffee', tick: 60 }
  const world = worldAt(65, [a, b])
  expect(transmissions(worldAt(4, [a]), a)).toEqual([])
  expect(transmissions(world, a).some((m) => m.from != null)).toBe(true)
  for (const m of transmissions(world, b)) {
    expect(m.tick).toBeGreaterThanOrEqual(60)
    if (m.from != null)
      expect(transmissions(world, b).find((v) => v.to === m.from).tick).toBeLessThanOrEqual(m.tick)
  }
  expect(transmissions(world, b).length).toBeGreaterThan(0)
})

it('对比只沿真实引用查找，不会用主题补齐路径，导出包含来源和分歧', async () => {
  const { comparePapers, bibtex, report } = await import('../../src/components/lab/research.js')
  const a = byId.get('2310.08560'),
    b = byId.get('2612.16892')
  expect(comparePapers(a, b).path.map((p) => p.id)).toEqual([a.id, b.id])
  const pair = [
    { ...a, refs: [] },
    { ...b, refs: [] },
  ]
  expect(comparePapers(...pair, pair).path).toEqual([])
  const record = report(
    [a],
    { [a.id]: { note: '待读' } },
    { [a.id]: { solo: '排除', cross: '保留', evidence: '第 3 页' } },
  )
  for (const value of [a.url, '待读', '第 3 页', '两轮判断不一致']) expect(record).toContain(value)
  expect(bibtex([a])).toContain('Charles Packer and ')
  expect(bibtex([a])).toContain('eprint = {2310.08560}')
})

it('在刷新后恢复工作台和已保存的判断', async () => {
  const id = '2310.08560'
  window.localStorage.setItem(
    'gqy20:last-workspace',
    JSON.stringify({
      batch: [id],
      queue: [id],
      decisions: { [id]: { checked: true, cross: '保留', evidence: '实验记录' } },
    }),
  )
  render(
    <MemoryRouter initialEntries={['/study?project=article-mcp&lab=1&view=saved']}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const d = await screen.findByRole('dialog', { name: '智能体实验室' }, { timeout: 5000 })
  expect(d.querySelector('.lab-side h2').textContent).toContain('研究工作台')
  fireEvent.click(d.querySelector('.research-desk button'))
  fireEvent.click(d.querySelector('.review-slip'))
  expect(d.querySelector('.review-reason textarea').value).toBe('实验记录')
})

it('从图谱进入工作台可按复核依据查找未收藏的记录，私人检索不提供外部查询', async () => {
  const id = '2310.08560'
  window.localStorage.setItem(
    'gqy20:last-workspace',
    JSON.stringify({
      queue: [],
      batch: [id],
      decisions: { [id]: { checked: true, evidence: '与长期记忆相关', cross: '保留' } },
    }),
  )
  render(
    <MemoryRouter initialEntries={['/study?project=article-mcp&lab=1']}>
      <Home page="study" />
    </MemoryRouter>,
  )
  const d = await screen.findByRole('dialog', { name: '智能体实验室' }, { timeout: 5000 })
  fireEvent.click(d.querySelector('[aria-label="收藏与批注"]'))
  fireEvent.click(within(d.querySelector('.workspace-filter')).getByText('已审'))
  fireEvent.change(d.querySelector('.atlas-bar input'), { target: { value: '与长期记忆相关' } })
  expect(d.querySelector('.atlas-list strong').textContent).toContain('MemGPT')
  expect(d.querySelector('.atlas-remote')).toBeNull()
})
