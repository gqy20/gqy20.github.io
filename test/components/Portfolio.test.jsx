import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GameReel from '../../src/components/portfolio/GameReel.jsx'
import { DecisionLab, Harness } from '../../src/components/portfolio/TownStudy.jsx'
import { chapterAt, demos, startTime } from '../../src/data/gameEvidence.js'
import { findContent } from '../../src/utils/findContent.js'
import { portfolioPages, fakePage, townPage, oldDestination, harnessPath } from '../../src/data/portfolio.js'
import { contextFor, pageDirectory } from '../../src/components/study/studio/pageContext.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
const button = (name) => screen.getByRole('button', { name, exact: true })
function open(search = '') {
  render(
    <MemoryRouter initialEntries={[fakePage.path + search]}>
      <GameReel entry={fakePage} />
    </MemoryRouter>,
  )
  const video = document.querySelector('video')
  vi.spyOn(video, 'play').mockResolvedValue()
  vi.spyOn(video, 'pause').mockImplementation(() => {})
  video.parentElement.parentElement.scrollIntoView = vi.fn()
  return video
}
it('实录按照时间戳切换解说', () => {
  for (const { chapters, duration } of Object.values(demos)) {
    expect(chapters[0][0]).toBe(0)
    chapters.forEach(([time], index) => {
      expect(time).toBeLessThan(duration)
      expect(chapterAt(chapters, time)).toBe(index)
      if (index) expect(chapterAt(chapters, time - 0.01)).toBe(index - 1)
    })
  }
})
it('时间线直接播放所选章节，可切换原速和两倍速', () => {
  const video = open()
  fireEvent.click(button('按原速看'))
  expect(video.playbackRate).toBe(0.5)
  fireEvent.click(button('切回 2 倍速'))
  expect(video.playbackRate).toBe(1)
  fireEvent.click(button('00:22 检索线索'))
  expect(video.currentTime).toBe(22)
  expect(video.play).toHaveBeenCalledOnce()
  video.currentTime = 36.12
  fireEvent.timeUpdate(video)
  expect(video.currentTime).toBe(36.12)
  expect(button('00:22 检索线索').getAttribute('aria-current')).toBe('step')
  video.currentTime = 39.1
  fireEvent.timeUpdate(video)
  expect(button('00:39 签收渡印').getAttribute('aria-current')).toBe('step')
})
it('历史时间点仍可定格，录像后直接展示盲玩结果和性能实测', () => {
  const pause = vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const video = open('?t=36')
  expect(video.currentTime).toBe(36)
  expect(pause).toHaveBeenCalled()
  expect(screen.queryByText(/旧提示|回看这 5 秒|对照反馈/)).toBeNull()
  expect(document.querySelector('#reel').nextElementSibling.id).toBe('feedback')
  expect(screen.getByRole('heading', { name: '两次独立盲玩' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: '多窗口性能优化' })).toBeTruthy()
})
it('详情链接沿用已选供电条件，异常参数回退到持续不可用', () => {
  for (const [power, label] of [
    ['brief', '短暂不可用'],
    ['normal', '原址可用'],
    ['invalid', '持续不可用'],
  ]) {
    const { unmount } = render(
      <MemoryRouter initialEntries={[townPage.path + '?power=' + power + '#stages']}>
        <DecisionLab />
      </MemoryRouter>,
    )
    expect(button(label).getAttribute('aria-pressed')).toBe('true')
    unmount()
  }
})
it('时间点链接仅接受片长内的秒数，兼容旧链接', () => {
  for (const invalid of ['-1', 'Infinity', 'NaN', '52', '800']) expect(startTime('?t=' + invalid, 52)).toBe(0)
  expect(startTime('?t=36.2', 52)).toBe(36.2)
  expect(oldDestination('/portfolio/ai-games/', '?demo=fakeos')).toBe(fakePage.path)
  expect(oldDestination('/portfolio/ai-games/', '')).toBe(townPage.path)
  expect(oldDestination('/portfolio/agent-engineering/', '')).toBe(harnessPath)
})
it('切换供电条件保留会面阶段，允许回放共同起点', () => {
  render(
    <MemoryRouter>
      <DecisionLab />
    </MemoryRouter>,
  )
  expect(button('条件变化').getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(button('会面'))
  for (const [name, time, place] of [
    ['持续不可用', '06:25', '咖啡馆'],
    ['短暂不可用', '06:20', '广场'],
    ['原址可用', '06:15', '广场'],
  ]) {
    fireEvent.click(button(name))
    expect(screen.getByRole('heading', { name: time + ' · ' + place })).toBeTruthy()
  }
  fireEvent.click(button('从头回放'))
  expect(button('上一步').disabled).toBe(true)
  fireEvent.click(button('下一步'))
  expect(button('条件变化').getAttribute('aria-pressed')).toBe('true')
})
it('区分观察记录与未记录的感知过程', () => {
  render(<Harness />)
  expect(screen.getByText(/没有记录每位居民/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /04\s*确认/ }))
  expect(screen.getByText(/第 146 步/)).toBeTruthy()
})
it('搜索、站内终端和规范路径能到达同一作品', () => {
  expect(findContent('fakeOS')[0].publicPath).toBe(fakePage.path)
  for (const { path, title } of portfolioPages) {
    expect(contextFor(pageDirectory({ pathname: path, search: '' })).title).toBe(title)
    expect(findContent(title).some((p) => p.publicPath === path)).toBe(true)
  }
})
