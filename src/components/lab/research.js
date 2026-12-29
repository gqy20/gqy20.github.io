import { decisionLabel } from './decisions.js'
import { msg } from '../../i18n/lab.js'
import { papers, related, updated } from './papers.js'
import { lastVisit } from '../study/visits.js'

export function readWorkspace() {
  try {
    const data = JSON.parse(lastVisit('workspace'))
    if (
      Array.isArray(data?.batch) &&
      Array.isArray(data.queue) &&
      data.decisions &&
      typeof data.decisions === 'object'
    )
      return data
  } catch {
    /* Corrupt storage can be replaced by the next explicit edit. */
  }
  return null
}

// Traverse both ways to connect sibling papers. Render direction from references.
export function comparePapers(a, b, source = papers) {
  const result = { shared: related(a, b), common: [], path: [] }
  if (!a.refs || !b.refs) return result
  result.common = source.filter((p) => a.refs.includes(p.id) && b.refs.includes(p.id))
  const paths = [[a]]
  const seen = new Set([a.id])
  for (const path of paths) {
    const end = path.at(-1)
    if (end.id === b.id) return { ...result, path }
    for (const q of source) {
      if (seen.has(q.id) || !(end.refs.includes(q.id) || q.refs.includes(end.id))) continue
      seen.add(q.id)
      paths.push([...path, q])
    }
  }
  return result
}

function clean(value) {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
export function report(items, notes = {}, decisions = {}) {
  const blocks = items.map((p) => {
    const d = decisions[p.id] || {}
    const note = notes[p.id]
    const conflict = d.cross && d.solo && d.cross !== d.solo
    return [
      '## ' + clean(p.title),
      p.date + ' · ' + clean(p.authors?.join(', ') || p.author) + ' · ' + p.url,
      p.work && clean(p.summary),
      note?.note && msg('note') + clean(note.note),
      d.checked && msg('recordChecked'),
      d.evidence && msg('researchEvidence') + clean(d.evidence),
      d.solo && msg('researchDirectReview') + decisionLabel(d.solo),
      d.cross && msg('researchCrossCheck') + decisionLabel(d.cross),
      conflict && msg('conflict'),
      !d.cross && !d.solo && msg('noDecision'),
    ]
      .filter(Boolean)
      .join('\n\n')
  })
  return (
    ['# ' + msg('researchNotes'), msg('graphSnapshot') + updated + ' · ' + msg('paperCount', { count: items.length }), ...blocks].join('\n\n') + '\n'
  )
}
const bibText = (s) =>
  String(s)
    .replace(/[{}\\\r\n]/g, ' ')
    .replace(/[%&#_$]/g, (c) => '\\' + c)
export function bibtex(items) {
  return (
    items
      .map((p) =>
        [
          '@misc{atlas' + p.id.replace('.', '') + ',',
          '  title = {{' + bibText(p.title) + '}},',
          p.authors?.length && '  author = {' + p.authors.map(bibText).join(' and ') + '},',
          p.year && '  year = {' + p.year + '},',
          !p.remote && '  eprint = {' + p.id + '},\n  archivePrefix = {arXiv},',
          '  url = {' + p.url + '}',
          '}',
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n') + '\n'
  )
}
export function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
