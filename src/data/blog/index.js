import zh from './index.json' with { type: 'json' }
import en from './en/index.json' with { type: 'json' }
import { locale, localPath } from '../../i18n/routes.js'

export const blogFor = language => language === 'en' ? en : zh
export const hasPost = (slug, language) => blogFor(language).posts.some(p => p.slug === slug && p.published !== false)

// Old Markdown uses /blog/slug without a trailing slash. Keep assets, code,
// off-site references and in-page anchors intact.
export function articleLink(href, language = locale) {
  const match = href?.match(/^\/(?:en\/)?blog\/([\w-]+)\/?([?#].*)?$/)
  if (!match) return href
  const [, slug, suffix = ''] = match
  const target = hasPost(slug, language) ? language : 'zh-CN'
  return localPath('/blog/' + slug + '/' + suffix, target)
}
export default blogFor(locale)
