import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RoomBar from '../../src/components/study/RoomBar.jsx'
import PageHeader from '../../src/components/PageHeader.jsx'
import ToolHints from '../../src/components/ToolHint.jsx'
import { ThemePlacement } from '../../src/components/ThemeToggle.jsx'

afterEach(cleanup)

function renderBar() {
  const setMode = vi.fn(),
    preview = vi.fn(),
    exit = vi.fn()
  const { container } = render(
    <RoomBar
      ambience={{ scene: 'day', mode: 'auto', setMode }}
      preview={preview}
      meter={{ current: null }}
      exit={exit}
      ready
    />,
  )
  return { setMode, preview, exit, arc: container.querySelector('.inline-arc input') }
}

it('图纸链接保留原生地址和点击返回行为', () => {
  const { exit } = renderBar()
  const link = screen.getByRole('link', { name: '图纸首页' })
  expect(link.getAttribute('href')).toBe('#/')
  expect(link.textContent).toBe('')
  expect(link.querySelector('.plan-peek img')).toBeTruthy()
  fireEvent.click(link)
  expect(exit).toHaveBeenCalledTimes(1)
})

it('时段拖动先预览，松开再提交，取消不覆盖时段', () => {
  const { arc, setMode, preview } = renderBar()
  function down() {
    const event = new window.MouseEvent('pointerdown', { button: 0, bubbles: true })
    fireEvent(arc, event)
  }
  down()
  fireEvent.change(arc, { target: { value: '1' } })
  expect(preview).toHaveBeenLastCalledWith('noon')
  expect(setMode).not.toHaveBeenCalled()
  fireEvent.pointerCancel(arc)
  expect(preview).toHaveBeenLastCalledWith(null)
  expect(setMode).not.toHaveBeenCalled()
  down()
  fireEvent.change(arc, { target: { value: '2' } })
  fireEvent.pointerUp(arc)
  expect(setMode).toHaveBeenCalledWith('dusk')
  fireEvent.change(arc, { target: { value: '3' } })
  expect(setMode).toHaveBeenLastCalledWith('night')
})

it('内容页保留栏目和首页入口，不额外显示来源按钮', () => {
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/courses/git', state: { sourcePanel: 'course', sourcePath: '/study' } }]}
    >
      <PageHeader />
    </MemoryRouter>,
  )
  expect(screen.queryByRole('link', { name: '返回笔记本' })).toBeNull()
  expect(screen.getByRole('link', { name: '返回首页' }).getAttribute('href')).toBe('#/')
  expect(screen.getByRole('link', { name: '课程' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('button', { name: '全站搜索' })).toBeTruthy()
})

it('主题独立于快捷操作，切换页面后只保留一个开关', () => {
  const { container, rerender } = render(
    <ThemePlacement>
      <MemoryRouter><PageHeader open={vi.fn()} /></MemoryRouter>
    </ThemePlacement>,
  )
  const tools = screen.getByRole('group', { name: '快捷操作' })
  expect(tools.querySelectorAll('[data-tip]')).toHaveLength(3)
  expect(tools.querySelector('[title]')).toBeNull()
  const toggle = screen.getByRole('button', { name: /切换到.*主题/ })
  expect(container.querySelector('.masthead-appearance').contains(toggle)).toBe(true)
  const previous = toggle.getAttribute('aria-label')
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-label')).not.toBe(previous)
  rerender(<ThemePlacement><main /></ThemePlacement>)
  expect(screen.getByRole('button', { name: /切换到.*主题/ }).getAttribute('aria-label')).not.toBe(previous)
})

it('悬浮先等待，相邻工具复用提示，Esc 优先收起提示', () => {
  vi.useFakeTimers()
  const leave = vi.fn()
  document.addEventListener('keydown', leave)
  try {
    const { container } = render(<>
      <ToolHints />
      <button data-tip="打开台灯">灯</button>
      <button data-tip="搜索" data-key="Ctrl K">查</button>
      <div className="st-terminal"><textarea aria-label="终端命令" /></div>
    </>)
    const [lamp, search] = container.querySelectorAll('button')
    const hint = container.querySelector('.tool-hint')
    for (const control of [lamp, search]) {
      control.getBoundingClientRect = () => ({ left:80, top:5, bottom:49, width:44, height:44 })
    }
    fireEvent.pointerOver(lamp)
    vi.advanceTimersByTime(290)
    expect(hint.hasAttribute('data-visible')).toBe(false)
    vi.advanceTimersByTime(10)
    expect(hint.textContent).toBe('打开台灯')
    fireEvent.pointerOut(lamp)
    fireEvent.pointerOver(search)
    expect(hint.textContent).toBe('搜索Ctrl K')
    expect(hint.hasAttribute('data-visible')).toBe(true)
    fireEvent.keyDown(document, { key:'Escape' })
    expect(hint.hasAttribute('data-visible')).toBe(false)
    expect(leave).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key:'Escape' })
    expect(leave).toHaveBeenCalledTimes(1)
    const field = container.querySelector("textarea")
    fireEvent.pointerOver(lamp)
    vi.advanceTimersByTime(310)
    fireEvent.focusIn(field)
    expect(hint.hasAttribute("data-visible")).toBe(false)
    fireEvent.pointerOver(search)
    vi.advanceTimersByTime(310)
    fireEvent.keyDown(field, { key:"Escape" })
    expect(leave).toHaveBeenCalledTimes(2)
  } finally {
    document.removeEventListener('keydown', leave)
    vi.useRealTimers()
  }
})

it('详情页只保留品牌和栏目入口，当前栏目保留目录筛选地址', () => {
  const {container} = render(
    <MemoryRouter initialEntries={[{pathname:'/projects/cc_plugins',
      state:{sourcePanel:'catalog',sourcePath:'/projects?view=all&sort=stars'}}]}>
      <PageHeader />
    </MemoryRouter>,
  )
  expect(container.querySelector('.masthead-origin').childElementCount).toBe(1)
  const tab = screen.getByRole('link', {name:'项目'})
  expect(tab.getAttribute('href')).toBe('/projects/?view=all&sort=stars')
  expect(tab.getAttribute('data-tip')).toBe('返回项目目录')
})
