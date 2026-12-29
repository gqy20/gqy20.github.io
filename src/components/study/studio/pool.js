import { msg } from '../../../i18n/terminal.js'
// Equal-mass discs. One tick moves a ball by less than half a radius.
const radius = 14
const left = 36,
  right = 684,
  top = 34,
  bottom = 356
export const pockets = [top, bottom].flatMap((y) => [left, 360, right].map((x) => [x, y]))
export const tables = [
  [
    [158, 212],
    [325, 98],
    [456, 188],
    [330, 278],
  ],
  [
    [196, 144],
    [301, 110],
    [428, 209],
    [343, 303],
  ],
  [
    [506, 202],
    [399, 121],
    [338, 196],
    [345, 292],
  ],
  [
    [228, 254],
    [433, 95],
    [325, 197],
    [353, 297],
  ],
]
const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b)
const toward = ([x, y], [a, b], length) => {
  const scale = length / Math.hypot(a - x, b - y)
  return [x + (a - x) * scale, y + (b - y) * scale]
}

// Plan from the pocket backwards to the contact point on the object ball.
export function proposals(table) {
  const [cue] = table
  const plans = []
  for (const [id, ball] of table.entries()) {
    if (!id) continue
    for (const pocket of pockets) {
      const ghost = toward(ball, pocket, -2 * radius)
      const angle = Math.atan2(ghost[1] - cue[1], ghost[0] - cue[0])
      const alignment = Math.cos(angle - Math.atan2(pocket[1] - ball[1], pocket[0] - ball[0]))
      if (alignment < 0.45) continue
      const plan = {
        id,
        angle,
        ghost,
        pocket,
        alignment,
        travel: distance(cue, ghost) + distance(ball, pocket),
      }
      plans.push(plan)
    }
  }
  const possible = plans.filter((plan) => shoot(table, plan, 0).score > 0)
  const options = possible.length > 1 ? possible : plans
  const direct = options.slice().sort((a, b) => b.alignment - a.alignment)[0]
  const others = options.filter((p) => p.id !== direct.id)
  const short = (others.length ? others : plans.filter((p) => p !== direct))
    .slice()
    .sort((a, b) => a.travel - b.travel)[0]
  return [direct, short]
}

export function shoot(table, plan, error) {
  const balls = table.map(([x, y]) => ({ x, y, vx: 0, vy: 0, sunk: false }))
  const angle = plan.angle + (error * Math.PI) / 180
  balls[0].vx = Math.cos(angle) * 6
  balls[0].vy = Math.sin(angle) * 6
  const snapshot = () => balls.map((b) => (b.sunk ? null : [b.x, b.y]))
  const frames = [snapshot()]
  const events = []
  let closest = Infinity
  let actualPocket
  const record = (tick, text) => events.push({ frame: Math.ceil(tick / 2) + 1, text })
  for (let t = 0; t < 500; t++) {
    for (const [id, b] of balls.entries()) {
      if (b.sunk) continue
      b.x += b.vx
      b.y += b.vy
      if (id === plan.id) closest = Math.min(closest, distance([b.x, b.y], plan.pocket))
      const hole = pockets.find((p) => distance([b.x, b.y], p) < 22)
      if (hole) {
        if (id === plan.id) actualPocket = hole
        record(t, ballName(id) + msg('fellIntoThe') + pocketName(hole))
        b.sunk = true
        continue
      }
      for (const [axis, speed, lo, hi] of [
        ['x', 'vx', left + radius, right - radius],
        ['y', 'vy', top + radius, bottom - radius],
      ]) {
        if (b[axis] < lo || b[axis] > hi) {
          b[axis] = Math.max(lo, Math.min(hi, b[axis]))
          record(
            t,
            ballName(id) +
              msg('hitThe') +
              (axis === 'x' ? (b[speed] < 0 ? msg('left') : msg('right')) : b[speed] < 0 ? msg('top') : msg('bottom')) +
              msg('cushion'),
          )
          b[speed] *= -0.83
        }
      }
      b.vx *= 0.994
      b.vy *= 0.994
    }
    for (const [i, a] of balls.entries()) {
      if (a.sunk) continue
      for (const b of balls.slice(i + 1)) {
        if (b.sunk) continue
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy)
        if (!d || d >= 2 * radius) continue
        const nx = dx / d,
          ny = dy / d
        const impulse = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny)
        if (impulse > 0) record(t, ballName(i) + msg('hit') + ballName(balls.indexOf(b)))
        const overlap = (2 * radius - d) / 2
        a.x -= nx * overlap
        a.y -= ny * overlap
        b.x += nx * overlap
        b.y += ny * overlap
        a.vx -= nx * impulse
        a.vy -= ny * impulse
        b.vx += nx * impulse
        b.vy += ny * impulse
      }
    }
    if (t % 2 === 0) frames.push(snapshot())
    if (balls.every((b) => b.sunk || Math.hypot(b.vx, b.vy) < 0.35)) break
  }
  frames.push(snapshot())
  const score = balls[0].sunk ? -1 : balls.slice(1).filter((b) => b.sunk).length
  const outcome = balls[0].sunk
    ? msg('scratchOnePointDeducted')
    : actualPocket
      ? actualPocket === plan.pocket
        ? msg('targetBallPocketedAsPlanned')
        : msg('theTargetWentIntoThe') + pocketName(actualPocket) + msg('period')
      : msg('closestPoint') + (closest / (radius * 2)).toFixed(1) + msg('distanceToPocket')
  return { frames, score, events, outcome }
}

// Estimate drift from the observed cue ball path, not from the slider.
// Both passes use the same table and the same systematic error.
export function relayShots(table, plan, error) {
  const first = shoot(table, plan, error)
  const [x, y] = first.frames[0][0]
  const [a, b] = first.frames[1][0]
  const drift = Math.atan2(b - y, a - x) - plan.angle
  const measured = Math.round((Math.atan2(Math.sin(drift), Math.cos(drift)) * 1800) / Math.PI) / 10 || 0
  const second = shoot(table, { ...plan, angle: plan.angle - (measured * Math.PI) / 180 }, error)
  return { attempts: [first, second], measured }
}

function ballName(i) {
  return i ? msg('numberedBall', { id: i }) : msg('cueBall')
}
export function pocketName([x, y]) {
  return (
    (x === left ? msg('left') : x === right ? msg('right') : '') + (y === top ? msg('top') : msg('bottom')) + (x === 360 ? msg('sidePocket') : msg('cornerPocket'))
  )
}
export function routeInfo(plan) {
  const cut = (Math.acos(Math.max(-1, Math.min(1, plan.alignment))) * 180) / Math.PI
  return msg('routeName', { id: plan.id, pocket: pocketName(plan.pocket), angle: cut.toFixed(1) })
}
