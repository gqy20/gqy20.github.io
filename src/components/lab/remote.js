import { papers } from './papers.js'

export function remotePaper(work) {
  const id = work?.id?.match?.(/^https:\/\/openalex\.org\/(W\d{1,16})$/)?.[1]
  if (!id || typeof work.title !== 'string' || !work.title.trim()) return null
  const curated = papers.find((p) => p.work === id)
  if (curated) return curated
  const title = work.title.trim().slice(0, 600)
  const authors = (Array.isArray(work.authorships) ? work.authorships : [])
    .map((item) => item?.author?.display_name)
    .filter((name) => typeof name === 'string' && name.trim())
  const year = Number.isInteger(work.publication_year) ? work.publication_year : null
  return {
    id,
    name: title.split(':')[0] || title,
    title,
    authors,
    author: authors[0] || 'OpenAlex',
    url: work.id,
    year,
    date: year ? String(year) : '年份未知',
    summary: title,
    remote: true,
    tags: ['在线检索'],
    text: [title, year, id].join(' ').toLowerCase(),
  }
}

export function restoreRemote(raw) {
  if (!Array.isArray(raw)) return []
  return raw.map((p) => remotePaper(p)).filter((p) => p?.remote)
}

export function packRemote(items) {
  return items.map((p) => ({
    id: p.url,
    title: p.title,
    publication_year: p.year,
    authorships: p.authors.map((display_name) => ({ author: { display_name } })),
  }))
}
