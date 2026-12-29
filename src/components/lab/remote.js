import { msg } from '../../i18n/lab.js'
import { byId, papers } from './papers.js'

export function remotePaper(work) {
  const id = work?.id?.match?.(/^https:\/\/openalex\.org\/(W\d{1,16})$/)?.[1]
  if (!id || typeof work.title !== 'string' || !work.title.trim()) return null
  const curated = papers.find((p) => p.work === id)
  if (curated) return curated
  return sourcePaper(work, id)
}

function sourcePaper(work, id) {
  const archived = !id.startsWith('W')
  const title = work.title.trim().slice(0, 4096)
  const authors = (Array.isArray(work.authorships) ? work.authorships : [])
    .map((item) => item?.author?.display_name)
    .filter((name) => typeof name === 'string' && name.trim())
  const year = Number.isInteger(work.publication_year) ? work.publication_year : null
  return {
    id,
    name: title.split(':')[0] || title,
    title,
    authors,
    author: authors[0] || (archived ? 'arXiv' : 'OpenAlex'),
    url: work.id,
    year,
    date: year ? String(year) : msg('unknownYear'),
    summary: title,
    remote: !archived,
    archived,
    tags: [archived ? msg('archived') : msg('onlineSearch')],
    text: [title, year, id, ...authors].join(' ').toLowerCase(),
  }
}

export function restoreRemote(raw) {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((work) => {
    if (typeof work?.id !== 'string' || typeof work.title !== 'string' || !work.title.trim()) return []
    const id =
      work.id.match(/^https:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5})$/)?.[1] ||
      work.id.match(/^https:\/\/openalex\.org\/(W\d{1,16})$/)?.[1]
    return id && !byId.has(id) ? [sourcePaper(work, id)] : []
  })
}

export function packRemote(items) {
  return items.map((p) => ({
    id: p.url || (p.id.startsWith('W') ? 'https://openalex.org/' : 'https://arxiv.org/abs/') + p.id,
    title: p.title,
    publication_year: p.year,
    authorships: p.authors.map((display_name) => ({ author: { display_name } })),
  }))
}
