import { convertDecisions } from './decisions.js'
import { msg } from '../../i18n/lab.js'
import { byId } from './papers.js'
import { packRemote, restoreRemote } from './remote.js'

const FORMAT = 'gqy20/research-workspace'
export const MAX_BYTES = 8 * 1024 * 1024
const validId = (key) => typeof key === 'string' && /^(?:\d{4}\.\d{4,5}|W\d{1,16})$/.test(key)
const object = (value) => value && typeof value === 'object' && !Array.isArray(value)
const text = (value, max) => typeof value === 'string' && value.length <= max
const union = (a, b) => [...new Set([...a, ...b])]

function check(ok) {
  if (!ok) throw new Error(msg('invalidBackup'))
}

export function recordIds({ saved, queue, batch, decisions }) {
  return new Set([...Object.keys(saved), ...queue, ...batch, ...Object.keys(decisions).filter(validId)])
}

// A backup includes the whole workspace, never the current search results,
// unrelated browsing history, or the two demonstration records in IssueLab.
export function createBackup(state) {
  const { saved, queue, batch, mode, index } = state
  const decisions = convertDecisions(state.decisions, 'v1')
  const records = [...recordIds(state)].map((id) => {
    const p = index.get(id)
    return {
      id,
      title: p?.title || saved[id]?.title || id,
      year: p?.year || null,
      authors: p?.authors || [],
      saved: saved[id],
      decision: decisions[id],
    }
  })
  return { format: FORMAT, version: 1, created: new Date().toISOString(), records, queue, batch, mode }
}

export function parseBackup(source) {
  let file
  try {
    file = JSON.parse(source)
  } catch {
    check(false)
  }
  check(file?.format === FORMAT)
  if (file.version !== 1) throw new Error(msg('backupVersion'))
  check(Array.isArray(file.records) && file.records.length > 0 && ['cross', 'solo'].includes(file.mode))
  const saved = {},
    decisions = {},
    sources = [],
    ids = new Set()
  for (const item of file.records) {
    check(object(item))
    const { id, title, authors, year, saved: note, decision: d } = item
    check(validId(id) && !ids.has(id) && text(title, 4096) && title.trim())
    check(Array.isArray(authors) && authors.every((a) => text(a, 512)))
    check(year === null || (Number.isInteger(year) && year >= 1 && year <= 9999))
    ids.add(id)
    if (!byId.has(id)) sources.push({ id, title, authors, year })
    if (note !== undefined) {
      check(object(note) && typeof note.star === 'boolean' && text(note.note, 1600))
      saved[id] = { star: note.star, note: note.note, title: byId.get(id)?.title || title }
    }
    if (d !== undefined) {
      check(object(d))
      const clean = {}
      for (const [key, value] of Object.entries(d)) {
        if (key === 'checked') check(typeof value === 'boolean')
        else if (key === 'evidence') check(text(value, 1200))
        else check(['solo', 'cross'].includes(key) && ['保留','排除','待定'].includes(value))
        clean[key] = value
      }
      decisions[id] = clean
    }
  }
  for (const list of [file.queue, file.batch]) {
    check(Array.isArray(list) && list.every((id) => ids.has(id)) && new Set(list).size === list.length)
  }
  const result = { saved, decisions, queue: file.queue, batch: file.batch, mode: file.mode, sources }
  check(recordIds(result).size === ids.size)
  return result
}

export function mergeBackup(local, incoming, preferFile = false) {
  const conflicts = new Set()
  const choose = (id, a, b) => {
    if (a && b && a !== b) conflicts.add(id)
    return preferFile ? b || a : a || b
  }
  const saved = { ...local.saved },
    decisions = convertDecisions(local.decisions, 'v1')
  for (const [id, note] of Object.entries(incoming.saved)) {
    const old = saved[id]
    saved[id] = {
      title: old?.title || note.title,
      star: note.star || !!old?.star,
      note: choose(id, old?.note, note.note) || '',
    }
  }
  for (const [id, d] of Object.entries(incoming.decisions)) {
    const old = decisions[id] || {}
    const next = { ...old, ...d }
    if (old.checked) next.checked = true
    for (const key of ['cross', 'solo', 'evidence'])
      if (old[key] && d[key]) next[key] = choose(id, old[key], d[key])
    decisions[id] = next
  }
  const queue = union(local.queue, incoming.queue),
    batch = union(local.batch, incoming.batch)
  const mode = local.batch.length ? local.mode : incoming.mode
  const missing = incoming.sources.filter((p) => !local.index.has(p.id))
  const remote = [...local.index.values()].filter((p) => p.remote || p.archived)
  const sources = packRemote([...remote, ...missing])
  const oldIds = recordIds(local)
  const added = [...recordIds(incoming)].filter((id) => !oldIds.has(id)).length
  return {
    added,
    conflicts,
    saved,
    workspace: { queue, batch, decisions, mode },
    sources,
    remote: restoreRemote(sources),
  }
}

// Keep the original three stores intact if one of the writes exceeds quota.
export function commitBackup({ saved, workspace, sources }, storage = window.localStorage) {
  const entries = Object.entries({ sources, atlas: saved, workspace })
  const previous = []
  try {
    for (const [kind, data] of entries) {
      const key = 'gqy20:last-' + kind
      const old = storage.getItem(key)
      storage.setItem(key, JSON.stringify(data))
      previous.push([key, old])
    }
  } catch {
    for (const [key, old] of previous.reverse()) {
      if (old === null) storage.removeItem(key)
      else storage.setItem(key, old)
    }
    throw new Error(msg('storageError'))
  }
}
