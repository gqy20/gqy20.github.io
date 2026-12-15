import { useLayoutEffect, useRef, useState } from 'react'
import { scenes } from './scenes.js'

const hints = {
  maze: '点击通道移动终点 · 粉色为目标',
  sky: '拖动旋转 · 滚轮缩放 · 点亮星座',
  bonsai: '移动吹风 · 点击换季',
  sand: '按住拖动 · 放置材料',
  swarm: '移动指针 · 引导群体',
  life: '拖动画细胞 · 空格暂停',
}

export default function Playground({ job }) {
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
    let view, scale, left, top
    function paint(dt = 0) {
      time += dt
      ctx.resetTransform()
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.setTransform(scale, 0, 0, scale, left, top)
      scene.paint(time, pointer, dt, media.matches && stopped, view)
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
      if (key === '单步') {
        stopped = true
        sync()
      }
      scene.controls[key](time)
      paint()
    }
    function keydown(e) {
      if (e.code !== 'Space' || e.repeat || e.target.closest?.('button,textarea,input')) return
      e.preventDefault()
      control.current('pause')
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
    const terminal = el.closest('.sh-job')
    terminal.addEventListener('keydown', keydown)
    media.addEventListener('change', preference)
    sync()
    return () => {
      clearInterval(timer)
      observer.disconnect()
      for (const [type, fn] of Object.entries(events)) el.removeEventListener(type, fn)
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', sync)
      terminal.removeEventListener('keydown', keydown)
    }
  }, [job])
  if (!buttons) return <pre role="alert">画布不可用，请更换浏览器后再试。</pre>
  return (
    <div className="sh-sandbox" data-effect={job.experiment}>
      <canvas ref={canvas} width="800" height="420" aria-label={job.experiment + ' · ' + hint} />
      <div className="q-stage-controls">
        {buttons.map((k) => (
          <button key={k} onClick={() => control.current(k)}>
            {k}
          </button>
        ))}
        <button onClick={() => control.current('pause')}>{paused ? '继续' : '暂停'}</button>
      </div>
      <small>{hint}</small>
    </div>
  )
}
