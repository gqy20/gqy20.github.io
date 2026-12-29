import { afterEach, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { useDesk } from '../../src/components/study/useDesk.js'

afterEach(cleanup)

function mountDesk(path = '/study?studio') {
  const { result } = renderHook(() => ({ ...useDesk(), move: useNavigate() }), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>,
  })
  const open = (app) => act(() => {
    const { desk, put } = result.current
    put({ ...desk, app, overlay: null }, !!desk.app)
  })
  const show = (overlay) => act(() => {
    const { desk, put } = result.current
    put({ ...desk, overlay }, !!desk.overlay)
  })
  const projects = () => act(() => result.current.open('projects'))
  return { current: () => result.current.desk, open, show, projects, move: n => act(() => result.current.move(n)) }
}

it('首次打开精选项目也保留工作站入口', () => {
  localStorage.removeItem('gqy20:last-project')
  const { current, projects, move } = mountDesk()
  projects()
  expect(current()).toMatchObject({ panel:'projects', project:'issuelab', fromStudio:true })
  move(-1)
  expect(current().panel).toBe('studio')
})

it('全屏终端只占一层历史，前进和后退都保留原应用', () => {
  const { current, open, show, move } = mountDesk()
  open('pool')
  open('wolf')
  show(true)
  expect(current().overlay).toBe(true)
  move(-1)
  expect(current().app).toBe('wolf')
  expect(current().overlay).toBeFalsy()
  move(1)
  expect(current().overlay).toBe(true)
  open('pool')
  expect(current().app).toBe('pool')
  move(-1)
  expect(current().app).toBeUndefined()
  expect(current().panel).toBe('studio')
})

it('桌面的全屏终端启动应用后，返回时不重复打开终端', () => {
  const { current, open, show, move } = mountDesk()
  show(true)
  open('wolf')
  move(-1)
  expect(current()).toMatchObject({panel:'studio', depth:0})
  expect(current().overlay).toBeFalsy()
})
