import { msg } from '../i18n/reading.js'
import { copyText } from '../utils/clipboard.js'
import React, { useState, useMemo, useEffect, useRef } from 'react'
import Prism from 'prismjs'

// 静态 import 全部需要的语言包 — prismjs 的 components/* 是 UMD 脚本
// (Prism.languages.xxx = {...}),依赖全局 Prism 变量。Vite 的动态 import() 会
// 把它当 ES module 解析,副作用不执行,所以这里用静态 import 让 Vite 在构建时
// 把副作用打进 bundle,加载时立即注册到 Prism.languages。
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-tsx'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-css'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-markup'   // html / xml / markup
import 'prismjs/components/prism-markdown'

import { LuCheck, LuCopy, LuWrapText } from 'react-icons/lu'
import './PrismCodeBlock.css'

// 别名 → 实际语言 key(react-markdown 给的 className 可能是 js/ts/py/yml 等)
const LANG_ALIAS = {
  js: 'javascript',
  ts: 'typescript',
  golang: 'go',
  py: 'python',
  yml: 'yaml',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  md: 'markdown'
}

// 解析代码块 className,得到语言 key
const resolveLanguage = (className) => {
  if (!className) return 'text'
  const m = className.match(/(?:^|[\s])(?:lang(?:uage)?-)?(\w+)/)
  if (!m) return 'text'
  const key = m[1].toLowerCase()
  return LANG_ALIAS[key] || key
}

// 同步高亮(语言已静态 import 完毕)。不支持的语言(没注册到 Prism.languages)
// 用 try/catch 兜底,失败时返回转义后的纯文本 — 避免危险字符未转义
const highlight = (code, lang) => {
  const grammar = Prism.languages[lang]
  if (!grammar) return escapeHtml(code)
  try {
    return Prism.highlight(code, grammar, lang)
  } catch (err) {
    console.warn(`Prism highlight failed for "${lang}":`, err)
    return escapeHtml(code)
  }
}

const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

// 获取语言显示名称
const getLanguageDisplayName = (lang) => {
  const languageNames = {
    javascript: 'JavaScript',
    typescript: 'TypeScript',
    jsx: 'JSX',
    tsx: 'TSX',
    go: 'Go',
    xml: 'XML',
    html: 'HTML',
    python: 'Python',
    yaml: 'YAML',
    css: 'CSS',
    bash: 'Bash',
    json: 'JSON',
    markup: 'HTML',
    markdown: 'Markdown',
    text: 'Text'
  }
  return languageNames[lang] || lang.toUpperCase()
}

const PrismCodeBlock = ({ children, className }) => {
  const [feedback, setFeedback] = useState('')
  const [wrap, setWrap] = useState(false)
  const [overflow, setOverflow] = useState(false)
  const pre = useRef(null)
  const timer = useRef(null)
  const code = String(children ?? '').replace(/\n$/, '')
  const language = resolveLanguage(className)
  const name = getLanguageDisplayName(language)
  const html = useMemo(() => language === 'text' ? escapeHtml(code) : highlight(code, language), [code, language])

  useEffect(() => {
    if (wrap) return
    const el = pre.current
    const measure = () => setOverflow(el.scrollWidth > el.clientWidth + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [wrap, code])

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copyCode() {
    const copied = await copyText(code)
    clearTimeout(timer.current)
    setFeedback(copied ? 'copied' : 'manual')
    if (copied) timer.current = setTimeout(() => setFeedback(''), 1800)
  }

  const copied = feedback === 'copied'
  const wrapLabel = wrap ? msg('keepOriginalLines') : msg('wrapLines')
  return (
    <div className="prism-code-block">
      <div className="prism-code-header">
        <span className="prism-language" data-language={language}>{name}</span>
        {(overflow || wrap) && (
          <button type="button" aria-pressed={wrap} onClick={() => setWrap(!wrap)}
            data-tip={wrapLabel} aria-label={wrapLabel}>
            <LuWrapText aria-hidden />
          </button>
        )}
        <button type="button" onClick={copyCode} data-copied={copied || undefined}
          data-tip={copied ? undefined : msg('copyCode')} aria-label={copied ? msg('copied') : msg('copyCode')}>
          {copied ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}
        </button>
      </div>
      <pre ref={pre} className="prism-source" data-wrap={wrap || undefined}
        tabIndex={overflow && !wrap ? 0 : undefined} aria-label={name + msg('codeSuffix')}>
        <code className={'language-' + language} dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
      {feedback === 'manual' && <div className="manual-copy" role="status">
        {msg('copyTheCodeManually')}
        <textarea readOnly aria-label={msg('code')} value={code} onFocus={e => e.target.select()} />
      </div>}
    </div>
  )
}

export default React.memo(PrismCodeBlock)
