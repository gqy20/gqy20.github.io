import { msg } from '../../i18n/lab.js'

// Version 1 of the downloadable backup used these fixed values. Keep the wire
// format readable by earlier clients, but use IDs for new in-memory decisions.
const legacy = { keep: '保留', exclude: '排除', pending: '待定' }
const ids = Object.fromEntries(Object.entries(legacy).map(([id, label]) => [label, id]))

export function decisionId(value) {
  if (typeof value !== 'string') return undefined
  if (Object.hasOwn(legacy, value)) return value
  return Object.hasOwn(ids, value) ? ids[value] : undefined
}

export function decisionLabel(value) {
  const id = decisionId(value)
  return id ? msg('decision' + id[0].toUpperCase() + id.slice(1)) : ''
}

export function convertDecisions(decisions, format = 'current') {
  return Object.fromEntries(Object.entries(decisions || {}).map(([id, record]) => {
    const result = { ...record }
    for (const key of ['solo', 'cross']) {
      const value = decisionId(result[key])
      if (value) result[key] = format === 'v1' ? legacy[value] : value
    }
    return [id, result]
  }))
}
