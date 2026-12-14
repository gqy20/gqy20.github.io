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
  return { current: () => result.current.desk, open, show, move: n => act(() => result.current.move(n)) }
}

it('终端展开与缩小共用一层历史，前进和后退都保留原应用', () => {
  const { current, open, show, move } = mountDesk()
  open('pool')
  open('wolf')
  show('drop')
  show('max')
  expect(current().overlay).toBe('max')
  move(-1)
  expect(current().app).toBe('wolf')
  expect(current().overlay).toBeFalsy()
  move(1)
  expect(current().overlay).toBe('max')
  open('pool')
  expect(current().app).toBe('pool')
  move(-1)
  expect(current().app).toBeUndefined()
  expect(current().panel).toBe('studio')
})

it('桌面的下拉终端启动应用后，返回时不重复打开终端', () => {
  const { current, open, show, move } = mountDesk()
  show('drop')
  open('wolf')
  move(-1)
  expect(current()).toMatchObject({panel:'studio', depth:0})
  expect(current().overlay).toBeFalsy()
})
