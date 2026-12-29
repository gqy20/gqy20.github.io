import { msg } from '../../../i18n/terminal.js'
import { maze } from './maze.js'
import { randomSeed, fly, flock, lifeStep, sandGrid } from './physics.js'
import { lastVisit, saveVisit } from '../visits.js'

const mint = '#87e5c4',
  gold = '#fcbd77',
  blue = '#89c6ff'
const tau = 2 * Math.PI
function line(ctx, x, y, a, b, color, width = 1) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(a, b)
  ctx.stroke()
}
function label(ctx, text, x, y, color, size = 15) {
  ctx.fillStyle = color
  ctx.font = size + 'px monospace'
  ctx.fillText(text, x, y)
}

function sky(ctx, opt) {
  const date = opt.date || new Date().toISOString().slice(0, 10)
  const rand = randomSeed(opt.seed || 'observatory')
  const stars = Array.from({ length: 1600 }, (_, i) => ({
    x: (rand() - 0.5) * 1450,
    y: (rand() - 0.5) * 1450,
    mag: rand() ** 6,
    id: i,
  }))
  const groups = [
    [
      msg('cat'),
      [
        [0, 0],
        [8, -42],
        [34, -13],
        [66, -18],
        [93, -51],
        [99, 1],
        [55, 30],
        [0, 0],
      ],
    ],
    [
      msg('studyStars'),
      [
        [0, 0],
        [36, -37],
        [85, -12],
        [90, 42],
        [17, 58],
        [0, 0],
      ],
    ],
    [
      msg('teacup'),
      [
        [0, 0],
        [80, 0],
        [66, 54],
        [18, 54],
        [0, 0],
        [0, 12],
        [-22, 16],
        [-17, 34],
        [9, 37],
      ],
    ],
  ]
  let angle = (((Date.parse(date) / 86400000) % 365.25) / 365.25) * tau
  let zoom = 1,
    meteor = !!opt.meteor,
    marked = !!opt.constellation,
    selected = 0
  const drag = (p, old) => {
    if (old) angle += (p.x - old.x) * 3
  }
  return {
    controls: {
      constellations: () => (marked = !marked),
      meteor: () => (meteor = !meteor),
      '＋': () => (zoom = Math.min(2.8, zoom * 1.18)),
      '－': () => (zoom = Math.max(0.72, zoom / 1.18)),
    },
    drag,
    wheel: (dy) => (zoom = Math.max(0.72, Math.min(2.8, zoom * Math.exp(-dy * 0.001)))),
    tap: (p) => {
      selected = p.x < 0.34 ? 0 : p.x > 0.65 ? 2 : 1
      marked = true
    },
    paint(t, p, dt, reduced, view) {
      const { width: w, height: h } = view || { width: 800, height: 420 }
      const unit = Math.hypot(w, h) / 900
      angle += dt * 0.004 * (opt.speed || 1)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      const density = view ? Math.min(stars.length, Math.round(unit * 930)) : 720
      for (let i = 0; i < density; i++) {
        const star = stars[i]
        const x = unit * zoom * (star.x * c - star.y * s),
          y = unit * zoom * (star.y * c + star.x * s)
        if (Math.abs(x) > w / 2 + 8 || Math.abs(y) > h / 2 + 8) continue
        const near = Math.hypot(x + w / 2 - p.x * w, y + h / 2 - p.y * h) < 16
        ctx.globalAlpha = near ? 1 : 0.48 + 0.26 * Math.sin(star.id + t * 1.3) + 0.23 * star.mag
        if (view && (near || star.mag > 0.8)) {
          ctx.fillStyle = near ? '#ffe3a733' : '#8bc9ff18'
          ctx.beginPath()
          ctx.arc(x + 5, y - 5, near ? 16 : 9, 0, tau)
          ctx.fill()
        }
        label(
          ctx,
          near ? '✦' : star.mag > 0.65 ? '✧' : star.mag > 0.25 ? '+' : '·',
          x,
          y,
          near ? gold : star.id % 3 ? blue : '#fff4d9',
          near ? 25 : 12 + star.mag * 10,
        )
        if (near) label(ctx, 'S-' + star.id, x + 19, y - 12, gold)
      }
      ctx.restore()
      if (marked)
        groups.forEach(([name, points], i) => {
          const x = (w * (i + 0.5)) / 3 - 44,
            y = h * [0.36, 0.59, 0.31][i],
            color = i === selected ? gold : mint
          points.forEach(([a, b], n) => {
            if (n) line(ctx, x + a, y + b, x + points[n - 1][0], y + points[n - 1][1], color + '80')
            label(ctx, '✦', x + a - 7, y + b + 6, color, 18)
          })
          label(ctx, name, x + 5, y + 86, color, 17)
        })
      if (meteor)
        for (let i = 0; i < 5; i++) {
          const f = (t * 0.46 + i * 0.235) % 1
          const x = w * ((i * 0.217) % 1) + 155 - f * 270,
            y = h * (0.08 + 0.42 * f + (i % 3) * 0.12)
          ctx.globalAlpha = Math.sin(f * Math.PI) ** 4
          line(ctx, x, y, x + 90, y - 63, '#b2f7f799', 1.5)
          label(ctx, '✦', x - 8, y + 6, '#fff5cb', 20)
          ctx.globalAlpha = 1
        }
      if (!view) label(ctx, msg('starMap') + date, 14, 23, '#92b7ca')
      if (opt.seed && !opt.date && opt.seed !== 'now')
        label(ctx, opt.seed.slice(0, 38), 16, view ? h - 110 : 399, gold, 17)
    },
  }
}

function bonsai(ctx, opt) {
  let seed = opt.seed ?? lastVisit('bonsai')
  if (seed == null) {
    seed = String(Math.floor(Math.random() * 100000))
    saveVisit('bonsai', seed)
  }
  let growth = 0
  for (const key of ['plant', 'fern', 'vine', 'palm']) {
    try {
      growth += Math.min(5, Math.max(0, Number(JSON.parse(lastVisit(key))?.level) || 0))
    } catch {
      /* unavailable local record */
    }
  }
  const rand = randomSeed(seed)
  const seasons = [msg('spring'), msg('blossom'), msg('autumn'), msg('snow')]
  let season = opt.sakura
    ? 1
    : opt.autumn
      ? 2
      : opt.winter
        ? 3
        : [3, 1, 0, 2][Math.floor(((new Date().getMonth() + 1) % 12) / 3)]
  const palettes = [
    ['#54ad8f', '#94e5a0', '#d1eda1'],
    ['#f1a6bd', '#ffdfd3', '#ea829d'],
    ['#f17a4d', '#ffd474', '#df9b55'],
    ['#b6cddd', '#e1f4ff', '#7194aa'],
  ]
  const branches = [],
    leaves = []
  function sprout(x, y, a, len, d) {
    const endX = x + Math.sin(a) * len * 1.48,
      endY = y - Math.cos(a) * len
    branches.push({ x, y, endX, endY, d })
    if (d === 7) {
      for (let j = 0; j < 6 + growth * 0.35; j++)
        leaves.push([endX + (rand() - 0.5) * 49, endY + (rand() - 0.5) * 35, rand()])
      return
    }
    for (const sign of [-1, 1]) {
      const angle = a * 0.68 + sign * (0.28 + rand() * 0.72)
      sprout(endX, endY, angle, len * (0.68 + rand() * 0.21), d + 1)
    }
  }
  sprout(400, 355, (rand() - 0.5) * 0.32, 81, 0)
  let since = 0
  return {
    controls: { season: () => (season = (season + 1) % 4), regrow: (t) => (since = t) },
    tap: () => (season = (season + 1) % 4),
    paint(t, p, dt, reduced) {
      const age = reduced ? 11 : Math.min(11, (t - since) * 5 + 1)
      for (const { x, y, endX, endY, d } of branches) {
        const f = Math.max(0, Math.min(1, age - d))
        if (!f) continue
        const xx = x + f * (endX - x),
          yy = y + f * (endY - y)
        line(ctx, x, y, xx, yy, '#cd9569', Math.max(1, 14 - d * 2))
        line(ctx, x - 2, y, xx - 2, yy, '#f4c28b', Math.max(1, 6 - d))
      }
      for (const [x, y, r] of leaves) {
        if (age < 7 + 4 * r || (season === 3 && r < 0.8)) continue
        const shift = (p.x - 0.5) * r * 28 + Math.sin(t * 1.6 + y) * 3
        label(
          ctx,
          season === 3 ? '*' : r > 0.84 ? '✿' : r > 0.45 ? '&' : '%',
          x + shift,
          y,
          palettes[season][Math.floor(r * 3)],
          13 + r * 5,
        )
      }
      label(ctx, '╲━━━━━━━━━━━━━━╱', 270, 367, gold, 26)
      label(ctx, ' ╰────────────╯ ', 270, 392, gold, 26)
      label(
        ctx,
        seasons[season] + '  /  seed ' + String(seed).slice(0, 24) + msg('watering') + growth,
        12,
        24,
        '#a3bdba',
        16,
      )
    },
  }
}

function sand(ctx, opt, aspect = 0) {
  const w = 120,
    h = Math.max(63, Math.min(210, Math.round(120 * aspect)))
  const { cells, step } = sandGrid(w, h)
  let material = opt.water ? 2 : 1,
    credit = 0
  function brush(p, old) {
    const n = old ? Math.ceil(Math.hypot((p.x - old.x) * w, (p.y - old.y) * h)) + 1 : 1
    for (let i = 1; i <= n; i++) {
      const x = Math.floor((p.x + ((old?.x ?? p.x) - p.x) * (1 - i / n)) * w)
      const y = Math.floor((p.y + ((old?.y ?? p.y) - p.y) * (1 - i / n)) * h)
      for (let a = x - 2; a <= x + 2; a++)
        for (let b = y - 1; b <= y + 1; b++) {
          if (a >= 0 && a < w && b >= 0 && b < h) cells[b * w + a] = material
        }
    }
  }
  for (let y = 0; y < 13; y++) for (let x = 50 + y; x < 70 - y; x++) cells[x + y * w] = material
  for (let x = 20; x < 71; x++) cells[x + (27 + Math.floor(x / 6)) * w] = 3
  return {
    bounds: { width: 800, height: h * 6.66 },
    controls: {
      sand: () => (material = 1),
      water: () => (material = 2),
      stone: () => (material = 3),
      erase: () => (material = 0),
      clear: () => cells.fill(0),
    },
    drag: brush,
    paint(t, p, dt) {
      if (p.down) brush(p)
      credit += dt * 55 * (opt.moon ? 0.18 : Number(opt.gravity || 1))
      while (credit >= 1) {
        step()
        credit--
      }
      cells.forEach((v, i) => {
        if (!v) return
        ctx.fillStyle = v === 1 ? (i % 3 ? gold : '#fce3a9') : v === 2 ? blue : '#789497'
        ctx.fillRect((i % w) * 6.66, Math.floor(i / w) * 6.66, 6, 6)
      })
      label(ctx, [msg('erase'), msg('sand'), msg('water'), msg('stone')][material], 12, 24, mint, 17)
    },
  }
}

function swarm(ctx, opt) {
  let mode = opt.predator ? 'predator' : opt.chaos ? 'chaos' : opt.follow ? 'follow' : 'flock'
  let birds = flock(opt.count, opt.seed || 'studio')
  return {
    controls: {
      flock: () => (mode = 'flock'),
      follow: () => (mode = 'follow'),
      evade: () => (mode = 'predator'),
      chaos: () => (mode = 'chaos'),
    },
    paint(t, p, dt, reduced, view) {
      const { width: w, height: h } = view || { width: 800, height: 420 }
      if (dt) birds = fly(birds, p, mode)
      let best = 28,
        near = -1
      birds.forEach(({ x, y, vx, vy }, i) => {
        const a = x * w,
          b = y * h,
          d = Math.hypot(a - 800 * p.x, b - 420 * p.y)
        if (d < best) {
          best = d
          near = i
        }
        ctx.save()
        ctx.translate(a, b)
        ctx.rotate(Math.atan2(vy * h, vx * w))
        label(ctx, '›', -6, 6, i % 8 ? mint : gold, 22)
        ctx.restore()
      })
      label(ctx, mode + '   /   ' + birds.length, 14, view ? 70 : 25, '#e6ece9', 17)
      label(ctx, mode === 'predator' ? '✕' : '⊕', p.x * w - 9, p.y * h + 7, gold, 22)
      if (near >= 0)
        label(
          ctx,
          opt.members?.[near] || '#' + (near + 1),
          Math.min(w - 120, p.x * w + 12),
          Math.max(18, p.y * h - 10),
          gold,
        )
    },
  }
}

function life(ctx, opt, aspect = 0) {
  const w = 112,
    h = Math.max(58, Math.min(190, Math.round(112 * aspect)))
  let cells = new Uint8Array(w * h),
    age = 0
  if (opt.glider) for (const i of [1, w + 2, 2 * w, 2 * w + 1, 2 * w + 2]) cells[i + 8 * w + 8] = 1
  else if (opt.seed && !opt.random) {
    ctx.clearRect(0, 0, 800, 420)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.fillStyle = mint
    ctx.font = 'bold 25px monospace'
    ctx.fillText(String(opt.seed).slice(0, 18), w / 2, h / 2 + 7, w - 6)
    ctx.restore()
    const data = ctx.getImageData(0, 0, w, h).data
    cells = cells.map((_, i) => Number(data[i * 4 + 3] > 70))
  } else cells = cells.map(() => Number(Math.random() < 0.22))
  return {
    bounds: { width: 800, height: h * 7.1 },
    controls: { step: () => (cells = lifeStep(cells, w, h)), clear: () => cells.fill(0) },
    drag: (p) => (cells[Math.floor(p.y * h) * w + Math.floor(p.x * w)] = 1),
    paint(t, p, dt) {
      age += dt
      if (age > 0.15 && (!opt.seed || t > 1.7)) {
        cells = lifeStep(cells, w, h)
        age = 0
      }
      cells.forEach((v, i) => {
        if (v) label(ctx, '+', (i % w) * 7.1, Math.floor(i / w) * 7.1 + 7, mint, 10)
      })
    },
  }
}
export const scenes = { sky, stars: sky, bonsai, sand, swarm, life, maze }
