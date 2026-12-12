import data from './atlas.json'
import selection from './selection.json'

export const updated = data.updated
export const themes = {
  记忆: { label: '长期记忆', color: '#76ead0', anchor: [0.49, 0.46] },
  社会: { label: '社会模拟', color: '#ffbc79', anchor: [0.21, 0.24] },
  检索: { label: '文献检索', color: '#86c5ff', anchor: [0.78, 0.72] },
  行动: { label: '推理与行动', color: '#c5a4ff', anchor: [0.23, 0.75] },
  评测: { label: '能力评测', color: '#fb9fb8', anchor: [0.79, 0.22] },
}

function paper(id, meta, [name, group, topics, summary]) {
  const tags = topics.split(' ')
  const year = Number(meta.date.slice(0, 4))
  const text = [
    id,
    name,
    meta.title,
    meta.author,
    ...(meta.authors || []),
    year,
    group,
    themes[group].label,
    summary,
    ...tags,
    meta.work && name !== 'RAG' ? '智能体' : '',
  ]
    .join(' ')
    .toLowerCase()
  return { ...meta, id, group, name, tags, summary, year, text, url: 'https://arxiv.org/abs/' + id }
}

export const papers = Object.entries(selection).map(([id, entry]) => paper(id, data.core[id], entry))
export const candidates = Object.entries(data.more).map(([id, meta]) =>
  paper(id, meta, [meta.title.split(':')[0], meta.group, meta.group, meta.title]),
)
export const catalog = [...papers, ...candidates]
export const byId = new Map(catalog.map((p) => [p.id, p]))
export const minYear = Math.min(...catalog.map((p) => p.year))
export const maxYear = Math.max(...catalog.map((p) => p.year))
export const related = (a, b) => a.tags.filter((tag) => b.tags.includes(tag))

const translations = {
  agent: '智能体',
  agents: '智能体',
  memory: '记忆',
  retrieval: '检索',
  evaluation: '评测',
}

export function filterPapers(term, year = maxYear, source = papers, extraText) {
  const words = term.trim().toLowerCase().split(/\s+/)
  return source.filter(
    (p) =>
      p.year <= year &&
      words.every(
        (w) =>
          p.text.includes(w) ||
          (Object.hasOwn(translations, w) && p.text.includes(translations[w])) ||
          extraText?.(p).toLowerCase().includes(w),
      ),
  )
}

// Directions come only from the OpenAlex reference list, never from a shared keyword.
export function connections(items, focus) {
  const edges = []
  for (const p of items) {
    const targets = items.filter((q) => p.refs?.includes(q.id))
    for (const q of targets) edges.push({ from: p, to: q, citation: true })
    if (!targets.length && !focus) {
      const neighbor = items.find((q) => p.group === q.group && p !== q && related(p, q).length)
      if (
        neighbor &&
        !neighbor.refs?.includes(p.id) &&
        !edges.some((e) => e.to === p && e.from === neighbor)
      )
        edges.push({ from: p, to: neighbor, citation: false })
    }
  }
  if (!focus) return edges
  return items
    .filter((p) => p !== focus)
    .flatMap((p) => {
      const direct = edges.find(
        (e) => (e.from === focus && e.to === p) || (e.from === p && e.to === focus),
      )
      if (direct) return [direct]
      return related(p, focus).length ? [{ from: focus, to: p, citation: false }] : []
    })
}

export const sample = [
  {
    id: 'A',
    name: '候选 A',
    title: 'PMID 42086051',
    url: 'https://github.com/gqy20/IssueLab/issues/188',
    summary: '独立复核确认原始摘要存在，内容符合研究主题。',
    verdict: '保留',
  },
  {
    id: 'B',
    name: '候选 B',
    title: '字面匹配的候选',
    url: 'https://github.com/gqy20/IssueLab/issues/188',
    summary: '摘要存在，但只有字面匹配，研究主题不符。',
    verdict: '排除',
  },
]
