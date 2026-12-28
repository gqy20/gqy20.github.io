import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Projects from '../../src/components/Projects.jsx'
import data from '../../src/data/projects.json'
import { getPortfolioTrack } from '../../src/utils/portfolioProjects.js'

vi.mock('../../src/hooks/useProjectsData.js', () => ({ useProjectsData: () => ({ data }) }))

beforeEach(() => vi.stubGlobal('scrollTo', vi.fn()))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function mount(path = '/projects?view=all') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Projects />
    </MemoryRouter>,
  )
}
const label = p => p.name === 'TrumanWorld' ? 'Truman World' : p.name
const rows = () => [...document.querySelectorAll('.directory-project-name')].map((a) => a.textContent)
const button = (name) => screen.getByRole('button', { name })
const search = () => screen.getByRole('searchbox', { name: '搜索项目' })

it('目录完整呈现，每个项目均可直接打开，分类不再限制条目数', () => {
  mount()
  const all = data.allProjects
  expect(new Set(rows())).toEqual(new Set(all.map(label)))
  expect(rows().length).toBe(all.length)
  expect(document.querySelector('.directory-more')).toBeNull()
  const agents = all.filter((p) => getPortfolioTrack(p).id === 'agent-systems')
  fireEvent.click(button(/^智能体系统/))
  expect(new Set(rows())).toEqual(new Set(agents.map(label)))
  expect(rows()).toHaveLength(agents.length)
})

it('全局排序可切换，选择后焦点回到排序按钮', () => {
  mount()
  const trigger = button('项目排序方式')
  fireEvent.click(trigger)
  fireEvent.click(button('Stars'))
  expect(rows()).toEqual([...data.allProjects].sort((a, b) => b.stars - a.stars).map(label))
  expect(document.activeElement).toBe(trigger)
  fireEvent.click(trigger)
  fireEvent.click(button('A–Z'))
  expect(rows()).toEqual([...data.allProjects].sort((a, b) => a.name.localeCompare(b.name)).map(label))
})

it('预设搜索能被清除，空结果可以复位', () => {
  mount('/projects?q=cc_plugins')
  expect(rows()).toContain('cc_plugins')
  fireEvent.keyDown(search(), { key: 'Escape' })
  expect(screen.queryByRole('searchbox')).toBeNull()
  fireEvent.click(button('全部项目'))
  fireEvent.click(button('搜索项目'))
  fireEvent.change(search(), { target: { value: 'no-match-123456' } })
  expect(rows()).toHaveLength(0)
  fireEvent.click(button('重置筛选'))
  expect(rows()).toHaveLength(data.allProjects.length)
})

it('从目录切换到精选再返回时保留分类和关键词', async () => {
  mount()
  fireEvent.click(button(/^智能体系统/))
  fireEvent.click(button('搜索项目'))
  fireEvent.change(search(), { target: { value: 'TrumanWorld' } })
  fireEvent.click(button('精选'))
  const picks = await screen.findByRole('navigation', { name: '切换精选项目' }, { timeout: 9000 })
  expect(within(picks).getAllByRole('button')).toHaveLength(4)
  fireEvent.keyDown(picks.firstElementChild, { key: 'End' })
  expect(within(picks).getByRole('button', { name: 'BitCat' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(button('全部项目'))
  expect(search().value).toBe('TrumanWorld')
  expect(button(/^智能体系统/).getAttribute('aria-pressed')).toBe('true')
  expect(rows()).toEqual(['Truman World'])
  fireEvent.change(search(), {target:{value:'Truman World'}})
  expect(rows()).toEqual(['Truman World'])
})
