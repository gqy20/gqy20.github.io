import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import Studio from '../../src/components/study/studio/Studio.jsx'
import { tables, proposals, relayShots, shoot } from '../../src/components/study/studio/pool.js'
import {
  candidates,
  newCase,
  review,
  traceClaims,
  contradiction,
} from '../../src/components/study/studio/council.js'
import { runCommand } from '../../src/components/study/studio/shell.js'

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('每个球局两条有效路线，测量母球轨迹可以校准同一杆', () => {
  for (const table of tables) {
    const [a, b] = proposals(table)
    expect(a.id).not.toBe(b.id)
    expect(a.travel).toBeGreaterThan(b.travel)
    expect(a.alignment).toBeGreaterThanOrEqual(b.alignment)
    expect(shoot(table, b, 0).score).toBe(1)
    for (const error of [0, 0.6, 1.5, 2]) {
      const { measured, attempts } = relayShots(table, a, error)
      expect(measured).toBeCloseTo(error, 6)
      expect(attempts[1].score).toBe(1)
      expect(attempts[0].frames[0]).toEqual(table)
      expect(attempts[1].frames[0]).toEqual(table)
    }
  }
})

it('独立复核的交集等于全部公开证词的推理结果，且终局唯一', () => {
  for (let i = 0; i < 36; i++) {
    const { claims } = newCase()
    expect(new Set(claims.map((c) => c.by)).size).toBe(5)
    for (let j = 1; j <= 5; j++) {
      const rows = claims.slice(0, j)
      expect(review(rows).shared).toEqual(candidates(rows))
    }
    expect(candidates(claims)).toHaveLength(1)
  }
})

it('只读终端只识别虚拟文件，可切换相对路径、搜索和返回根目录', () => {
  const files = { '/wolf/chat.log': 'A\nB' }
  const cmd = (line, cwd = '/wolf') => runCommand(line, cwd, files, [])
  expect(cmd('ls', '/').text).toBe('wolf/')
  expect(cmd('cat ../wolf/chat.log').text).toBe('A\nB')
  expect(cmd('grep B chat.log').text).toBe('B')
  expect(cmd('cd ../../..').cwd).toBe('/')
  expect(cmd('cat /unknown').text).toContain('找不到')
  expect(cmd('relay').action).toBe('relay')
})

const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

it('终端支持补全、历史和清屏，接力跨任务完成，证词进度独立保留', () => {
  vi.useFakeTimers()
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({ matches: true }))
  render(<Studio />)
  click('终端')
  const prompt = screen.getByLabelText('终端命令')
  fireEvent.change(prompt, { target: { value: 'rel' } })
  fireEvent.keyDown(prompt, { key: 'Tab' })
  expect(prompt.value).toBe('relay')
  fireEvent.submit(prompt.closest('form'))
  click(/狼人杀/)
  act(() => vi.advanceTimersByTime(500))
  act(() => vi.advanceTimersByTime(500))
  act(() => vi.advanceTimersByTime(2200))
  click('暂停发言')
  expect(screen.getAllByText(/剩 \d 人/, { selector: '.st-testimony small' })).toHaveLength(2)
  click(/台球厅/)
  expect(screen.getByText(/校准后 · 进球/)).toBeDefined()
  expect(screen.getByText(/Codex → Claude/)).toBeDefined()
  click('终端')
  const input = screen.getByLabelText('终端命令')
  fireEvent.keyDown(input, { key: 'ArrowUp' })
  expect(input.value).toBe('relay')
  fireEvent.change(input, { target: { value: 'clear' } })
  fireEvent.submit(input.closest('form'))
  expect(document.querySelector('.st-log').textContent).toBe('')
  fireEvent.keyDown(input, { key: 'Escape' })
  click(/狼人杀/)
  expect(screen.getByText(/2 \/ 5 已暂停/)).toBeDefined()
  for (let i = 0; i < 3; i++) click('下一条证词')
  click(/^01/)
  click(/指认/)
  expect(screen.getByText(/是狼$/, { selector: '.st-title span' })).toBeDefined()
  click('再来一局')
  expect(screen.getByText(/1 \/ 5 发言中/)).toBeDefined()
})

it('每条证词只排除与当前发言矛盾的人，真实身份总能通过复核', () => {
  const { claims } = newCase()
  const trace = traceClaims(claims)
  for (const [i, row] of trace.entries()) {
    const known = claims.slice(0, i + 1)
    for (const seat of row.removed) expect(contradiction(known, seat).by).toBe(claims[i].by)
    for (const seat of row.remaining) expect(contradiction(known, seat)).toBeNull()
  }
  expect(trace.flatMap((row) => row.removed)).toHaveLength(4)
})

it('终端监视后台接力，收起后可直接定位碰撞帧', () => {
  vi.useFakeTimers()
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({ matches: true }))
  const { container } = render(<Studio />)
  click(/台球厅/)
  click('接力')
  click('接力校准')
  click('终端')
  expect(container.querySelector('.studio.is-terminal')).not.toBeNull()
  const prompt = screen.getByLabelText('终端命令')
  fireEvent.change(prompt, { target: { value: 'watch shots' } })
  fireEvent.submit(prompt.closest('form'))
  act(() => vi.advanceTimersByTime(500))
  act(() => vi.advanceTimersByTime(500))
  expect(container.querySelector('.st-live').textContent).toContain('落入')
  click('收起')
  const slider = screen.getByRole('slider', { name: '轨迹回看' })
  const frame = slider.value
  fireEvent.click(container.querySelector('.st-events button'))
  expect(+slider.value).toBeLessThan(+frame)
  click(/终局/)
  expect(slider.value).toBe(frame)
})

it('字符命令可被中断，退出后仍保留命令行和文件补全', () => {
  vi.useFakeTimers()
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const { container } = render(<Studio />)
  click('终端')
  const prompt = screen.getByLabelText('终端命令')
  const enter = (value) => {
    fireEvent.change(prompt, { target: { value } })
    fireEvent.submit(prompt.closest('form'))
  }
  expect(container.querySelector('.st-monitor')).toBeNull()
  for (const command of ['donut', 'rain', 'cat', 'sl']) {
    enter(command)
    const art = container.querySelector('.sh-art')
    const before = art.textContent
    expect(before.trim()).not.toBe('')
    act(() => vi.advanceTimersByTime(600))
    expect(art.textContent).not.toBe(before)
    fireEvent.keyDown(prompt, command === 'cat' ? { key: 'Escape' } : { key: 'c', ctrlKey: true })
    expect(container.querySelector('.sh-art')).toBeNull()
    expect(prompt.readOnly).toBe(false)
  }
  fireEvent.change(prompt, { target: { value: 'cat pool/p' } })
  fireEvent.keyDown(prompt, { key: 'Tab' })
  expect(prompt.value).toBe('cat pool/plans.txt')
  fireEvent.submit(prompt.closest('form'))
  expect(container.querySelector('.st-log').textContent).toContain('切角')
  fireEvent.change(prompt, { target: { value: 'abc' } })
  fireEvent.keyDown(prompt, { key: 'ArrowUp' })
  fireEvent.keyDown(prompt, { key: 'ArrowDown' })
  expect(prompt.value).toBe('abc')
  fireEvent.keyDown(prompt, { ctrlKey: true, key: 'l' })
  expect(container.querySelector('.st-log').textContent).toBe('')
})

it('引号和转义换行由本地解析器处理，不执行系统展开', () => {
  const run = (line) => runCommand(line, '/', { '/notes': '第一条记录\nhello world' }, [])
  expect(run('echo "未结束')).toEqual({ pending: 'dquote' })
  expect(run("echo '未结束")).toEqual({ pending: 'quote' })
  expect(run('echo "第一行\n第二行"').text).toBe('第一行\n第二行')
  expect(run('echo 反斜杠\\\n续行').text).toBe('反斜杠续行')
  expect(run('grep "hello world" notes').text).toBe('hello world')
  expect(run('echo "$HOME"').text).toBe('$HOME')
})

it('桌面启动应用，反引号呼出终端，收起保留草稿，Esc 逐层退出', () => {
  render(<Studio />)
  expect(document.querySelector('.ws-desktop')).not.toBeNull()
  click('台球厅')
  fireEvent.keyDown(document, { key: '`' })
  const field = screen.getByLabelText('终端命令')
  fireEvent.change(field, { target: { value: 'echo "书房' } })
  fireEvent.keyDown(field, { key: 'Enter', isComposing: true })
  expect(field.value).toBe('echo "书房')
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(field.value).toBe('echo "书房\n')
  expect(field.closest('.studio.is-terminal')).toBeTruthy()
  expect(screen.queryByLabelText('展开终端')).toBeNull()
  expect(screen.getByLabelText('终端命令')).toBe(field)
  expect(document.activeElement).toBe(field)
  fireEvent.keyDown(field, { key: 'Escape' })
  expect(document.querySelector('.ws-pool')).not.toBeNull()
  click('打开终端')
  expect(screen.getByLabelText('终端命令').value).toBe('echo "书房\n')
  click('收起')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(document.querySelector('.ws-desktop')).not.toBeNull()
})

it('环境命令只报告工作站数据，路径和会话计数随当前状态变化', () => {
  const result = runCommand('env', '/pool', {}, [], {
    total: 56, members: ['Miso', 'Echo'], memory: ['private'], tasks: 1, scene: 'dusk',
  })
  expect(result.text).toContain('PWD=~/pool')
  expect(result.text).toContain('SCENE=dusk')
  expect(result.text).toContain('PROJECTS=56')
  expect(result.text).toContain('AGENTS=2')
  expect(result.text).toContain('MEMORY=1')
  expect(result.text).toContain('TASKS=1')
  expect(result.text).not.toContain('private')
})

it('项目环境显示实际语言和发布标签，open 只打开当前项目', () => {
  const project = {name:'cc-insights', language:'Go', latestRelease:{tagName:'v0.2.0'}}
  const execute = command => runCommand(command, '/projects/cc-insights', {}, [], {project})
  expect(execute('env').text).toContain('LANGUAGE=Go')
  expect(execute('env').text).toContain('RELEASE=v0.2.0')
  expect(execute('open').action).toEqual({project:'cc-insights'})
  expect(runCommand('open', '/', {}, []).error).toBe(true)
})
