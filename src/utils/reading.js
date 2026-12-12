import { readResource, resourceCache } from './resources.js'

const urls = import.meta.glob(['../data/blog/*.md', '!../data/blog/_TEMPLATE.md'], { query: '?url', import: 'default', eager: true })
const pages = new Map()

export function loadedText(id) {
  return pages.get(id)
}

export const prepareText = resourceCache(async id => {
  const url = urls['../data/blog/' + id + '.md']
  if (!url) throw new Error('Missing article')
  const raw = await readResource(url, 'text')
  const text = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '').trim().replace(/^#\s+[^\n]*\n+/, '')
  if (!text) throw new Error('Empty article')
  pages.set(id, text)
  return text
})
