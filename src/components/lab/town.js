// One tick advances five minutes. Everything, including who met whom, is
// reconstructed from the clock and event log. Scrubbing never mutates history.
export const DAY = 132
export const places = [
  ['北苑', 'house'],
  ['图书馆', 'library'],
  ['西街', 'house'],
  ['工作室', 'office'],
  ['公园', 'park'],
  ['咖啡馆', 'cafe'],
  ['东街', 'house'],
  ['车站', 'station'],
  ['南苑', 'house'],
].map(([name, kind], id) => ({ id, name, kind, u: 1 + 2 * Math.floor(id / 3), v: 1 + (id % 3) * 2 }))

export const residents = [
  ['林舟', '图书管理员', 0, 1, 5, '#ffb049'],
  ['陈禾', '插画师', 2, 1, 4, '#e97258'],
  ['小满', '学生', 6, 1, 5, '#72c5fc'],
  ['阿南', '咖啡师', 8, 5, 4, '#ffcf71'],
  ['叶知', '建筑师', 2, 3, 1, '#aa87ea'],
  ['许诺', '花艺师', 0, 4, 7, '#64cba4'],
  ['苏木', '编辑', 8, 3, 5, '#fcc0ad'],
  ['晴子', '音乐人', 6, 7, 4, '#81bb79'],
  ['高远', '摄影师', 2, 4, 1, '#fc847f'],
  ['周然', '程序员', 0, 3, 7, '#78e0cc'],
].map(([name, role, home, job, hobby, color], id) => ({ id, name, role, home, job, hobby, color }))

export const interventions = {
  closed: { text: '图书馆闭馆', site: 1, duration: 36 },
  coffee: { text: '咖啡免费', site: 5, duration: 24 },
  rain: { text: '阵雨', site: 4, duration: 18 },
  music: { text: '公园音乐会', site: 4, duration: 30 },
}
export function timeLabel(tick) {
  const minutes = 480 + Math.floor(tick) * 5
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

function plan(person, tick) {
  if (tick < person.id % 4 || tick > 113 + (person.id % 6)) return person.home
  const breakTime = 16 + person.id * 2
  if (tick >= breakTime && tick < breakTime + 9) return person.hobby
  if (tick < 44) return person.job
  if (tick < 65) return person.id % 2 ? 5 : 4
  if (tick < 94) return person.id % 2 ? person.hobby : person.job
  return person.hobby
}

function choose(person, tick, known) {
  const planned = plan(person, tick)
  let goal = planned
  let reason = '日程'
  if (known.has('coffee') && person.id % 3 !== 1) {
    goal = 5
    reason = '免费咖啡'
  }
  if (known.has('music') && person.id % 3 !== 0) {
    goal = 4
    reason = '音乐会'
  }
  if (known.has('closed') && goal === 1) {
    goal = person.id % 2 ? 4 : 5
    reason = '闭馆改道'
  }
  if (known.has('rain') && (goal === 4 || goal === 7)) {
    goal = person.id % 2 ? 5 : person.home
    reason = '避雨'
  }
  return { planned, goal, reason }
}

function doorstep(place) {
  const { u, v } = places[place]
  return { x: u, y: v + 1 }
}

// Stay on the street grid, including when a mid-route event changes the goal.
function walk(position, goal) {
  const { x, y } = position
  const to = doorstep(goal)
  const dx = Math.sign(to.x - x)
  const dy = Math.sign(to.y - y)
  if (x === to.x && y === to.y) return { x, y }
  if (y % 2 !== 0) return { x, y: y + dy * 0.5 }
  if (y !== to.y && x % 2 === 0) return { x, y: y + dy * 0.5 }
  // When the destination is on another street, finish the turn at the
  // intersection even if that means walking past the destination column.
  if (dy && Math.abs(to.x - x) === 0.5) return { x: x - dx * 0.5, y }
  return { x: x + (dx || 1) * 0.5, y }
}

export function worldAt(until, events = []) {
  const people = residents.map((person) => ({
    ...person,
    ...doorstep(person.home),
    goal: person.home,
    at: person.home,
    memory: [],
    decisions: [],
    friends: new Set(),
    known: new Map(),
  }))
  const log = []
  let together = new Set()
  let active = []
  const learn = (person, event, from) => {
    if (person.known.get(event.kind) === event.tick) return
    person.known.set(event.kind, event.tick)
    const label = interventions[event.kind].text
    person.memory.push({
      tick: now,
      origin: from?.id ?? null,
      kind: event.kind,
      start: event.tick,
      text: from ? from.name + ' 告诉我，' + label : '得知' + label,
    })
  }
  let now = 0
  for (; now <= Math.floor(until); now++) {
    active = events.filter((e) => e.tick <= now && now < e.tick + interventions[e.kind].duration)
    for (const e of active) {
      const event = interventions[e.kind]
      if (now === e.tick) log.push({ tick: now, text: event.text })
      // The first frame of a handoff reproduces the exact audience of the
      // two overlapping channels in the short demonstration.
      if (e.audience && now === e.tick) {
        for (const id of e.audience) learn(people[id], e)
        continue
      }
      const witnesses = people.filter((p) => p.at === event.site)
      if (!witnesses.length) witnesses.push(people.find((p) => p.job === event.site))
      for (const p of e.kind === 'rain' ? people : witnesses) learn(p, e)
      // Every ten minutes, pass the news along one existing contact per
      // informed resident. Snapshot the senders before deliveries.
      if (now > e.tick && (now - e.tick) % 2 === 0 && e.kind !== 'rain') {
        const senders = people.filter((p) => p.known.get(e.kind) === e.tick)
        for (const p of senders) {
          const contacts = [...new Set([(p.id + 1) % people.length, ...p.friends])]
          const id = contacts.find((n) => people[n].known.get(e.kind) !== e.tick)
          if (id != null) learn(people[id], e, p)
        }
      }
    }
    const groups = new Map()
    for (const p of people) {
      const known = new Set(active.filter((e) => p.known.get(e.kind) === e.tick).map((e) => e.kind))
      const choice = choose(p, now, known)
      const { goal, reason } = choice
      if (
        !p.decision ||
        goal !== p.goal ||
        choice.planned !== p.decision.planned ||
        reason !== p.decision.reason
      ) {
        p.decision = { ...choice, tick: now }
        p.decisions.push(p.decision)
      }
      if (goal !== p.goal) {
        p.memory.push({ tick: now, text: reason + ' · 前往' + places[goal].name })
        p.goal = goal
      }
      if (now > 0) Object.assign(p, walk(p, goal))
      const to = doorstep(goal)
      p.at = p.x === to.x && p.y === to.y ? goal : null
      if (p.at === null) continue
      if (!groups.has(goal)) groups.set(goal, [])
      groups.get(goal).push(p)
    }
    const next = new Set()
    for (const [site, group] of groups) {
      for (const e of active) {
        if (e.audience && now === e.tick) continue
        const source = group.find((p) => p.known.get(e.kind) === e.tick)
        if (source) group.forEach((p) => learn(p, e, source))
      }
      if ([0, 2, 6, 8].includes(site)) continue
      group.forEach((person, i) => {
        for (const other of group.slice(i + 1)) {
          const pair = person.id + '-' + other.id
          next.add(pair)
          if (together.has(pair)) continue
          const where = places[site].name
          person.friends.add(other.id)
          other.friends.add(person.id)
          person.memory.push({ tick: now, text: '在' + where + '遇见' + other.name })
          other.memory.push({ tick: now, text: '在' + where + '遇见' + person.name })
          log.push({
            tick: now,
            text: person.name + ' 和 ' + other.name + ' 在' + where + '相遇',
            meeting: true,
          })
        }
      })
    }
    together = next
  }
  return {
    people,
    active,
    log,
    meetings: log.filter((item) => item.meeting).length,
    relations: people.reduce((sum, p) => sum + p.friends.size, 0) / 2,
  }
}

// A resident can hear the same kind of news on different occasions.
export function transmissions(world, event) {
  if (!event) return []
  return world.people
    .flatMap((p) => {
      const m = p.memory.find((m) => m.kind === event.kind && m.start === event.tick)
      return m ? [{ from: m.origin, to: p.id, tick: m.tick }] : []
    })
    .sort((a, b) => a.tick - b.tick)
}

// Use the very same street walker as the simulation, without advancing time.
export function routeToGoal(person) {
  const end = doorstep(person.goal)
  const points = [{ x: person.x, y: person.y }]
  while (points.length <= 32) {
    const current = points.at(-1)
    if (current.x === end.x && current.y === end.y) break
    points.push(walk(current, person.goal))
  }
  return points
}
