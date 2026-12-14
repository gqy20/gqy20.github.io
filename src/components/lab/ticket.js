// Persist only reproducible public identifiers. Never serialize the workspace or its drafts.
export function ticketState(project, value) {
  if (!value || typeof value !== 'object') return null
  const mask = Number.isInteger(value.mask) && value.mask >= 0 && value.mask <= 3 ? value.mask : 0
  if (project === 'trumanworld') {
    const validTick = n => Number.isInteger(n) && n >= 0 && n <= 132
    if (!validTick(value.tick) || !Array.isArray(value.events) || value.events.length > 532) return null
    const events = []
    for (const e of value.events) {
      if (!validTick(e?.tick) || !['music','rain','coffee','closed'].includes(e.kind)) return null
      const item = { kind:e.kind, tick:e.tick }
      if (Array.isArray(e.audience)) item.audience = e.audience.filter(n => Number.isInteger(n) && n >= 0 && n < 10).slice(0,10)
      events.push(item)
    }
    return { tick:value.tick, events, mask, compare:!!value.compare }
  }
  if (project === 'issuelab' && [61,188].includes(value.issue) &&
      Number.isInteger(value.voice) && value.voice >= 0 && value.voice <= 4) {
    return { issue:value.issue, voice:value.voice, mask }
  }
  if (project === 'article-mcp' && typeof value.paper === 'string' &&
      /^\d{4}\.\d{4,5}$/.test(value.paper) && value.zoom >= .75 && value.zoom <= 2 &&
      Array.isArray(value.center) && value.center.length === 2 &&
      value.center.every(v => Number.isFinite(v) && v >= 0 && v <= 1)) {
    return { paper:value.paper, zoom:Number(value.zoom), center:value.center, mask }
  }
  return null
}
