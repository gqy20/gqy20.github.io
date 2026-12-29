import { locale } from '../i18n/routes.js'
import { stages } from './en/editorial.js'
// Dates mark the start of overlapping interests, not end dates for earlier work.
function stage(id,label,period,theme,stageInsight,plate,names) {
  return {id,label,period,theme,stageInsight,plate,projects:names.map(name=>({name}))}
}

const source = [
  stage('consumer','初识','2025.04','从听一篇论文开始',
    '最初，我只想把读不完的论文变成可以听的摘要。从提取文字、翻译到合成语音，我把这些小步骤串成了第一个工具。',
    'day',['pub2tts','SLAIS','ai_coding']),
  stage('mcp-builder','工具','2025.07','让 AI 自己找资料',
    '听完一篇论文，还想知道它引用了谁。我把检索、摘要和全文接进同一套工具，让一个问题可以沿着引文继续走下去。',
    'noon',['article-mcp','mcp_agent','genome-mcp','astro_light_pollution','protein-mcp','cc_plugins','biotools_agent']),
  stage('agent-builder','智能体','2025.12','把一件事交给它',
    '从查一篇文章，到筛选题录、整理文件、留下记录。我开始关心一个任务怎么走到最后，哪一步出错，又能从哪里继续。',
    'dusk',['pdfget','justdo','evo-flywheel','crawl-mcp','mind','TrendPluse','cc-insights','Skills_demo','gearbox']),
  stage('collaboration','协作','2026.02','给不同意见留个位置',
    '如果把问题放进一条公开的 Issue，让不同角色拿出证据、互相追问，会发生什么？我把这场讨论留在了 IssueLab。',
    'day',['IssueLab','issuelab-secondme','gearbox-action','mmag']),
  stage('agent-society','世界','2026.03','当它们住进一座小镇',
    '给每个居民一段记忆、一份日程和几位邻居。再往小镇里放一场雨，看看谁改变了计划，谁又会在街角相遇。',
    'night',['TrumanWorld','werewolf','poolhall','rss2cubox','minimax-studio','zotero_cli','manim-agent','bitcat','Aura','anna-truman-director']),
  stage('making','创造','2026.07','把抽象的变化画出来',
    '用一条移动的分支讲清 Git，用一张图复盘研究过程。我在课程、交互实验和图表之间，练习把复杂的事情讲得直观一点。',
    'dusk',['vid-agent','slingshot','dsh-figure-workbench','Trail','nature-sound-detective','narra','dsh-showrunner','dance-os','hiro2','actl','feed','dsh-presentation-coach']),
]

export function timelineFor(language) {
  if (language !== 'en') return source
  return source.map(item => {
    if (!stages[item.id]) return item
    const [label, theme, stageInsight] = stages[item.id]
    return { ...item, label, theme, stageInsight }
  })
}
export const timelineStages = timelineFor(locale)
