import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GameReel from '../../src/components/portfolio/GameReel.jsx'
import { DecisionLab } from '../../src/components/portfolio/TownStudy.jsx'
import { chapterAt, demos, startTime, paths, trailerCaptions } from '../../src/data/gameEvidence.js'
import { findContent } from '../../src/utils/findContent.js'
import { portfolioPages, fakePage, townPage } from '../../src/data/portfolio.js'
import { contextFor, pageDirectory } from '../../src/components/study/studio/pageContext.js'

import { framesFor, sceneAt } from '../../src/components/portfolio/meetingReplay.js'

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
it('分享链接定格到指定时间，录像后只保留两局完整盲玩结果', () => {
  const pause = vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const video = open('?t=36')
  expect(video.currentTime).toBe(36)
  expect(pause).toHaveBeenCalled()
  const results = document.querySelector('#reel').nextElementSibling
  expect(results.id).toBe('feedback')
  expect(results.nextElementSibling).toBeNull()
  expect(screen.getByRole('heading', { name: '两次独立盲玩' })).toBeTruthy()
  expect(results.textContent).toMatch(/第一局约 17 分钟回放验证 705 步/)
  expect(results.textContent).toMatch(/第二局约 20 分钟回放验证 604 步/)
})
it('详情链接沿用已选供电条件，异常参数回退到持续不可用', () => {
  for (const [power, label] of [
    ['brief', '短暂停电'],
    ['normal', '正常供电'],
    ['invalid', '持续停电'],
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
it('时间点链接仅接受片长内的秒数', () => {
  for (const invalid of ['-1', 'Infinity', 'NaN', '52', '800']) expect(startTime('?t=' + invalid, 52)).toBe(0)
  expect(startTime('?t=36.2', 52)).toBe(36.2)
})
it('用同一条时间轴回放三组记录，只在确认时改道，结局前不显示结果', () => {
  render(<MemoryRouter><DecisionLab /></MemoryRouter>)
  const slider = screen.getByRole('slider')
  const map = document.querySelector('.meeting-art')
  const scrub = value => fireEvent.change(slider, { target: { value } })
  expect(document.querySelector('.meeting-end')).toBeNull()
  scrub(1)
  expect(map.dataset.offline).toBe('true')
  expect(map.dataset.venue).toBe('square')
  expect(screen.getByText('06:05')).toBeTruthy()
  fireEvent.click(button('查看 Lauren 的约定'))
  expect(screen.getByText(/还没答应改约/)).toBeTruthy()
  scrub(2)
  expect(map.dataset.venue).toBe('cafe')
  scrub(1)
  expect(map.dataset.venue).toBe('square')
  for (const [name, result] of [
    ['持续停电','06:25 · 咖啡馆'], ['短暂停电','06:20 · 广场'], ['正常供电','06:15 · 广场'],
  ]) {
    fireEvent.click(button(name))
    scrub(slider.max)
    expect(screen.getByText(result)).toBeTruthy()
    fireEvent.click(button('回到前一晚'))
    expect(slider.value).toBe('0')
    expect(map.dataset.offline).toBe('false')
  }
})

it('停电提议尚未确认时恢复供电，选择短暂停电分支', () => {
  render(<MemoryRouter><DecisionLab /></MemoryRouter>)
  fireEvent.click(button('让广场停电'))
  expect(screen.getByText(/改去咖啡馆/)).toBeTruthy()
  fireEvent.click(button('改为短暂停电，恢复供电'))
  expect(button('短暂停电').getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('.meeting-art').dataset.venue).toBe('square')
  expect(screen.getByText(/来电了/)).toBeTruthy()
})

it('所有事件时间与记录吻合，恢复供电的示意帧没有虚构时刻', () => {
  for (const run of paths) {
    const frames = framesFor(run)
    expect(frames.filter(f => f.tick).map(f => [f.tick, f.text])).toEqual(run.events)
    expect(frames.at(-1).time).toBe(run.time)
    expect(sceneAt(frames, frames.length - 1).venue).toBe(run.venue)
    expect(sceneAt(frames, frames.length - 1).travel).toBe(1)
    if (run.id === 'brief') expect(frames.find(f => f.action === 'restore').time).toBeUndefined()
  }
})

it('赴约短片的两种字幕使用相同的配音时间，片尾假设题与实跑分开', () => {
  const cues = lang => decodeURIComponent(trailerCaptions(lang)).trim().split('\n\n').slice(1)
  const zh = cues('zh-CN')
  const en = cues('en')
  const times = blocks => blocks.map(block => block.split('\n')[0])
  expect(zh).toHaveLength(14)
  expect(times(en)).toEqual(times(zh))
  expect(times(en)[0]).toBe('00:00.260 --> 00:02.910')
  expect(times(en).at(-1)).toBe('00:40.730 --> 00:41.960')
  expect(en.join('')).not.toMatch(/undefined|[一-鿿]/)
  expect(zh[10]).toContain('只有 Alice')
  render(<MemoryRouter><DecisionLab /></MemoryRouter>)
  const film = document.querySelector('.meeting-film video')
  expect(film.getAttribute('src')).toBe('/portfolio/truman-meeting.mp4')
  expect(document.querySelector('.town-tools time').textContent).toBe('00:42')
  expect(film.querySelectorAll('track[kind=subtitles]')).toHaveLength(2)
  const question = () => document.querySelector('.film-question')
  fireEvent.timeUpdate(film, {target:{currentTime:29.09}})
  expect(question()).toBeNull()
  fireEvent.timeUpdate(film, {target:{currentTime:29.1}})
  expect(question().textContent).toMatch(/Alice.*Lauren/)
  expect(question().getAttribute('aria-description')).toMatch(/咖啡馆.*只有 Alice.*Lauren/)
  fireEvent.seeked(film, {target:{currentTime:12}})
  expect(question()).toBeNull()
})

it('搜索、站内终端和规范路径能到达同一作品', () => {
  expect(findContent('fakeOS')[0].publicPath).toBe(fakePage.path)
  for (const { path, title } of portfolioPages) {
    expect(contextFor(pageDirectory({ pathname: path, search: '' })).title).toBe(title)
    expect(findContent(title).some((p) => p.publicPath === path)).toBe(true)
  }
})
