import { isEnglish } from '../i18n/routes.js'
import { readResource, resourceCache } from './resources.js'

const urls = import.meta.glob(['../data/blog/*.md', '../data/blog/en/*.md', '!../data/blog/_TEMPLATE.md'], { query: '?url', import: 'default', eager: true })
export const prepareText = resourceCache(async id => {
  const url = urls['../data/blog/' + (isEnglish ? 'en/' : '') + id + '.md']
  if (!url) throw new Error('Missing article')
  const raw = await readResource(url, 'text')
  const text = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '').trim().replace(/^#\s+[^\n]*\n+/, '')
  if (!text) throw new Error('Empty article')
  return text
})

const articles = new Map()

export function loadedArticle(id) {
  return articles.get(id)
}

// Keep the Markdown stack off the landing page. Restore reading position
// only once both the text and its renderer are available.
export const prepareArticle = resourceCache(async id => {
  const [text, { default: Renderer }] = await Promise.all([
    prepareText(id), import('../components/MarkdownRenderer.jsx')
  ])
  const article = { id, text, Renderer }
  articles.set(id, article)
  return article
})
