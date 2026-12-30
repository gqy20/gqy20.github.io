import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation, Link } from 'react-router-dom'
import { TerminalProvider, TerminalLayer } from '../../src/components/QuickTerminal.jsx'
import PageHeader from '../../src/components/PageHeader.jsx'
import { pageDirectory, pageFiles, resumeShell } from '../../src/components/study/studio/pageContext.js'
import { runCommand, completions } from '../../src/components/study/studio/shell.js'
import data from '../../src/data/projects.json'

vi.mock('../../src/hooks/useProjectsData.js', () => ({ useProjectsData: () => ({ data }) }))

function Page() {
  const { pathname, search } = useLocation()
  return (
    <>
      <PageHeader />
      <output data-testid="url">{pathname + search}</output>
      <Link to="/courses/git?episode=04">第四集</Link>
      <textarea aria-label="编辑示例" />
    </>
  )
}
function mount() {
  render(
    <MemoryRouter initialEntries={['/projects/cc_plugins']}>
      <TerminalProvider>
        <Page />
        <TerminalLayer />
      </TerminalProvider>
    </MemoryRouter>,
  )
}
beforeEach(() => {
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }))
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal)
    proto.showModal = function () {
      this.open = true
    }
  if (!proto.close)
    proto.close = function () {
      this.open = false
    }
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
const press = (el, key) => fireEvent.keyDown(el, { key })
const editor = () => screen.findByLabelText('终端命令', {}, { timeout: 25000, interval: 250 })
function run(el, cmd) {
  fireEvent.change(el, { target: { value: cmd } })
  press(el, 'Enter')
}

it('全局快捷键避开编辑器，退出保留焦点、选区和网址', async () => {
  mount()
  const sample = screen.getByLabelText('编辑示例')
  fireEvent.keyDown(document, { key: '`', keyCode: 229 })
  expect(screen.queryByRole('dialog')).toBeNull()
  press(sample, '`')
  expect(screen.queryByRole('dialog')).toBeNull()
  const trigger = screen.getByRole('button', { name: '快捷终端' })
  trigger.focus()
  fireEvent.click(trigger, { detail: 1 })
  const field = await editor()
  expect(document.activeElement).toBe(field)
  expect(screen.getByTestId('url').textContent).toBe('/projects/cc_plugins')
  fireEvent.change(field, { target: { value: 'echo draft' } })
  field.setSelectionRange(2, 6)
  press(field, 'Escape')
  expect(document.activeElement).toBe(trigger)
  expect(trigger.dataset.restored).toBe('true')
  expect(screen.queryByRole('dialog')).toBeNull()
  press(trigger, '`')
  const again = await editor()
  expect(again.value).toBe('echo draft')
  expect([again.selectionStart, again.selectionEnd]).toEqual([2, 6])
}, 40000)

it('在站内换页后保留历史，使用当前章节打开实验', async () => {
  mount()
  press(document, '`')
  const field = await editor()
  run(field, 'echo retained')
  press(field, 'Escape')
  fireEvent.click(screen.getByText('第四集'))
  press(document, '`')
  const again = await editor()
  expect(screen.getByRole('log').textContent).toContain('retained')
  expect(document.querySelector('.sh-line em').textContent).toBe('~/courses/git/04')
  run(again, 'learn')
  await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('/courses/git?episode=04&mode=lab'))
  expect(screen.queryByRole('dialog')).toBeNull()
}, 40000)

it('虚拟目录支持站内路径和公开关联资料，保留显式选择的 cwd', () => {
  const page = (pathname, search = '') => pageDirectory({ pathname, search })
  expect(page('/projects/trumanworld/')).toBe('/projects/TrumanWorld')
  expect(page('/journey/', '?stage=making')).toBe('/journey/making')
  expect(page('/study', '?project=article-mcp&lab=1')).toBe('/projects/article-mcp')
  expect(page('/courses/git/', '?episode=08')).toBe('/courses/git/08')
  const run = (cmd) => runCommand(cmd, '/topics/ai-research', pageFiles, [])
  expect(run('ls').text).toContain('README.md')
  expect(run('related').text).toContain('/projects/article-mcp')
  expect(run('ai explain').text).toContain('AI 科研工具')
  expect(run('open https://outside.invalid').error).toBe(true)
  expect(run('learn git branch').action.path).toBe('/courses/git?episode=04&mode=lab')
  expect(run('learn git 99').error).toBe(true)
  expect(completions('rel', '/', pageFiles)).toEqual(['relay'])
  expect(resumeShell({ shell: { cwd: '/pool', manualDirectory: true } }, '/about').cwd).toBe('/pool')
})

it('ls 的序号可以打开同一条目，关联列表可用键盘选择，管道仍输出文本', async () => {
  const cwd = '/topics/ai-research'
  const command = (cmd) => runCommand(cmd, cwd, pageFiles, [])
  expect(command('ls').text).toContain('01  项目  article-mcp')
  expect(command('open 1').action.path).toBe('/projects/article-mcp')
  expect(command('open 99').error).toBe(true)
  expect(command('open /projects/issuelab').action.path).toBe('/projects/IssueLab')
  expect(command('related 文章').items.every((i) => i.kind === '文章')).toBe(true)
  expect(command('related | grep zotero').text).toContain('zotero_cli')
  expect(command('related 找不到此项').exhibit).toBeUndefined()
  expect(command('ai explain').text).not.toBe(command('cat README.md').text)
  mount()
  press(document, '`')
  const field = await editor()
  run(field, 'related')
  const items = screen.getByRole('group', { name: '关联内容' }).querySelectorAll('button')
  expect(items[0].getAttribute('aria-current')).toBe('true')
  press(document.activeElement, 'ArrowDown')
  expect(items[1].getAttribute('aria-current')).toBe('true')
  const target = items[1].querySelector('code').textContent
  press(document.activeElement, 'Enter')
  await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(target))
}, 40000)

it('从首页选实验，非实验课程进入该集。手动进入目录后再用相同命令', () => {
  const run = (cmd, dir = '/') => runCommand(cmd, dir, pageFiles, [])
  expect(run('learn').items.map((i) => i.dir)).toEqual([
    '/courses/git/02/lab',
    '/courses/git/04/lab',
    '/courses/git/08/lab',
  ])
  expect(run('learn', '/courses/git/07').action.path).toBe('/courses/git?episode=07')
  expect(run('learn', '/courses/git/08').action.path).toBe('/courses/git?episode=08&mode=lab')
  expect(run('open /courses/git/02/lab').action.path).toBe('/courses/git?episode=02&mode=lab')
  expect(run('open /blog/260629_agent_sdk_patterns').action.path).toBe('/blog/260629_agent_sdk_patterns')
  expect(run('ai explain', '/projects/cc_plugins').text).toContain('捕获输出')
  expect(run('ai explain', '/courses/git/04').text).toContain('HEAD')
  expect(run('ls', '/journey/making').text).toContain('vid-agent')
  expect(completions('cd projects/cc', '/', pageFiles)).toContain('cd projects/cc_plugins/')
})

it('项目页推荐说明，可直接搜索项目，命令面板只列出已知的常用命令', async () => {
  mount()
  press(document, '`')
  const field = await editor()
  expect(document.querySelector('.q-pick b').textContent).toBe('ai explain')
  run(field, 'pwd')
  run(field, 'echo private-text')
  press(field, 'F1')
  fireEvent.click(screen.getByText('最近使用'))
  const list = document.querySelector('.q-list')
  expect(list.textContent).toContain('pwd')
  expect(list.textContent).not.toContain('private-text')
  const search = screen.getByLabelText('搜索命令')
  fireEvent.change(search, { target: { value: 'IssueLab' } })
  expect(list.querySelector('b').textContent).toBe('open /projects/IssueLab')
  press(search, 'Tab')
  expect(field.value).toBe('open /projects/IssueLab')
  press(field, 'Enter')
  await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('/projects/IssueLab'))
})

it('ls 支持直接输入序号打开对应条目', async () => {
  mount()
  press(document, '`')
  const field = await editor()
  run(field, 'ls')
  const target = runCommand('open 1', '/projects/cc_plugins', pageFiles, []).action.path
  run(field, '01')
  await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(target))
})
