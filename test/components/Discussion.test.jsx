import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import Discussion from '../../src/components/lab/Discussion.jsx'

const tick = (ms = 11000) => act(() => vi.advanceTimersByTime(ms))
const view = (visible = true) => (
  <Discussion number={61} visible={visible} choose={vi.fn()} back={vi.fn()} browse={vi.fn()} />
)
const selected = () => document.querySelector('.issue-voices button[aria-pressed=true]')?.textContent
const button = (name) => screen.getByRole('button', { name })
const media = (matches) => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })

beforeEach(() => {
  window.sessionStorage.clear()
  vi.useFakeTimers()
  vi.spyOn(window, 'matchMedia').mockReturnValue(media(false))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('证据直接可读，选择对照发言会暂停播放', () => {
  render(view())
  expect(document.querySelector('.voice-evidence p').textContent).toBeTruthy()
  expect(document.querySelector('details')).toBeNull()
  fireEvent.click(button(/对照批判评审/))
  expect(selected()).toBe('批判评审')
  expect(button('继续讨论')).toBeDefined()
})

it('自动串起四条评论，停在小结；引用分歧生成草稿，不自动提交', () => {
  render(view())
  expect(selected()).toBe('主持人')
  for (const role of ['正向评审', '批判评审', '数字分身']) {
    tick()
    expect(selected()).toBe(role)
  }
  tick()
  expect(button('重播讨论')).toBeDefined()
  tick()
  expect(selected()).toBeUndefined()
  fireEvent.click(button('引用分歧并追问'))
  const draft = document.querySelector('.issue-draft pre').textContent
  expect(draft).toContain('@reviewer_a @reviewer_b @gqy22')
  expect(draft).toContain('#issuecomment-3863855231')
  fireEvent.click(button('重播讨论'))
  expect(selected()).toBe('主持人')
  expect(button('暂停讨论')).toBeDefined()
})

it('后台停止计时，恢复后接续原进度；选择发言、引用或写草稿时暂停', () => {
  const { rerender } = render(view())
  tick(3000)
  rerender(view(false))
  tick()
  expect(selected()).toBe('主持人')
  rerender(view())
  tick(2500)
  expect(selected()).toBe('正向评审')
  fireEvent.click(button(/批判评审 ·/))
  tick()
  expect(selected()).toBe('批判评审')
  fireEvent.click(button('继续讨论'))
  fireEvent.click(button('引用观点'))
  tick()
  expect(selected()).toBe('批判评审')
  fireEvent.click(button('继续讨论'))
  fireEvent.click(button(/协作草稿/))
  fireEvent.change(screen.getByLabelText('追问'), { target: { value: '怎么计算路由成本？' } })
  tick()
  expect(selected()).toBe('批判评审')
  expect(screen.getByLabelText('追问').value).toBe('怎么计算路由成本？')
})

it('减少动态效果时由用户主动开始，支持倍速和暂停', () => {
  window.matchMedia.mockReturnValue(media(true))
  render(view())
  tick()
  expect(selected()).toBe('正向评审')
  fireEvent.click(button('讨论速度 1 倍'))
  fireEvent.click(button('讨论速度 1.5 倍'))
  fireEvent.click(button('继续讨论'))
  tick(5000)
  expect(selected()).toBe('批判评审')
  fireEvent.click(button('暂停讨论'))
  tick()
  expect(selected()).toBe('批判评审')
})
