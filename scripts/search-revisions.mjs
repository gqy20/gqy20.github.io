import { createHash } from 'node:crypto'

export const origin = 'https://home.gqy20.top'

// The first main is the readable page. Exclude the loading screen, JS/CSS
// bundle names, layout attributes and build dates from the fingerprint.
export function revision(html) {
  const title = html.match(/<title>(.*?)<\/title>/s)?.[1]
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]
  const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1]
  if (!title || !description || !main) throw new Error('Missing searchable content')
  const text = main.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const links = [...main.matchAll(/<(?:a|img)\b[^>]*? (?:href|src)="([^"]+)"/g)].map(m => m[1])
  return createHash('sha256').update(JSON.stringify([title, description, text, links])).digest('hex')
}

export function changes(previous, current) {
  return Object.fromEntries(Object.entries(current).filter(([url, hash]) => previous[url] !== hash))
}
