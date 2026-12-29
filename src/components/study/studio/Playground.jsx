import { msg } from '../../../i18n/terminal.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { scenes } from './scenes.js'

const hints = {
  maze: msg('mazeHint'),
  sky: msg('skyHint'),
  bonsai: msg('treeHint'),
  sand: msg('sandHint'),
  swarm: msg('swarmHint'),
  life: msg('lifeHint'),
}

export default function Playground({ job, keyboard }) {
  const canvas = useRef(null)
  const control = useRef(null)
  const [buttons, setButtons] = useState([])
  const [paused, setPaused] = useState(false)
  const hint = hints[job.experiment] || hints.sky
  useLayoutEffect(() => {
    const el = canvas.current,
      ctx = el.getContext('2d')
    if (!ctx) {
      setButtons(null)
      return
    }
    const aspect = Math.max(1, el.clientHeight - 170) / Math.max(1, el.clientWidth)
    const scene = scenes[job.experiment](ctx, job.options, aspect)
    setButtons(Object.keys(scene.controls))
    const pointer = { x: 0.5, y: 0.5, down: false }
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let stopped = media.matches,
      time = 0,
      timer,
      start
    // Keep one simulation alive across resizes. Free fields use the entire
    // viewport, fixed grids use a uniform scale and the same inverse for input.
    const fluid = ['sky', 'stars', 'swarm'].includes(job.experiment)
    let view,
      scale,
      left,
      top,
      cursor = false
    function paint(dt = 0) {
      time += dt
      ctx.resetTransform()
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.setTransform(scale, 0, 0, scale, left, top)
      scene.paint(time, pointer, dt, media.matches && stopped, view)
      if (cursor) {
        ctx.save()
        ctx.setTransform(scale, 0, 0, scale, left, top)
        ctx.beginPath()
        ctx.arc(pointer.x * view.width, pointer.y * view.height, 8, 0, Math.PI * 2)
        ctx.strokeStyle = '#071621'
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.strokeStyle = '#ffdd93'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      }
    }
    function resize() {
      const width = el.clientWidth || 800
      const height = el.clientHeight || 420
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 3000 / Math.max(width, height))
      el.width = Math.round(width * ratio)
      el.height = Math.round(height * ratio)
      const portrait = job.experiment === 'maze' && height > width * 1.2
      const available = Math.max(height * 0.55, height - 170)
      if (fluid) {
        scale = ratio * Math.min(1.6, Math.max(0.8, Math.min(width / 920, height / 580)))
        view = { width: el.width / scale, height: el.height / scale }
      } else {
        view =
          scene.bounds || (portrait ? { width: 400, height: 840, portrait } : { width: 800, height: 420 })
        scale = ratio * Math.min(width / view.width, available / view.height)
      }
      left = (el.width - view.width * scale) / 2
      top = (el.height - view.height * scale) / 2
      paint()
    }
    function sync() {
      clearInterval(timer)
      setPaused(stopped)
      paint()
      let last = performance.now()
      if (!stopped && !document.hidden)
        timer = setInterval(() => {
          const now = performance.now()
          paint(Math.min(0.2, (now - last) / 1000))
          last = now
        }, 1000 / 30)
    }
    function move(e) {
      cursor = false
      const r = el.getBoundingClientRect()
      const old = { ...pointer }
      const x = (((e.clientX - r.left) / r.width) * el.width - left) / (scale * view.width)
      const y = (((e.clientY - r.top) / r.height) * el.height - top) / (scale * view.height)
      pointer.x = Math.max(0, Math.min(0.9999, x))
      pointer.y = Math.max(0, Math.min(0.9999, y))
      if (pointer.down) scene.drag?.(pointer, old)
      if (stopped) paint()
      return x >= 0 && x < 1 && y >= 0 && y < 1
    }
    function down(e) {
      if (e.isPrimary === false || !move(e)) return
      el.closest('.q-stage')?.focus({ preventScroll: true })
      pointer.down = true
      start = { ...pointer }
      el.setPointerCapture(e.pointerId)
      scene.drag?.(pointer)
      paint()
    }
    function up(e) {
      if (e.isPrimary === false) return
      if (start && e.type === 'pointerup' && Math.hypot(pointer.x - start.x, pointer.y - start.y) < 0.015)
        scene.tap?.(pointer, view)
      start = null
      pointer.down = false
      paint()
    }
    function zoom(e) {
      if (!scene.wheel) return
      e.preventDefault()
      scene.wheel(e.deltaY)
      paint()
    }
    control.current = (key) => {
      if (key === 'pause') {
        stopped = !stopped
        sync()
        return
      }
      if (key === 'step') {
        stopped = true
        sync()
      }
      scene.controls[key](time)
      paint()
    }
    keyboard.current = (key, event) => {
      const sky = ['sky', 'stars'].includes(job.experiment)
      const maze = job.experiment === 'maze'
      const direction = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key]
      const command = Object.keys(scene.controls)[Number(key) - 1]
      if (key === ' ') {
        if (!event.repeat) control.current('pause')
      } else if (command) control.current(command)
      else if (scene.wheel && ['+', '=', '-'].includes(key)) {
        scene.wheel(key === '-' ? 150 : -150)
      } else if (direction) {
        const [dx, dy] = direction
        if (maze && !cursor) {
          pointer.x = (21 + 1.5 * 17) / view.width
          pointer.y = (39 + 1.5 * 17) / view.height
        }
        cursor = true
        const old = { ...pointer }
        const clamp = (n) => Math.min(0.9999, Math.max(0, n))
        const distance = maze ? 17 : event.shiftKey ? 7 : 21
        pointer.x = clamp(old.x + (distance * dx) / view.width)
        pointer.y = clamp(old.y + (distance * dy) / view.height)
        if (sky) {
          if (dx) scene.drag({ x: old.x + dx * 0.045 }, old)
          if (dy) scene.wheel(dy * 100)
        } else if (event.shiftKey) scene.drag?.(pointer, old)
      } else if (key === 'Enter') {
        cursor = true
        if (scene.tap) scene.tap(pointer, view)
        else if (scene.drag) scene.drag(pointer)
        else control.current('follow')
      } else return false
      paint()
      return true
    }
    function preference() {
      stopped = media.matches
      sync()
    }
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, wheel: zoom }
    for (const [type, fn] of Object.entries(events)) el.addEventListener(type, fn, { passive: false })
    document.addEventListener('visibilitychange', sync)

    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    media.addEventListener('change', preference)
    sync()
    return () => {
      clearInterval(timer)
      observer.disconnect()
      for (const [type, fn] of Object.entries(events)) el.removeEventListener(type, fn)
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', sync)
      keyboard.current = null
    }
  }, [job])
  if (!buttons) return <pre role="alert">{msg('canvasUnavailableTryAnotherBrowser')}</pre>
  return (
    <div className="sh-sandbox" data-effect={job.experiment}>
      <canvas ref={canvas} width="800" height="420" aria-label={job.experiment + ' · ' + hint} />
      <div className="q-stage-controls">
        {buttons.map((k) => (
          <button
            key={k}
            data-shortcut={buttons.indexOf(k) + 1}
            aria-keyshortcuts={String(buttons.indexOf(k) + 1)}
            aria-label={msg(k)}
            onClick={() => control.current(k)}
          >
            {msg(k)}
          </button>
        ))}
        <button onClick={() => control.current('pause')}>{paused ? msg('resume') : msg('pause')}</button>
      </div>
      <small>{hint}</small>
    </div>
  )
}
