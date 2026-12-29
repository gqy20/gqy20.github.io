import { isEnglish } from '../i18n/routes.js'

// Upstream category values are keys in the generated repository snapshot.
const english = {
  MCP工具: 'MCP tools', AI应用: 'AI applications', 科研工具: 'Research',
  Web开发: 'Web', 开发工具: 'Developer tools', 其他项目: 'Other projects', 个人项目: 'Personal',
}
export const categoryLabel = value => isEnglish ? english[value] || value : value
