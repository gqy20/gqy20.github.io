import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useRoomCamera } from '../../src/components/study/useRoomCamera.js'

function Stage({ navigation, paused = false }) {
  const { screen, layer, show } = useRoomCamera(navigation, paused)
  return <>
    <div className="blueprint">
      <a href="#/study" className="plan-map"><span ref={screen} /></a>
    </div>
    {show && <div ref={layer} tabIndex={-1} className="room-scene" />}
  </>
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(performance, 'now').mockImplementation(() => Date.now())
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches:false, addEventListener:vi.fn(), removeEventListener:vi.fn(),
  })
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('requestAnimationFrame', fn => setTimeout(() => fn(performance.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', clearTimeout)
  Object.defineProperty(window.Element.prototype, 'animate', {
    configurable:true, value:() => ({ pause:vi.fn(), cancel:vi.fn() }),
  })
})

afterEach(() => {
  cleanup()
  delete window.Element.prototype.animate
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('滚轮可折返，只有越过中点并松手才写入历史记录', () => {
  const navigation = { inside:false, enter:vi.fn(), exit:vi.fn() }
  const { container, rerender } = render(<Stage navigation={navigation} />)
  const map = container.querySelector('.plan-map')
  expect(fireEvent.wheel(map, { ctrlKey:true, deltaY:350 })).toBe(true)
  fireEvent.wheel(map, { deltaY:320 })
  fireEvent.wheel(map, { deltaY:-240 })
  act(() => vi.advanceTimersByTime(1200))
  expect(navigation.enter).not.toHaveBeenCalled()
  expect(container.querySelector('.room-scene')).toBeNull()
  fireEvent.wheel(map, { deltaY:330 })
  expect(container.querySelector(".room-scene")?.hasAttribute("data-moving")).toBe(true)
  act(() => vi.advanceTimersByTime(1200))
  expect(navigation.enter).toHaveBeenCalledOnce()
  rerender(<Stage navigation={{ ...navigation, inside:true }} />)
  const room = container.querySelector('.room-scene')
  expect(document.activeElement).toBe(room)
  fireEvent.wheel(room, { deltaY:-340 })
  fireEvent.keyDown(window, { key:'Escape' })
  act(() => vi.advanceTimersByTime(1200))
  expect(navigation.exit).not.toHaveBeenCalled()
  fireEvent.wheel(room, { deltaY:-340 })
  act(() => vi.advanceTimersByTime(1200))
  expect(navigation.exit).toHaveBeenCalledOnce()
})

it('双指停在中途不自动提交，松开后才进入', () => {
  const navigation = { inside:false, enter:vi.fn(), exit:vi.fn() }
  const { container } = render(<Stage navigation={navigation} />)
  const map = container.querySelector('.plan-map')
  const touches = span => [{ clientX:0, clientY:30 }, { clientX:span, clientY:30 }]
  fireEvent.touchStart(map, { touches:touches(60) })
  fireEvent.touchMove(map, { touches:touches(250) })
  expect(container.querySelector(".room-scene")?.hasAttribute("data-moving")).toBe(true)
  act(() => vi.advanceTimersByTime(2000))
  expect(navigation.enter).not.toHaveBeenCalled()
  fireEvent.touchEnd(map, { touches:[] })
  act(() => vi.advanceTimersByTime(1000))
  expect(navigation.enter).toHaveBeenCalledOnce()
})

it('镜头落稳就允许操作，点击收尾，第二次进入更快', () => {
  const stage = inside => <Stage navigation={{inside}} />
  const {container, rerender} = render(stage(false))
  rerender(stage(true))
  const room = container.querySelector('.room-scene')
  expect(room.hasAttribute('data-moving')).toBe(true)
  expect(room.hasAttribute('data-settled')).toBe(false)
  act(() => vi.advanceTimersByTime(440))
  expect(room.hasAttribute('data-settled')).toBe(true)
  fireEvent.pointerDown(room)
  expect(room.hasAttribute('data-moving')).toBe(false)
  expect(room.hasAttribute('data-settled')).toBe(false)
  rerender(stage(false))
  act(() => vi.advanceTimersByTime(350))
  rerender(stage(true))
  act(() => vi.advanceTimersByTime(240))
  expect(container.querySelector('.room-scene').hasAttribute('data-settled')).toBe(true)
})

it('落稳后立即返回也算回访，不重复首访镜头', () => {
  const stage = inside => <Stage navigation={{inside}} />
  const {container, rerender} = render(stage(false))
  rerender(stage(true))
  act(() => vi.advanceTimersByTime(450))
  rerender(stage(false))
  act(() => vi.advanceTimersByTime(350))
  rerender(stage(true))
  act(() => vi.advanceTimersByTime(240))
  expect(container.querySelector('.room-scene').hasAttribute('data-settled')).toBe(true)
})
