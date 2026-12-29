import { isEnglish } from '../../i18n/routes.js'
import { msg } from '../../i18n/lab.js'
import { summaries, tags as englishTags } from '../../data/en/papers.js'
import data from './atlas.json'
import selection from './selection.json'

export const updated = data.updated
const groupIds = { 记忆: 'memory', 社会: 'society', 检索: 'retrieval', 行动: 'action', 评测: 'evaluation' }
const displayTag = tag => isEnglish ? englishTags[tag] || tag : tag
export const themes = {
  memory: { short: displayTag('记忆'), label: msg('longTermMemory'), color: '#76ead0', anchor: [0.49, 0.46] },
  society: { short: displayTag('社会'), label: msg('socialSimulation'), color: '#ffbc79', anchor: [0.21, 0.24] },
  retrieval: { short: displayTag('检索'), label: msg('literatureSearch'), color: '#86c5ff', anchor: [0.78, 0.72] },
  action: { short: displayTag('行动'), label: msg('reasoningAndAction'), color: '#c5a4ff', anchor: [0.23, 0.75] },
  evaluation: { short: displayTag('评测'), label: msg('evaluation'), color: '#fb9fb8', anchor: [0.79, 0.22] },
}

function paper(id, meta, [name, category, topics, sourceSummary]) {
  const group = groupIds[category]
  const sourceTags = topics.split(' ')
  const tags = sourceTags.map(displayTag)
  const summary = isEnglish ? summaries[id] || meta.title : sourceSummary
  const year = Number(meta.date.slice(0, 4))
  const text = [
    id,
    name,
    meta.title,
    meta.author,
    ...(meta.authors || []),
    year,
    group, category, englishTags[category],
    themes[group].label,
    sourceSummary, summaries[id],
    ...sourceTags, ...sourceTags.map(tag => englishTags[tag]),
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

// Only simplify recognizable question patterns. Keep names, identifiers,
// unrecognized words and the original online query intact.
export function queryTerms(input) {
  const plain = input.trim().replace(/[？?。！!]+$/, '')
  const compact = plain
    .replace(/^(请问|帮我找一下|帮我找|有哪些|关于)/, '')
    .replace(/(有哪些|如何|怎样|怎么|是否可以|为什么|可以|能够|实现|进行|选择性|有关的|相关的)/g, ' ')
    .replace(/(的论文|的研究|的文献|吗|呢)$/, '')
    .replace(/多智能体/g, '智能体')
    .replace(/长期记忆/g, '记忆')
    .replace(/忘掉|忘记/g, '遗忘')
    .replace(/^how (?:do|can) (?:ai )?agents (?:selectively )?forget$/i, 'agent forgetting')
    .replace(/\s+/g, ' ')
    .trim()
  return compact || plain || input.trim()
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
