import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import '../setup.js'
import RunMode, { parseRuntimeMessage } from '../../src/components/RunMode.jsx'
import { warmGodotRuntime } from '../../src/utils/godotRuntime.js'

describe('RunMode', () => {
  it('does not render while closed', () => {
    render(<RunMode open={false} onClose={() => {}} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders the lazy Godot frame after activation', () => {
    render(<RunMode open onClose={() => {}} />)
    expect(screen.getByRole('dialog')).toBeDefined()
    expect(screen.getByTitle('葛庆宇的 Agent 运行拓扑').getAttribute('src')).toContain('/runtime/home/index.html')
  })

  it('closes with Escape', () => {
    const onClose = vi.fn()
    render(<RunMode open onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes from the return control', () => {
    const onClose = vi.fn()
    render(<RunMode open onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: '返回档案' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('parses JSON messages and ignores malformed input', () => {
    expect(parseRuntimeMessage('{"type":"gqy:run:ready"}')).toEqual({ type: 'gqy:run:ready' })
    expect(parseRuntimeMessage('not-json')).toBeNull()
  })

  it('prefetches the small shell first and the engine after explicit intent', () => {
    document.head.querySelectorAll('[data-godot-prefetch]').forEach(node => node.remove())

    warmGodotRuntime()
    expect(document.head.querySelector('[href="/runtime/home/index.js"]')).not.toBeNull()
    expect(document.head.querySelector('[href="/runtime/home/index.pck"]')).not.toBeNull()
    expect(document.head.querySelector('[href="/runtime/home/index.wasm"]')).toBeNull()

    warmGodotRuntime({ includeEngine: true })
    warmGodotRuntime({ includeEngine: true })
    expect(document.head.querySelectorAll('[href="/runtime/home/index.wasm"]')).toHaveLength(1)
  })

  it('does not download the iframe when the browser is unsupported', () => {
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false })

    const { unmount } = render(<RunMode open onClose={() => {}} />)
    expect(screen.queryByTitle('葛庆宇的 Agent 运行拓扑')).toBeNull()
    expect(screen.getByRole('button', { name: '重新加载运行时' })).toBeDefined()
    unmount()

    if (secureContextDescriptor) {
      Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
    } else {
      delete window.isSecureContext
    }
  })
})

it('allows a lightweight replay after the engine reports a failed download', () => {
  const onReplay = vi.fn()
  render(<RunMode open initialProject="issuelab" onClose={() => {}} onReplay={onReplay} />)
  const frame = screen.getByTitle('葛庆宇的 Agent 运行拓扑')
  fireEvent(window, new window.MessageEvent('message', {
    data: { type: 'gqy:run:startup-failed' },
    source: frame.contentWindow,
    origin: window.location.origin,
  }))
  expect(screen.getByRole('alert').textContent).toContain('演示资源未能加载')
  expect(screen.queryByTitle('葛庆宇的 Agent 运行拓扑')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '查看轻量图解' }))
  expect(onReplay).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: '重新加载运行时' }))
  expect(screen.getByTitle('葛庆宇的 Agent 运行拓扑').src).toContain('attempt=1')
})

beforeEach(() => {
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal) proto.showModal = function () { this.open = true }
  if (!proto.close) proto.close = function () { this.open = false }
})

function start(props = {}) {
  const onClose = vi.fn()
  const { container } = render(<RunMode open onClose={onClose} {...props} />)
  const frame = container.querySelector('iframe')
  const sent = vi.spyOn(frame.contentWindow, 'postMessage')
  function emit(type, payload = {}, origin = window.location.origin) {
    fireEvent(window, new window.MessageEvent('message', {
      data: JSON.stringify({ type: 'gqy:run:' + type, ...payload }), source: frame.contentWindow, origin,
    }))
  }
  emit('ready')
  const lastCommand = () => sent.mock.calls.map(([data]) => JSON.parse(data)).filter(x => x.type === 'gqy:run:show').at(-1)
  return { emit, onClose, lastCommand, frame }
}

const press = name => fireEvent.click(screen.getByRole('button', { name }))

describe('Godot 交互演示', () => {
  it('总览和项目之间单击切换，复用引擎', () => {
    const { frame, lastCommand } = start()
    expect(lastCommand().project).toBe('intro')
    press('进入 IssueLab')
    expect(lastCommand()).toMatchObject({ project: 'issuelab', playing: true, step: 0 })
    press('article-mcp')
    expect(lastCommand().project).toBe('article-mcp')
    expect(document.querySelector('iframe')).toBe(frame)
    press('总览')
    expect(lastCommand().project).toBe('intro')
  })

  it('步骤按钮与画布点按都暂停，切换项目后忽略上个项目的延迟消息', () => {
    const { emit, lastCommand } = start({ initialProject: 'issuelab' })
    press('主持')
    expect(lastCommand()).toMatchObject({ step: 1, playing: false })
    emit('jump', { revision: lastCommand().revision, step: 2 })
    expect(screen.getByText('正向评审看到价值，批判评审追问成本')).toBeDefined()
    const old = lastCommand()
    press('TrumanWorld')
    emit('progress', { revision: old.revision, step: 3, progress: 1, playing: false })
    emit('jump', { revision: lastCommand().revision, step: 3 }, 'https://example.org')
    expect(screen.getByText('小镇收到一条新消息')).toBeDefined()
    expect(screen.getByRole('button', { name: '暂停' })).toBeDefined()
  })

  it('暂停和恢复保留当前进度，播完不弹出资料，可重播', () => {
    const { emit, lastCommand } = start({ initialProject: 'issuelab' })
    emit('progress', { revision: lastCommand().revision, step: 2, progress: .38, playing: true })
    press('暂停')
    expect(lastCommand()).toMatchObject({ step: 2, progress: .38, playing: false })
    press('播放')
    expect(lastCommand()).toMatchObject({ step: 2, progress: .38, playing: true })
    emit('progress', { revision: lastCommand().revision, step: 3, progress: 1, playing: false })
    expect(screen.queryByText('第 61 号讨论')).toBeNull()
    expect(screen.getByRole('button', { name: 'IssueLab' }).dataset.visited).toBe('true')
    press('重新播放')
    expect(lastCommand()).toMatchObject({ step: 0, progress: 0, playing: true })
  })

  it('资料随时可看，Esc 只关闭最上层', () => {
    const { onClose } = start({ initialProject: 'issuelab' })
    press('查看资料')
    expect(screen.getByRole('link', { name: '打开完整讨论' }).href).toBe('https://github.com/gqy20/IssueLab/issues/61')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('第 61 号讨论')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('分享直达指定步骤，键盘在画布内外都能操作', () => {
    const { emit, lastCommand } = start({ initialProject: 'trumanworld', initialStep: 2 })
    expect(lastCommand()).toMatchObject({ step: 2, playing: false })
    emit('key', { key: 'ArrowLeft' })
    expect(lastCommand().step).toBe(1)
    fireEvent.keyDown(document, { key: 'ArrowRight' })
    expect(lastCommand().step).toBe(2)
    emit('key', { key: ' ' })
    expect(lastCommand().playing).toBe(true)
  })

  it('偏好减少动效时逐步查看，保留手动播放', () => {
    const media = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true })
    try {
      const { lastCommand } = start({ initialProject: 'article-mcp' })
      expect(lastCommand()).toMatchObject({ step: 0, playing: false })
      press('去重')
      expect(lastCommand()).toMatchObject({ step: 2, playing: false })
      press('播放')
      expect(lastCommand().playing).toBe(true)
    } finally {
      media.mockRestore()
    }
  })
})

it('模拟与回放分开，画布切换只影响当前项目，Esc 先回到暂停位置', () => {
  const { emit, onClose } = start({ initialProject: 'trumanworld', initialStep: 2 })
  press('试一试')
  press('邻里转告')
  expect(screen.getByText('3 人收到消息')).toBeDefined()
  emit('switch', { project:'issuelab', branch:1 })
  expect(screen.getByText('3 人收到消息')).toBeDefined()
  emit('switch', { project:'trumanworld', branch:1 })
  expect(screen.getByText('6 人收到消息 · 重叠 1')).toBeDefined()
  emit('key', { key:'Escape' })
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByText('消息沿居民之间的关系传播')).toBeDefined()
})

it('左上角返回与 Escape 一样，先退出模拟，下一次才退出演示', () => {
  const { onClose } = start({ initialProject:'issuelab', initialStep:2 })
  press('试一试')
  press('返回回放')
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByText('正向评审看到价值，批判评审追问成本')).toBeDefined()
  press('返回项目')
  expect(onClose).toHaveBeenCalledOnce()
})

it('把 Godot 的选项传给对应的实验场景',()=>{
  const onLab=vi.fn()
  start({initialProject:'trumanworld',onLab})
  press('试一试')
  press('广场广播')
  press(/进入小镇/)
  expect(onLab).toHaveBeenCalledWith('trumanworld',false,{mask:2})
})
