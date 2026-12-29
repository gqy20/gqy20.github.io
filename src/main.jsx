import { isHomeDocument, locale } from './i18n/routes.js'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { prepareArticle } from './utils/reading.js'
import { observePage } from './utils/sessionHealth.js'

document.documentElement.lang = locale
observePage()

const root = document.getElementById('root')
function mount(standalone) {
  ReactDOM.createRoot(root).render(<React.StrictMode><App standalone={standalone} /></React.StrictMode>)
}

// Keep the prerendered article readable while loading the interactive reader,
// including when a cached article points at an old JS or Markdown asset.
if (root.dataset.post) {
  prepareArticle(root.dataset.post)
    .then(() => mount(true))
    .catch(error => console.warn('保留静态文章，互动阅读未加载', error))
} else {
  mount(!!(root.dataset.project || root.dataset.page || (import.meta.env.DEV && !isHomeDocument())))
}
