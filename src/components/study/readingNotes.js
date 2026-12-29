import { locale } from '../../i18n/routes.js'
import { notes as englishNotes } from '../../data/en/editorial.js'
// Short display titles for the shelf and coffee slips. Full titles remain on
// the articles and in the blog links’ accessible descriptions.
const notes = {
  '261214_agent_sandbox': ['Agent 权限与沙箱，别只靠 Prompt', '从两次真实故障看，哪些权限应该交给程序控制。'],
  '261214_langgraph_runtime': ['模型选工具，还是代码定步骤？', '从 LangGraph 的流程图看，哪些决定适合交给模型。'],
  '260721_manim_agent': ['用 Manim 把数学讲解做成动画', '从一句话到一段带配音的动画，看看脚本、绘图和纠错如何配合。'],
  '260629_agent_sdk_patterns': ['Claude Agent SDK 的 9 种工程模式', '写到第十四个项目，哪些代码还在一遍遍重写？'],
  '260628_git_claude_hooks': ['从 Git 到 Claude Code，钩子挂在哪？', '让 AI 写代码时，哪些检查应该在提交之前做，哪些应该跟着每次操作走？'],
  '260627_rag_kb_survey': ['8 款开源 RAG 知识库，怎么选？', '比较检索效果、部署难度和开源协议，看看怎样减少回答里的错误。'],
}

export function readingNote(post, language = locale) {
  return (language === 'en' ? englishNotes : notes)[post.id] || [post.title, post.excerpt?.split(/[。.!?]/)[0]]
}

export const illustrations = {
  '260721_manim_agent': 'manim',
  '260629_agent_sdk_patterns': 'patterns',
  '260628_git_claude_hooks': 'hooks',
  '260627_rag_kb_survey': 'rag',
}

// Prefer the same project or a curated topic to an incidental tag match.
export function relatedNotes(post, posts, topics) {
  const adjacent = new Set(topics.filter(t => t.posts.includes(post.slug)).flatMap(t => t.posts))
  const score = p =>
    (p.projects?.some(project => post.projects?.includes(project)) ? 4 : 0) +
    (adjacent.has(p.slug) ? 3 : 0) +
    p.tags.filter(tag => post.tags.includes(tag)).length
  return posts
    .filter(p => p.published !== false && p.slug !== post.slug)
    .map(p => ({ post:p, score:score(p) }))
    .filter(item => item.score > 0)
    .sort((a,b) => b.score - a.score)
    .slice(0,2).map(item => item.post)
}
