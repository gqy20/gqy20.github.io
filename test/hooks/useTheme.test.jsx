import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useTheme } from '../../src/hooks/useTheme.js'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  vi.restoreAllMocks()
})

it('未选择主题时使用系统配色', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches:true, addEventListener:vi.fn(), removeEventListener:vi.fn() })
  const { result } = renderHook(useTheme)
  expect(result.current.theme).toBe('light')
  expect(document.documentElement.dataset.theme).toBe('light')
})

it('从首页使用的主题设置恢复并保存切换结果', () => {
  window.localStorage.setItem('gqy20-theme', 'dark')
  const { result } = renderHook(useTheme)
  expect(result.current.isDark).toBe(true)
  act(() => result.current.toggleTheme())
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(window.localStorage.getItem('gqy20-theme')).toBe('light')
  act(() => result.current.toggleTheme())
  expect(window.localStorage.getItem('gqy20-theme')).toBe('dark')
})
