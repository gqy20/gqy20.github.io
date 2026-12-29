import { msg } from '../../../i18n/terminal.js'
// A miniature deduction game. Every speaker tells the truth except one wolf.
// Statements name the set of suspects consistent with their claim.
export const names = [msg('qinghe'), msg('aMo'), msg('andeng'), msg('jupiter'), msg('xiaoman')]
const seats = names.map((_, i) => i)
function shuffle() {
  const order = [...seats]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function newCase() {
  const [wolf, a, b, c, d] = shuffle()
  const pairs = Math.random() < 0.5
  const claims = [
    { by: wolf, suspects: pairs ? [a, b] : [a] },
    { by: a, suspects: seats.filter((x) => x !== b) },
    { by: b, suspects: [wolf, c] },
    { by: c, suspects: [a, wolf] },
    { by: d, suspects: seats.filter((x) => x !== c) },
  ]
  return { claims: shuffle().map((i) => claims[i]), count: 1, running: true, pick: null, revealed: false }
}

export function statement({ suspects }) {
  if (suspects.length === 4) return names[seats.find((i) => !suspects.includes(i))] + msg('isInnocent')
  return suspects.map((i) => names[i]).join(msg('comma')) + (suspects.length === 1 ? msg('councilIsTheWolf') : msg('suspectList'))
}

export function candidates(claims) {
  return seats.filter((seat) => claims.every(({ by, suspects }) => suspects.includes(seat) === (seat !== by)))
}

// Two independent passes, then intersect their answers. No hidden role needed.
export function review(claims) {
  const groups = [0, 1].map((parity) => candidates(claims.filter((_, i) => i % 2 === parity)))
  return { groups, shared: groups[0].filter((i) => groups[1].includes(i)) }
}

export function traceClaims(claims) {
  let remaining = seats
  return claims.map((claim, index) => {
    const before = remaining
    remaining = candidates([...claims.slice(0, index), claim])
    const removed = before.filter((i) => !remaining.includes(i))
    return { remaining, removed }
  })
}

export function contradiction(claims, suspect) {
  if (suspect == null) return null
  const clash = claims.find(({ by, suspects }) => suspects.includes(suspect) !== (by !== suspect))
  if (!clash) return null
  const why =
    clash.by === suspect ? msg('mustLie') : names[clash.by] + msg('falseStatement')
  return { by: clash.by, text: msg('if') + names[suspect] + msg('wolfCondition') + why }
}
