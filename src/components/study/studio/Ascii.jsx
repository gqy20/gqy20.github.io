import { msg } from '../../../i18n/terminal.js'
import { useLayoutEffect, useRef } from 'react'

// Project a rotating torus onto a character grid, retaining the nearest
// illuminated surface in each cell. Cells are about twice as tall as wide.
function donut(cols, rows, t, pointer) {
  const radius = Math.min(rows, cols / 2)
  const ink = '.,:;irsXA253hMH@'
  const depth = new Float32Array(cols * rows)
  const cells = Array(cols * rows).fill(' ')
  const pitch = 0.8 + t * 0.68 + pointer.y * 2
  const roll = t * 0.43 + pointer.x * 3
  const ca = Math.cos(pitch),
    sa = Math.sin(pitch)
  const cb = Math.cos(roll),
    sb = Math.sin(roll)
  for (let u = 0; u < Math.PI * 2; u += 0.065) {
    const cu = Math.cos(u),
      su = Math.sin(u)
    for (let v = 0; v < Math.PI * 2; v += 0.025) {
      const cv = Math.cos(v),
        sv = Math.sin(v)
      const x = (2 + cu) * cv,
        y = (2 + cu) * sv
      const z = 1 / (8 - y * sa - su * ca)
      const projected = y * ca - su * sa
      const col = Math.floor(cols / 2 + radius * 2 * (x * cb - projected * sb) * z)
      const row = Math.floor(rows / 2 - radius * (x * sb + projected * cb) * z)
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue
      const i = row * cols + col
      if (depth[i] >= z) continue
      depth[i] = z
      const nx = cu * cv,
        ny = cu * sv * ca - su * sa,
        nz = cu * sv * sa + su * ca
      const light = -0.45 * (nx * cb - ny * sb) + 0.65 * (nx * sb + ny * cb) + 0.6 * nz
      cells[i] = ink[Math.max(0, Math.min(ink.length - 1, Math.round(4 + 11 * light)))]
    }
  }
  return Array.from({ length: rows }, (_, i) => cells.slice(i * cols, (i + 1) * cols).join('')).join('\n')
}

function rain(cols, rows, t, pointer) {
  const wind = pointer.x * 0.65
  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      const lane = x - Math.round(y * wind)
      const head = Math.floor(t * (7 + Math.cos(lane * 3) * 4) + lane * lane * 7)
      const gap = (head - y + 300) % (rows + 8)
      if (gap > 7) return ' '
      if (gap === 0) return String.fromCharCode(65 + ((head + 26) % 26))
      return '|!:::..'[gap - 1]
    }).join(''),
  ).join('\n')
}

function cat(cols, rows, t, pointer) {
  const x = Math.round((cols - 12) * (pointer.x + 0.5))
  const y = Math.round((rows - 4) * (pointer.y + 0.5))
  const eyes = t % 3.5 < 0.15 ? '-.-' : 'o.o'
  const tail = Math.sin(t * 4) > 0 ? ')' : '~'
  const body = [' /\\_/\\', '( ' + eyes + ' )', ' > ^ <__' + tail, '  U U']
  return '\n'.repeat(y) + body.map((row) => ' '.repeat(x) + row).join('\n')
}

// The classic transposition of "ls": a tiny train crosses the prompt.
function train(cols, rows, t) {
  const smoke = Math.floor(t * 4) % 2 ? '     .   o  O' : '    o   O  .'
  const wheels = Math.floor(t * 9) % 2 ? '  (o)=(o)=(o)    o---o' : '  (o)-(o)-(o)    o===o'
  const body = [smoke, '    _      ____', '   | |____| []|  ______', '  /___STEAM___|_|  ls  |', wheels]
  const x = cols - ((Math.floor(t * 29) + Math.floor(cols * 0.75)) % (cols + 26))
  return body
    .map((line) => (' '.repeat(Math.max(0, x)) + line.slice(Math.max(0, -x))).slice(0, cols))
    .join('\n')
}
const effects = { donut, rain, cat, sl: train }
const labels = {
  sl: msg('trainLabel'),
  donut: msg('donutHint'),
  rain: msg('rainHint'),
  cat: msg('catHint'),
}

export default function Ascii({ name, compact = false, fullscreen = false, keyboard }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = { x: 0, y: 0 }
    let paused = reduced.matches
    let timer,
      time = 0
    let cols, rows
    function paint() {
      el.textContent = effects[name](cols, rows, time, pointer)
    }
    function size() {
      cols = compact || window.innerWidth <= 590 ? 36 : 72
      rows = cols / 2
      if (!fullscreen || !el.clientWidth) return
      const style = getComputedStyle(el)
      // Measure actual glyph advance (including system font fallback).
      const probe = document.createElement('span')
      probe.style.position = 'absolute'
      probe.style.width = 'max-content'
      probe.textContent = '0123456789'
      el.append(probe)
      const advance = probe.getBoundingClientRect().width / 10
      probe.remove()
      if (advance > 0) cols = Math.max(14, Math.floor(el.clientWidth / advance))
      rows = Math.max(6, Math.floor(el.clientHeight / parseFloat(style.lineHeight)))
    }
    function move(e) {
      const rect = el.getBoundingClientRect()
      pointer.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) - 0.5
      pointer.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) - 0.5
      if (paused) paint()
    }
    function sync() {
      clearInterval(timer)
      if (document.hidden) return
      size()
      paint()
      if (!paused)
        timer = setInterval(() => {
          time += 0.06
          paint()
        }, 60)
    }
    function preference() {
      paused = reduced.matches
      sync()
    }
    if (keyboard)
      keyboard.current = (key, event) => {
        if (key === ' ' || key === 'Enter') {
          if (!event.repeat) {
            paused = !paused
            sync()
          }
          return true
        }
        const direction = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
          key
        ]
        if (!direction) return false
        const [dx, dy] = direction
        pointer.x = Math.max(-0.5, Math.min(0.5, pointer.x + dx * 0.065))
        pointer.y = Math.max(-0.5, Math.min(0.5, pointer.y + dy * 0.065))
        if (name === 'sl' || name === 'rain') time = (time + 1000 + (dx - dy) * 0.18) % 1000
        paint()
        return true
      }
    sync()
    document.fonts?.addEventListener?.('loadingdone', sync)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('resize', sync)
    reduced.addEventListener('change', preference)
    return () => {
      clearInterval(timer)
      document.fonts?.removeEventListener?.('loadingdone', sync)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', move)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('resize', sync)
      reduced.removeEventListener('change', preference)
      if (keyboard) keyboard.current = null
    }
  }, [name, compact, fullscreen, keyboard])
  return <pre className={'sh-art ' + name} ref={ref} role="img" aria-label={labels[name]} />
}
