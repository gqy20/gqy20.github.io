import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ChapterIndex } from '../../src/components/ui/FoldMenu.jsx'
import GitCourse from '../../src/components/GitCourse.jsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('目录保持当前章标记，选中后收起，关闭时面板不可交互', () => {
  const select = vi.fn()
  const items = [{ id: 'a', text: '简介' }, { id: 'b', text: '使用' }]
  render(<ChapterIndex id="contents" items={items} activeId="b" onSelect={select} />)
  const toggle = screen.getByRole('button', { name: '目录 · 使用' })
  const panel = document.getElementById(toggle.getAttribute('aria-controls'))
  expect(panel.hasAttribute('inert')).toBe(true)
  fireEvent.click(toggle)
  expect(panel.querySelector('[aria-current]').textContent).toBe('使用')
  fireEvent.click(screen.getByRole('button', { name: '简介' }))
  expect(select).toHaveBeenCalledWith('a')
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(toggle)
})

it('课程播放器原位开关，重试仅重载当前播放器，关闭后焦点保留', () => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
  render(<MemoryRouter><GitCourse /></MemoryRouter>)
  const toggle = screen.getByRole('button', { name: '在此播放第 01 集' })
  fireEvent.click(screen.getByRole('button', { name: /播放第 01 集：/ }))
  expect(document.activeElement).toBe(toggle)
  const frame = document.querySelector('iframe')
  expect(frame).toBeTruthy()
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: '重新加载播放器' }))
  expect(document.querySelector('iframe')).not.toBe(frame)
  fireEvent.keyDown(toggle, { key: 'Escape' })
  expect(document.querySelector('iframe')).toBeNull()
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(toggle)
})
