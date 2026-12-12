// Short display titles for the shelf and coffee slips. Full titles remain on
// the articles and in accessible link names.
const notes = {
  '260721_manim_agent': ['把数学讲解做成动画', '从一句话到一段带配音的动画，看看脚本、绘图和纠错如何配合。'],
  '260629_agent_sdk_patterns': ['14 个 Agent 项目里的 9 种模式', '写到第十四个项目，哪些代码还在一遍遍重写？'],
  '260628_git_claude_hooks': ['从 Git 到 Claude Code，钩子挂在哪？', '让 AI 写代码时，哪些检查应该在提交之前做，哪些应该跟着每次操作走？'],
  '260627_rag_kb_survey': ['8 款开源知识库，怎么选？', '比较检索效果、部署难度和开源协议，看看怎样减少回答里的错误。'],
}

export function readingNote(post) {
  return notes[post.id] || [post.title, post.excerpt?.split('。')[0]]
}
