import { articleLink } from '../data/blog/index.js'
import { localPath, localeOf, locale } from '../i18n/routes.js'
import { profiles } from "../data/projectProfiles.js"
import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import PrismCodeBlock from './PrismCodeBlock'
import MermaidBlock from './MermaidBlock'
import './MarkdownRenderer.css'

// 从 React children 递归提取纯文本（用于生成标题锚点 id）
const getNodeText = (children) =>
  React.Children.toArray(children)
    .map(c => {
      if (typeof c === 'string' || typeof c === 'number') return String(c)
      if (React.isValidElement(c)) return getNodeText(c.props.children)
      return ''
    })
    .join('')

// 标题文本 → 稳定 id（保留中英文/数字/连字符）
const slugifyHeading = (text) => {
  const t = (text || '').trim().toLowerCase()
    .replace(/[^\w一-龥\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return t ? `sec-${t.slice(0, 50)}` : ''
}

const MarkdownRenderer = React.memo(function MarkdownRenderer({ content }) {

  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 自定义标题渲染
          h1: ({ children, ...props }) => (
            <h1 className="markdown-title" {...props}>{children}</h1>
          ),
          h2: ({ children, ...props }) => (
            <h2 {...props} className="markdown-heading" id={slugifyHeading(getNodeText(children))}>{children}</h2>
          ),
          h3: ({ children, ...props }) => (
            <h3 {...props} className="markdown-subheading" id={slugifyHeading(getNodeText(children))}>{children}</h3>
          ),
          // 自定义段落渲染
          p: ({ children, ...props }) => (
            <p className="markdown-paragraph" {...props}>{children}</p>
          ),
          // 自定义列表渲染
          ul: ({ children, ...props }) => (
            <ul className="markdown-list" {...props}>{children}</ul>
          ),
          ol: ({ children, ...props }) => (
            <ol className="markdown-ordered-list" {...props}>{children}</ol>
          ),
          li: ({ children, ...props }) => {
            // 更精确地检查是否是任务列表项
            // 确保只有真正包含checkbox的li才被识别为任务列表项
            const isTaskItem = props.className?.includes('task-list-item') &&
                             React.Children.toArray(children).some(child =>
                               React.isValidElement(child) && child.type === 'input' && child.props.type === 'checkbox'
                             )
            if (isTaskItem) {
              return (
                <li className="task-list-item" {...props}>
                  {children}
                </li>
              )
            }
            return <li className="markdown-list-item" {...props}>{children}</li>
          },
          // 自定义代码块渲染 - 使用Prism.js高亮
          code: ({ inline, children, className, ...props }) => {

            if (inline) {
              return (
                <code className="markdown-inline-code" {...props}>
                  {children}
                </code>
              )
            }

            // 检测内容复杂度，简单内容使用内联样式
            const content = String(children)

            // mermaid 图表块交给 MermaidBlock 动态渲染(优先,避免被当 inline)
            if (/language-mermaid/.test(className || '')) {
              return <MermaidBlock chart={content} />
            }

            const isSimpleContent = !content.includes('\n') && !className

            if (isSimpleContent) {
              return (
                <code className="markdown-inline-code" {...props}>
                  {children}
                </code>
              )
            }

            return (
              <PrismCodeBlock className={className} {...props}>
                {children}
              </PrismCodeBlock>
            )
          },
          pre: ({ children, ...props }) => {
            // 直接返回children，让code组件处理所有代码块
            return children
          },
          // 自定义链接渲染
          a: ({ children, href, ...props }) => {
            const repo = href?.match(/^https:\/\/github\.com\/gqy20\/([\w.-]+)\/?$/i)?.[1]
            const project = repo && Object.hasOwn(profiles, repo)
            const target = project ? localPath('/#/projects/' + encodeURIComponent(repo)) : articleLink(href)
            const fallback = target?.startsWith('/blog/') && localeOf(target) !== locale
            return <a {...props} href={target} hrefLang={fallback ? 'zh-CN' : undefined}
              className="markdown-link" target={project ? undefined : "_blank"} rel="noopener noreferrer">{children}{fallback && <small lang="en"> (in Chinese)</small>}</a>
          },
          // 自定义引用渲染
          blockquote: ({ children, ...props }) => (
            <blockquote className="markdown-quote" {...props}>{children}</blockquote>
          ),
          // 自定义表格渲染
          table: ({ children, ...props }) => (
            <div className="markdown-table-wrapper">
              <table className="markdown-table" {...props}>{children}</table>
            </div>
          ),
          th: ({ children, ...props }) => (
            <th className="markdown-table-header" {...props}>{children}</th>
          ),
          td: ({ children, ...props }) => (
            <td className="markdown-table-cell" {...props}>{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
})

export default MarkdownRenderer
