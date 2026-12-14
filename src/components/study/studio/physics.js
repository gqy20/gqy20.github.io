export function randomSeed(seed) {
  let n = 2166136261
  for (const ch of String(seed)) n = Math.imul(n ^ ch.codePointAt(0), 16777619)
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export function sandGrid(w, h) {
  const cells = new Uint8Array(w * h)
  function step() {
    const dir = Math.random() < 0.5 ? 1 : -1
    for (let y = h - 2; y >= 0; y--) {
      for (let j = 0; j < w; j++) {
        const x = dir > 0 ? j : w - j - 1
        const i = y * w + x,
          type = cells[i]
        if (!type || type === 3) continue
        const side = Math.random() < 0.5 ? -1 : 1
        const move = (dx, dy) => {
          if (x + dx < 0 || x + dx >= w) return false
          const to = i + dy * w + dx
          if (cells[to] && !(type === 1 && cells[to] === 2)) return false
          cells[i] = cells[to]
          cells[to] = type
          return true
        }
        if (move(0, 1) || move(side, 1) || move(-side, 1)) continue
        if (type === 2) move(-dir, 0)
      }
    }
  }
  return { cells, step }
}

export function lifeStep(grid, w, h) {
  const next = new Uint8Array(w * h)
  for (let i = 0; i < grid.length; i++) {
    const x = i % w,
      y = Math.floor(i / w)
    let count = 0
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (dx || dy) count += grid[((y + dy + h) % h) * w + ((x + dx + w) % w)]
      }
    next[i] = Number(count === 3 || (grid[i] && count === 2))
  }
  return next
}

export function flock(count, seed) {
  const random = randomSeed(seed)
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2.4,
      r = random() * 0.35
    return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, vx: random() - 0.5, vy: random() - 0.5 }
  })
}

// Accumulate separation, alignment and cohesion from the same frame.
export function fly(birds, pointer, mode) {
  const output = []
  for (const bird of birds) {
    let vx = bird.vx,
      vy = bird.vy,
      n = 0,
      dx = 0,
      dy = 0
    for (const b of birds) {
      if (b === bird) continue
      const x = b.x - bird.x,
        y = b.y - bird.y,
        d = x * x + y * y
      if (d > 0.016) continue
      n++
      const repel = d < 0.0008 ? 0.003 / (d + 0.0001) : 0
      dx += x * (0.6 - repel) + (b.vx - vx) * 0.075
      dy += y * (0.6 - repel) + (b.vy - vy) * 0.075
    }
    vx += dx / (n || 1)
    vy += dy / (n || 1)
    const px = pointer.x - bird.x,
      py = pointer.y - bird.y
    const f = mode === 'predator' ? -0.014 / (0.016 + px * px + py * py) : mode === 'follow' ? 0.21 : 0.017
    vx += px * f
    vy += py * f
    if (mode === 'chaos') {
      vx += Math.random() * 0.6 - 0.3
      vy += Math.random() * 0.6 - 0.3
    }
    if (bird.x < 0.08) vx += 0.16
    if (bird.x > 0.92) vx -= 0.16
    if (bird.y < 0.08) vy += 0.16
    if (bird.y > 0.92) vy -= 0.16
    const speed = Math.max(0.2, Math.hypot(vx, vy))
    vx /= speed
    vy /= speed
    output.push({ vx, vy, x: (bird.x + vx * 0.006 + 1) % 1, y: (bird.y + vy * 0.006 + 1) % 1 })
  }
  return output
}
