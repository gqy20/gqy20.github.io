import { locale } from '../i18n/routes.js'
import translatedSearch from './en/projectSearch.js'
// Share functional titles between the static document and in-app navigation.
// An example adds editorial context to both the readable HTML and the live page.
const sourceSearch = {
  trumanworld: ['多智能体 AI 小镇与社会模拟', '改变小镇的天气，再观察不同居民如何根据记忆调整当天的安排。'],
  issuelab: ['基于 GitHub Issues 的多智能体论文评审', '围绕同一篇论文，对照不同角色提出的质疑和补充证据，找到还需要验证的结论。'],
  'article-mcp': ['AI 文献检索与论文搜索 MCP 服务', '从 MemGPT 论文出发，沿引用图谱找到相关工作，再比较摘要和研究问题。'],
  cc_plugins: ['Claude Code 研究顾问插件与开发工具', '排查一次命令失败时，先看 Hook 提取的错误，再回到对应的开发阶段核对上下文。'],
  bitcat: ['Windows AI 桌面宠物与任务提醒', '让桌面猫看守一个模拟任务，观察任务开始、等待和完成时的状态变化。'],
  'crawl-mcp': ['网页检索与正文提取 MCP 工具', '把一篇带导航栏的教程交给助手，提取正文后对照原文核实代码片段。'],
  pdfget: ['文献筛选与论文文件批量整理', '为一次组会筛选论文，按题录核对下载结果，再单独处理没有可用全文的条目。'],
  pub2tts: ['PubMed 摘要翻译与中文语音合成', '选取一篇感兴趣的 PubMed 论文，先核对中文摘要中的术语，再听合成的语音。'],
  trail: ['Chrome 标签页分组与调研记录', '把同一问题的文档、讨论和论文保存在一个标签页组中，下次调研时沿原来的线索继续。'],
  'minimax-studio': ['命令行音视频创作工具', '制作课程片头时先合成一小段旁白，试听节奏后再安排音乐和画面。'],
  mcp_agent: ['MCP 工具批量测试与结果汇总', '升级服务后，用相同的测试用例检查各项工具，按调用结果定位需要复查的接口。'],
  zotero_cli: ['Zotero 命令行文献检索与标注管理'],
  'cc-insights': ['Claude Code 与 Codex 会话分析'],
  poolhall: ['AI 智能体台球模拟与轨迹复盘'],
  werewolf: ['Claude Code 多智能体狼人杀'],
  aura: ['具有关系记忆的 Android AI 陪伴应用'],
  'vid-agent': ['技术课程视频制作工具'],
  'manim-agent': ['数学动画与 Manim 可视化'],
  trendpluse: ['GitHub 开源趋势分析'],
}

const english = { ...sourceSearch, ...translatedSearch }
export const projectSearchFor = language => language === 'en' ? english : sourceSearch
export const projectSearchInfo = projectSearchFor(locale)

export function projectSearchTitle(name, language = locale) {
  const entry = projectSearchFor(language)[name.toLowerCase()]
  return entry ? name + ' — ' + entry[0] : name
}
