import { msg } from '../../../i18n/terminal.js'
import { randomSeed } from './physics.js'

const side = 21
const moves = [-1, 1, side, -side]
const start = side + 1
const end = side * side - side - 2

// Carve a connected maze, then open a few shortcuts so the two
// searches can trade a shorter route for fewer visited cells.
export function mazeMap(seed) {
  const rng = randomSeed(seed)
  const paths = new Set([start]),
    stack = [start]
  while (stack.length) {
    const cell = stack.at(-1)
    const options = moves.filter((m) => {
      const next = cell + 2 * m
      return (
        next >= side &&
        next < side * (side - 1) &&
        Math.abs((next % side) - (cell % side)) <= 2 &&
        !paths.has(next)
      )
    })
    if (!options.length) {
      stack.pop()
      continue
    }
    const m = options[Math.floor(rng() * options.length)]
    paths.add(cell + m).add(cell + 2 * m)
    stack.push(cell + 2 * m)
  }
  for (let i = start; i < end; i++) {
    if (
      ![0, side - 1].includes(i % side) &&
      rng() < 0.055 &&
      moves.some((m) => paths.has(i + m) && paths.has(i - m))
    )
      paths.add(i)
  }
  return paths
}

export function solveMaze(paths, goal, greedy) {
  const distance = (i) =>
    Math.abs((i % side) - (goal % side)) + Math.abs(Math.floor(i / side) - Math.floor(goal / side))
  const queue = [start],
    parent = new Map([[start, null]]),
    visits = []
  while (queue.length) {
    if (greedy) queue.sort((a, b) => distance(a) - distance(b))
    const cell = queue.shift()
    visits.push(cell)
    if (cell === goal) break
    for (const m of moves) {
      const next = cell + m
      if (paths.has(next) && !parent.has(next)) {
        parent.set(next, cell)
        queue.push(next)
      }
    }
  }
  const path = []
  for (let cell = goal; cell != null; cell = parent.get(cell)) path.push(cell)
  return { visits, path: path.reverse() }
}

export function maze(ctx, opt) {
  let seed = opt.seed ?? Date.now(),
    map = mazeMap(seed),
    goal = end,
    step = 0
  const plan = () => [solveMaze(map, goal, false), solveMaze(map, goal, true)]
  let routes = plan()
  return {
    controls: {
      restartMaze: () => (step = 0),
      newMaze: () => {
        seed = Date.now()
        map = mazeMap(seed)
        goal = end
        routes = plan()
        step = 0
      },
      finishMaze: () => (step = 500),
    },
    tap(p, view) {
      const x = Math.floor(((((view?.width || 800) * p.x) % 400) - 21) / 17)
      const y = Math.floor(((((view?.height || 420) * p.y) % 420) - 39) / 17)
      if (x < 0 || x >= side || !map.has(y * side + x)) return
      goal = y * side + x
      routes = plan()
      step = 0
    },
    paint(t, p, dt, reduced, view) {
      step += dt * 35
      if (reduced) step = 500
      routes.forEach(({ visits, path }, i) => {
        const hue = i ? '#ffbc80' : '#84e8d2'
        const count = Math.min(visits.length, Math.floor(step))
        const done = count === visits.length
        ctx.save()
        ctx.translate(view?.portrait ? 21 : i * 400 + 21, view?.portrait ? i * 420 + 39 : 39)
        const dot = (cell, color, pad = 1) => {
          ctx.fillStyle = color
          ctx.fillRect(
            (cell % side) * 17 + pad,
            Math.floor(cell / side) * 17 + pad,
            17 - 2 * pad,
            17 - 2 * pad,
          )
        }
        ctx.font = '18px monospace'
        ctx.fillStyle = hue
        ctx.fillText(i ? msg('greedy') : msg('bfs'), 0, -10)
        ctx.font = '15px monospace'
        ctx.fillText(msg('visited') + count + (done ? msg('pathLength') + (path.length - 1) : ''), 175, -10)
        for (const cell of map) dot(cell, '#30434e')
        for (let k = 0; k < count; k++) dot(visits[k], hue + '77')
        if (done) for (const cell of path) dot(cell, hue, 3)
        dot(start, '#fff')
        if (!done && count) dot(visits[count - 1], hue)
        dot(goal, '#eb7891')
        ctx.restore()
      })
    },
  }
}
