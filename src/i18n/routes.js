// The document selects the language. Router paths and persisted IDs never contain a locale.
export const languages = ['zh-CN', 'en']
export const localeOf = path => /^\/en(?:[/?#]|$)/.test(path) ? 'en' : 'zh-CN'
export const locale = localeOf(globalThis.location?.pathname || '/')
export const isEnglish = locale === 'en'
export const otherLocale = isEnglish ? 'zh-CN' : 'en'

export function routePath(path) {
  if (localeOf(path) !== 'en') return path
  const rest = path.slice(3)
  return rest.startsWith('/') ? rest : '/' + rest
}

// Use for document links only. HashRouter routes, files under public/ and external
// links keep their original paths. The query and fragment are deliberately opaque.
export function localPath(path, language = locale) {
  if (!path?.startsWith('/') || path.startsWith('//')) return path
  return (language === 'en' ? '/en' : '') + routePath(path)
}

export const isHomeDocument = () => routePath(window.location.pathname) === '/'

export function alternatePath({ pathname, search, hash }) {
  return localPath(pathname + search + hash, localeOf(pathname) === 'en' ? 'zh-CN' : 'en')
}
