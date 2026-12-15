import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import PrismCodeBlock from '../../src/components/PrismCodeBlock'
import { copyText } from '../../src/utils/clipboard'
import { relatedNotes } from '../../src/components/study/readingNotes'
import { topics } from '../../src/data/topics'
import blog from '../../src/data/blog/index.json'

vi.mock('../../src/utils/clipboard', () => ({ copyText: vi.fn() }))

let resize
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback) { resize = callback }
    observe() {}
    disconnect() {}
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('只有长代码行显示换行操作，复制保留原始缩进', async () => {
  const source = 'if True:\n    print("hi")'
  const {container} = render(<PrismCodeBlock className="language-py">{source + '\n'}</PrismCodeBlock>)
  const pre = container.querySelector('pre')
  expect(pre.textContent).toBe(source)
  expect(screen.queryByRole('button',{name:'自动换行'})).toBeNull()
  Object.defineProperty(pre,'scrollWidth',{value:900})
  act(() => resize())
  fireEvent.click(await screen.findByRole('button',{name:'自动换行'}))
  expect(pre.dataset.wrap).toBe('true')
  copyText.mockResolvedValueOnce(true)
  fireEvent.click(screen.getByRole('button',{name:'复制代码'}))
  await screen.findByRole('button',{name:'已复制'})
  expect(copyText).toHaveBeenCalledWith(source)
})

it('纯文本安全渲染，无法复制时仍能手动选择原文', async () => {
  const source = '<img src="x"> & "hello"'
  const {container} = render(<PrismCodeBlock>{source}</PrismCodeBlock>)
  expect(container.querySelector('img')).toBeNull()
  expect(container.querySelector('code').textContent).toBe(source)
  copyText.mockResolvedValueOnce(false)
  fireEvent.click(screen.getByRole('button',{name:'复制代码'}))
  expect((await screen.findByLabelText('代码内容')).value).toBe(source)
})

it('推荐优先看项目和专题，不显示草稿、当前文章和无关内容', () => {
  const post = blog.posts.find(p => p.slug==='261214_agent_sandbox')
  const draft = {...post,published:false,slug:'draft'}
  const items = relatedNotes(post,[...blog.posts,draft],topics)
  expect(items.map(p => p.slug)).toEqual(['261214_langgraph_runtime','260628_git_claude_hooks'])
  expect(relatedNotes(post,[post,draft,{slug:'other',tags:[]}],topics)).toEqual([])
})

it.each([
  ['go', 'go', 'Go', 'func main() {}'],
  ['golang', 'go', 'Go', 'package main'],
  ['py', 'python', 'Python', 'def render(): pass'],
  ['sh', 'bash', 'Bash', 'echo "hello"'],
  ['yml', 'yaml', 'YAML', 'title: hello'],
  ['tsx', 'tsx', 'TSX', 'const view = <div />'],
  ['xml', 'xml', 'XML', '<tag/>'],
  ['html', 'html', 'HTML', '<span/>']
])('语言 %s 保留正确名称、标记和语法高亮', (alias, language, label, code) => {
  const { container } = render(<PrismCodeBlock className={'language-' + alias}>{code}</PrismCodeBlock>)
  expect(screen.getByText(label).dataset.language).toBe(language)
  expect(container.querySelector('code .token')).not.toBeNull()
  expect(container.querySelector('code').textContent).toBe(code)
})
