import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { prepareText } from './utils/reading.js'
import { observePage } from './utils/sessionHealth.js'

observePage()

const root = document.getElementById('root')
function mount(Article) {
  ReactDOM.createRoot(root).render(<React.StrictMode><App Article={Article} /></React.StrictMode>)
}

// Keep the prerendered article readable while loading the interactive reader,
// including when a cached article points at an old JS or Markdown asset.
if (root.dataset.post) {
  Promise.all([import('./components/BlogPost.jsx'), prepareText(root.dataset.post)])
    .then(([reader]) => mount(reader.default))
    .catch(error => console.warn('保留静态文章，互动阅读未加载', error))
} else {
  mount()
}
