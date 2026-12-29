import { locale } from '../i18n/routes.js'
import { subjects } from './en/editorial.js'
const source = [
  {
    slug: 'ai-agents', short: '多智能体', title: 'AI Agent 与多智能体协作',
    intro: '什么时候该把决定交给模型，什么时候该用代码固定流程？从一个带权限边界的助手开始，再看多个角色怎样共享证据、保留分歧。',
    projects: ['quick-template', 'IssueLab', 'werewolf', 'mind'],
    posts: ['261214_langgraph_runtime', '261214_agent_sandbox', '260629_agent_sdk_patterns'],
  },
  {
    slug: 'ai-research', short: '科研工具', title: 'AI 科研工具与 MCP',
    intro: '从找到论文到核对一条结论，试着沿引用关系查找原文，在 Zotero 里整理标注，最后让不同角色检查证据。',
    projects: ['article-mcp', 'zotero_cli', 'IssueLab', 'biotools_agent'],
    posts: ['260627_rag_kb_survey', '260629_agent_sdk_patterns'],
  },
  {
    slug: 'claude-code', short: '开发工具', title: 'Claude Code 与开发工具',
    intro: '一次命令失败后，怎么知道问题出在工具、环境还是权限？从 Hook 捕获的输出读起，再回看整个编码会话的时间开销。',
    projects: ['cc_plugins', 'cc-insights', 'bitcat'],
    posts: ['260628_git_claude_hooks', '261214_agent_sandbox'],
  },
  {
    slug: 'agent-memory', short: '记忆检索', title: '智能体记忆与检索',
    intro: '小镇居民会记住昨天的相遇吗？从角色关系、对话延续和任务复盘三个角度，观察旧记录如何影响下一次选择。',
    projects: ['TrumanWorld', 'Aura', 'poolhall'],
    posts: ['260627_rag_kb_survey'],
  },
]

export const topicsFor = language => language === 'en'
  ? source.map(item => ({ ...item, ...subjects[item.slug] })) : source
export const topics = topicsFor(locale)
