import { localizedHome } from './scripts/localized-home.mjs'
import { localeOf } from './src/i18n/routes.js'

// Vite 插件：优化 HTML 头部标签
export function htmlOptimizePlugin() {
  return {
    name: 'html-optimize',
    transformIndexHtml(html, context) {
      if (context.server) html = localizedHome(html, localeOf(context.originalUrl || context.path))
      // 在 </head> 前插入优化标签
      const insertBefore = '</head>'
      const additionalTags = `
    <!-- Security Headers -->
    <meta http-equiv="X-Content-Type-Options" content="nosniff">
    <meta http-equiv="X-XSS-Protection" content="1; mode=block">
    <meta name="referrer" content="strict-origin-when-cross-origin">
  `.trim()

      return html.replace(insertBefore, additionalTags + '\n  ' + insertBefore)
    }
  }
}
