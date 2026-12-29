import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { locale } from './routes.js'

// Each document has one immutable language. Register a namespace when its
// feature module loads, including for plain JS helpers outside the React tree.
export const i18n = createInstance()
i18n.use(initReactI18next).init({
  lng: locale,
  fallbackLng: 'zh-CN',
  load: 'currentOnly',
  defaultNS: 'common',
  resources: {},
  initAsync: false,
  interpolation: { escapeValue: false }, // React and the HTML publisher escape on output.
  showSupportNotice: false,
})

export function messages(namespace, source, translation) {
  i18n.addResourceBundle('zh-CN', namespace, source)
  i18n.addResourceBundle('en', namespace, translation)
  return i18n.getFixedT(locale, namespace)
}
