import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import data from '../../src/data/projects.json'
import { profiles } from '../../src/data/projectProfiles.js'
import ProjectDetail from '../../src/components/ProjectDetail.jsx'
import { findContent, projectPath } from '../../src/utils/findContent.js'
import SiteSearch, { SearchButton } from '../../src/components/ui/SiteSearch.jsx'

vi.mock('../../src/hooks/useProjectsData.js', () => ({ useProjectsData: () => ({ data }) }))
beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal) proto.showModal = function () { this.open = true }
  if (!proto.close) proto.close = function () { this.open = false }
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function show(path) {
  return render(<MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<SearchButton />} />
      <Route path="/projects/:name" element={<ProjectDetail />} />
    </Routes>
    <SiteSearch />
  </MemoryRouter>)
}

it('全站搜索命中项目后直达详情，返回时恢复原来的搜索输入和选中项', () => {
  show('/')
  fireEvent.click(screen.getByRole('button', { name:'全站搜索' }))
  const input = screen.getByRole('combobox')
  fireEvent.change(input, { target:{ value:'plugins' } })
  fireEvent.keyDown(input, { key:'Enter' })
  expect(screen.getByRole('heading', { level:1 }).textContent).toBe('cc_plugins')
  expect(document.querySelectorAll('.profile-notes a')).toHaveLength(2)
  expect(screen.queryByRole('searchbox')).toBeNull()
  expect(screen.queryByRole('link', { name:'返回搜索' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name:'全站搜索' }))
  expect(screen.getByRole('combobox').value).toBe('plugins')
  expect(screen.getByRole('option', { selected:true }).textContent).toContain('cc_plugins')
  fireEvent.keyDown(screen.getByRole('combobox'), { key:'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('每个项目名都能找到正确的独立地址，缺少简介时仍可浏览仓库', () => {
  for (const project of data.allProjects) {
    const result = findContent(project.name, data.allProjects)[0]
    expect(result.path).toBe(projectPath(project.name))
    expect(result.type).toBe('项目')
  }
  for (const profile of Object.values(profiles)) {
    expect(profile.title && profile.summary).toBeTruthy()
    if (profile.kind !== 'archive') expect(profile.steps.length).toBeGreaterThanOrEqual(3)
  }
})

it('直接打开大小写不同的地址可阅读项目，并提供目录回退', () => {
  show('/projects/CC_PLUGINS')
  expect(screen.getByRole('heading', { level:1 }).textContent).toBe('cc_plugins')
  expect(screen.getByRole('link', { name:'项目' }).getAttribute('href')).toBe('/projects/?view=all')
  fireEvent.click(screen.getByRole('button', { name:'权限' }))
  fireEvent.click(screen.getByRole('button', { name:'归类错误' }))
  expect(screen.getByText(/PERMISSION/)).toBeTruthy()
})

it('未知项目提供目录入口', () => {
  show('/projects/no-such-project')
  expect(screen.getByText('浏览项目目录')).toBeTruthy()
})

it('修改模拟输出只改变规则分类，同一条 pytest 保留 test 阶段', () => {
  show('/projects/cc_plugins')
  const input = screen.getByLabelText('编辑模拟命令输出')
  for (const [value, expected] of [['etimedout','TIMEOUT'],['FAILED ETIMEDOUT','TEST-FAIL'],['','UNKNOWN']]) {
    fireEvent.change(input, {target:{value}})
    expect(document.querySelector('.demo-console').textContent).toContain('phase  test    '+expected)
    expect(screen.getByLabelText('编辑模拟命令输出')).toBe(input)
  }
  fireEvent.click(screen.getByRole('button',{name:'权限'}))
  expect(input.value).toBe('Permission denied')
  expect(document.querySelector('.demo-console').textContent).toContain('phase  lint    PERMISSION')
})

it('普通项目保留介绍和真实入口，移除重复的步骤示意', () => {
  show('/projects/biotools_agent')
  expect(screen.getByText(profiles.biotools_agent.summary)).toBeTruthy()
  expect(document.querySelector('.project-demo')).toBeNull()
  expect(document.querySelector('.profile-actions a').href).toMatch(/github.com\/gqy20\/biotools_agent/)
})

it('修改语言只更新示例命令，不重复显示操作步骤', () => {
  show('/projects/quick-template')
  fireEvent.change(screen.getByLabelText('项目语言'), {target:{value:'go'}})
  expect(document.querySelector('.command-example code').textContent).toBe('quick-template --language go --output-dir ./demo')
  expect(document.querySelector('.demo-stages')).toBeNull()
})

it('命令示例将带引号的输入保留为单个参数，空值不允许复制', () => {
  show('/projects/zotero_cli')
  const input = screen.getByLabelText('检索词')
  fireEvent.change(input,{target:{value:"agent's memory"}})
  expect(document.querySelector('.command-example code').textContent).toBe("zot find 'agent'\\''s memory' --in fulltext --snippet")
  fireEvent.change(input,{target:{value:' '}})
  expect(screen.getByRole('button',{name:'复制命令'}).disabled).toBe(true)
})
