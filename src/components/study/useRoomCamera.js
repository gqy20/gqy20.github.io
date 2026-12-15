import { useLayoutEffect, useRef, useState } from 'react'
import { readStudy } from './ambience.js'

const clamp = n => Math.max(0, Math.min(1, n))
const distance = ([a,b]) => Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY)

// Every layer samples the same timeline, including on a change of direction.
function compose(screen, room) {
  const paper = screen.closest('.blueprint')
  const map = screen.closest('.plan-map')
  const view = room.getBoundingClientRect()
  const box = map.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const dx = view.width / 2 - x
  const dy = view.height / 2 - y
  const width = Math.min(box.width * .86, view.width)
  const height = Math.min(box.height * .67, view.height)
  const scale = Math.max(width / view.width, height / view.height)
  const tracks = []
  function track(target, frames) {
    if (!target) return
    const animation = target.animate(frames, { duration:1000, fill:'both' })
    animation.pause()
    tracks.push(animation)
  }
  const full = { transform:'translate(0px,0px) scale(1)', maskSize:"260% 260%", opacity:1 }
  if (!scale || box.bottom < 0 || box.top > view.height) {
    track(room, [{ opacity:0 }, { opacity:1 }])
  } else {
    const maskSize = (width / scale / view.width * 100) + "% " + (height / scale / view.height * 100) + "%"
    const start = { transform:'translate(' + (x - view.width*scale/2) + 'px,' + (y - view.height*scale/2) + 'px) scale(' + scale + ')', maskSize }
    track(room, [
      { ...start, opacity:0, offset:0 },
      { ...start, opacity:0, offset:.18 },
      { opacity:1, transform:full.transform, maskSize:"100% 100%", offset:.68 },
      { ...full, offset:1 },
    ])
    track(map, [
      { transform:'none', opacity:1 },
      { transform:'translate(' + dx*.73 + 'px,' + dy*.73 + 'px) scale(1.85)', opacity:0, offset:.75 },
      { transform:'translate(' + dx + 'px,' + dy + 'px) scale(2)', opacity:0 },
    ])
    for (const el of paper.querySelectorAll('.plan-intro,.plan-index,.site-masthead,.pin,.plan-enter')) {
      track(el, [{ opacity:1 }, { opacity:0, offset:.23 }, { opacity:0 }])
    }
    for (const [i, layer] of room.querySelectorAll(".day-pigment").entries()) {
      track(layer, [{opacity:1}, {opacity:1,offset:.32 + i*.14}, {opacity:0,offset:.56+i*.14}, {opacity:0}])
    }
    track(room.querySelector(".colour-wash"), [
      { transform:"translateX(0)" }, { transform:"translateX(0)", offset:.35 },
      { transform:"translateX(100%)", offset:.88 }, { transform:"translateX(100%)" },
    ])
    for (const el of room.querySelectorAll('.room-bar,.panorama-bar')) {
      track(el, [{ opacity:0 }, { opacity:0, offset:.78 }, { opacity:1 }])
    }
  }
  return {
    draw(progress) { for (const a of tracks) a.currentTime = progress * 1000 },
    clear() { for (const a of tracks) a.cancel() },
  }
}

export function useRoomCamera(navigation, paused) {
  const { inside } = navigation
  const screen = useRef(null)
  const layer = useRef(null)
  const [show, setShow] = useState(inside)
  const position = useRef(Number(inside))
  const gesture = useRef(null)
  const fingers = useRef(null)
  const committed = useRef(false)
  const visited = useRef(inside)
  const route = useRef(navigation)
  useLayoutEffect(() => { route.current = navigation })

  useLayoutEffect(() => {
    const origin = Number(inside)
    if (!inside && position.current === 1) window.scrollTo(0, readStudy("planScroll", 0))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (paused || reduced.matches || !screen.current.animate) {
      fingers.current = null
      gesture.current = null
      if (!inside && position.current) screen.current.parentElement.focus({ preventScroll:true })
      position.current = origin
      setShow(inside)
      return
    }
    if (inside && !show) { setShow(true); return }
    const room = layer.current
    let scene, frame, timer
    function clear() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      scene?.clear()
      scene = null
      room?.removeAttribute('data-moving')
      room?.removeAttribute('data-settled')
    }
    function draw(value) {
      if (!scene) {
        scene = compose(screen.current, room)
        room.setAttribute('data-moving', '')
      }
      position.current = value
      scene.draw(value)
      // At .68 the room has reached its final size. Only the mask and paint remain.
      const settled = inside && gesture.current == null && value >= .68
      if (settled) visited.current = true
      room.toggleAttribute("data-settled", settled)
    }
    function finish(target) {
      clear()
      gesture.current = null
      position.current = target
      if (target) visited.current = true
      if (target !== origin) {
        committed.current = true
        if (target) route.current.enter()
        else route.current.exit()
      } else {
        setShow(inside)
        if (inside) {
          if (!room?.contains(document.activeElement)) room?.focus({ preventScroll:true })
        }
        else screen.current.parentElement.focus({ preventScroll:true })
      }
    }
    function travel(target) {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      const start = position.current
      const duration = Math.abs(target - start) * (target ? (visited.current ? 330 : 650) : 310)
      if (duration < 16) return finish(target)
      const since = performance.now()
      function tick(now) {
        const t = clamp((now - since) / duration)
        draw(start + (target - start) * t*t*(3 - 2*t))
        if (t < 1) frame = requestAnimationFrame(tick)
        else finish(target)
      }
      tick(since)
    }
    function settle() {
      if (room && gesture.current != null) travel(Number(gesture.current >= .5))
    }
    function scrub(next) {
      gesture.current = clamp(next)
      if (!room) { setShow(true); return }
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      if (fingers.current) draw(gesture.current)
      else {
        const at = performance.now()
        const from = position.current
        function approach(now) {
          const t = clamp((now - at) / 135)
          draw(from + (gesture.current - from) * (1 - (1-t)**3))
          if (t < 1) frame = requestAnimationFrame(approach)
        }
        approach(at)
      }
      if (!fingers.current) timer = setTimeout(settle, 170)
    }
    function zone(e) {
      return !document.querySelector('dialog[open]') &&
        (gesture.current != null || e.target.closest?.(inside ? '.room-scene' : '.plan-map'))
    }
    function wheel(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !zone(e) ||
          Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      if (!inside && !show && document.documentElement.scrollHeight > innerHeight + 2) return
      if (gesture.current == null && (inside ? e.deltaY > 0 : e.deltaY < 0)) return
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
      scrub((gesture.current ?? position.current) + delta / 440)
    }
    function touch(e) {
      if (e.touches.length !== 2 || !zone(e)) return
      if (e.cancelable) e.preventDefault()
      const span = distance(e.touches)
      if (!fingers.current) fingers.current = { span, start:position.current }
      else scrub(fingers.current.start + (span - fingers.current.span) / Math.min(innerWidth*.45, 235))
    }
    function release(e) {
      if (!fingers.current || e.touches.length >= 2) return
      fingers.current = null
      if (e.type === "touchcancel") { gesture.current = null; abort() }
      else settle()
    }
    function abort() {
      if (!scene) return
      clear()
      fingers.current = gesture.current = null
      position.current = origin
      setShow(inside)
    }
    function key(e) {
      if (!scene) return
      if (room?.hasAttribute('data-settled')) {
        finish(origin)
        return
      }
      if (e.key === 'Escape' && gesture.current != null) {
        e.preventDefault()
        abort()
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        finish(gesture.current == null ? origin : 1 - origin)
      }
    }
    if (committed.current) {
      committed.current = false
      const target = inside ? room : screen.current.parentElement
      target?.focus({ preventScroll:true })
    }
    if (room && gesture.current != null) scrub(gesture.current)
    else if (room && position.current !== origin) {
      travel(origin)
    } else if (!inside && show) setShow(false)

    function interrupt() {
      if (scene && gesture.current == null) finish(origin)
    }
    const events = { pointerdown:interrupt, wheel, touchstart:touch, touchmove:touch, touchend:release, touchcancel:release, keydown:key, resize:abort }
    for (const [type, handler] of Object.entries(events)) window.addEventListener(type, handler, { passive:false, capture:true })
    reduced.addEventListener('change', abort)
    return () => {
      clear()
      for (const [type, handler] of Object.entries(events)) window.removeEventListener(type, handler, true)
      reduced.removeEventListener('change', abort)
    }
  }, [inside, show, paused])
  return { screen, layer, show }
}
