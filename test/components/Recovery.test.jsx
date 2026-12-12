import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RecoveryBoundary, MissingPage } from '../../src/components/Recovery'
import CourseCover from '../../src/components/CourseCover'
import { copyText } from '../../src/utils/clipboard'
import { prepareText } from '../../src/utils/reading'
import { watchStartup } from '../../src/utils/godotRuntime'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('错误与恢复', () => {
  it('保留路由出口，离开错误路径后允许重新渲染', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Broken() { throw new Error('chunk unavailable') }
    const view = render(<MemoryRouter><RecoveryBoundary path="/projects"><Broken /></RecoveryBoundary></MemoryRouter>)
    expect(screen.getByText('刷新此页')).toBeDefined()
    expect(screen.getByRole('link', { name: '返回首页' })).toBeDefined()
    view.rerender(<MemoryRouter><RecoveryBoundary path="/"><div>已恢复</div></RecoveryBoundary></MemoryRouter>)
    expect(screen.getByText('已恢复')).toBeDefined()
  })

  it('无效文章和无效页面都可以返回', () => {
    const view = render(<MemoryRouter><MissingPage article /></MemoryRouter>)
    expect(screen.getByRole('link', { name: '返回全部文章' }).getAttribute('href')).toBe('/blog')
    view.rerender(<MemoryRouter><MissingPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: '返回首页' }).getAttribute('href')).toBe('/')
  })

  it('不将错误页作为 Markdown 缓存，正文可重试', async () => {
    const fetchText = vi.fn()
      .mockResolvedValueOnce(new Response('not found', { headers: { 'content-type': 'text/html' } }))
      .mockResolvedValueOnce(new Response('---\nid: demo\n---\n# 文章\n\n正文'))
    vi.stubGlobal('fetch', fetchText)
    const id = '260629_agent_sdk_patterns'
    await expect(prepareText(id)).rejects.toThrow()
    await expect(prepareText(id)).resolves.toBe('正文')
    await expect(prepareText(id)).resolves.toBe('正文')
    expect(fetchText).toHaveBeenCalledTimes(2)
  })

  it('封面不可用仍有课程主题和集数', () => {
    const view = render(<CourseCover episode={{ number:'03', topic:'commit', cover:'/broken.webp' }} />)
    fireEvent.error(view.container.querySelector('img'))
    expect(screen.getByText('commit')).toBeDefined()
    expect(screen.getByText(/03/)).toBeDefined()
  })

  it('复制请求失败时不显示成功', async () => {
    expect(await copyText('sample')).toBe(false)
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('从引擎启动页读取真实进度并识别失败', async () => {
    const report = vi.fn()
    const doc = document.implementation.createHTMLDocument('runtime')
    doc.body.innerHTML = '<canvas id="canvas"></canvas><progress id="status-progress" max="100" value="42"></progress><div id="status-notice"></div>'
    const disconnect = watchStartup({ contentDocument: doc, contentWindow: { Engine: {} } }, report)
    expect(report).toHaveBeenCalledWith({ loaded: 42, total: 100 })
    doc.getElementById('status-notice').textContent = 'Failed to fetch'
    await Promise.resolve()
    expect(report).toHaveBeenLastCalledWith({failed:true})
    disconnect()
  })
})
