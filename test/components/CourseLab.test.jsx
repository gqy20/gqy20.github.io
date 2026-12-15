import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GitCourse from '../../src/components/GitCourse.jsx'
import GitLab from '../../src/components/git-lab/GitLab.jsx'

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  localStorage.removeItem('gqy20:git-lesson')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

it('工作区支持改写和拖放，重置后恢复双重修改', () => {
  render(<GitLab number="02" />)
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: 'return 42' } })
  fireEvent.drop(screen.getByText('暂存区'), { dataTransfer: { getData: () => 'app.js' } })
  expect(screen.getByText('M· app.js')).toBeDefined()
  click('提交暂存版本')
  expect(screen.getByText('干净 app.js')).toBeDefined()
  click('重置实验')
  expect(screen.getByText('MM app.js')).toBeDefined()
})

it('分支实验可从单集网址打开，观看与动手切换保留本次操作', async () => {
  render(
    <MemoryRouter initialEntries={['/courses/git?episode=04&mode=lab']}>
      <GitCourse />
    </MemoryRouter>,
  )
  await screen.findByText('创建分支', {}, { timeout: 10000 })
  click('从 C2 创建 feature')
  click('feature')
  click('暂存 app.js')
  click('创建提交')
  expect(screen.getByText('C3')).toBeDefined()
  click('观看')
  click(/播放第 04 集：/)
  expect(document.querySelectorAll('iframe')).toHaveLength(1)
  click('动手试试')
  expect(document.querySelector('iframe')).toBeNull()
  expect(screen.getByText('C3')).toBeDefined()
  click('练习第 08 集')
  click('--hard')
  expect(screen.getByText(/未提交修改会丢失/)).toBeDefined()
  click('第三季')
  expect(screen.queryByRole('button', { name: '动手试试' })).toBeNull()
  expect(JSON.parse(localStorage.getItem('gqy20:git-lesson')).number).toBe('17')
})
