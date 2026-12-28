import { portfolioPages, harnessPath, toolsPath } from '../data/portfolio.js'
import { timelineStages } from "../data/timeline.js"
import { showcasePath } from "../data/showcase.js"
import { profiles } from "../data/projectProfiles.js"
import index from '../data/blog/index.json'
import { GIT_COURSE } from '../data/gitCourse.js'
import { featured } from '../components/study/featured.js'
import { readingNote } from '../components/study/readingNotes.js'

export const projectPath = name => '/projects/' + encodeURIComponent(name)

const places = [
  ['书房', '/study', '小猫 咖啡 绿植 窗边'],
  ['全部项目', '/projects?view=all', '开源 代码'],
  ['博客', '/blog', '技术笔记 文章'],
  ['看得见的 Git', '/courses/git', '课程 视频'],
  ['成长历程', '/journey', '时间线'],
  ['关于我', '/about', '葛庆宇 Qingyu Ge'],
  ['近况', '/about?section=now', '最近更新 now'],
  ['联系', '/about?section=contact', '邮箱 Email GitHub'],
].map(([name, path, keys]) => ({ name, path, keys, type: '导航' }))

const library = [
  ...portfolioPages.map(p => ({name:p.title, type:'导航', path:p.path, publicPath:p.path, keys:p.tags, summary:p.description})),
  {name:'智能体运行时 · Agent Harness', type:'导航', path:harnessPath, publicPath:harnessPath, keys:'架构 记忆 上下文 感知 裁决'},
  {name:'开发工具 · 试玩权限', type:'导航', path:toolsPath, publicPath:toolsPath, keys:'CLI 关卡 回放'},
  ...timelineStages.map(s=>({name:s.theme, path:"/journey?stage="+s.id, keys:"成长历程 时间线 "+s.label+" "+s.period, type:"导航", summary:s.stageInsight})),
  {name:"记忆从哪里来？", type:"实验室", path:"/study?project=article-mcp&lab=1&tour=memory", keys:"记忆 研究 路径", summary:"读论文，核对预算争议，再观察小镇消息传播"},
  { name:'微型小镇实验', type:'实验室', path:'/study?project=trumanworld&lab=1', keys:'居民 记忆 干预 平行世界 TrumanWorld' },
  { name:'科研讨论室', type:'实验室', path:'/study?project=issuelab&lab=1', keys:'证据 讨论 复核 数字分身 IssueLab' },
  { name:'文献图谱', type:'实验室', path:'/study?project=article-mcp&lab=1', keys:'研究图谱 文献库 论文 记忆 评测 article-mcp arXiv OpenAlex' },
  ...featured.map(p => ({ name: p.name, publicPath: showcasePath(p.id), path: projectPath(p.name), keys: [p.topic, p.question, profiles[p.name]?.summary].join(' '), type:'项目', summary:p.caption })),
  ...index.posts.filter(p => p.published !== false).map(p => ({ name: readingNote(p)[0], publicPath: '/blog/' + p.slug + '/', path: '/blog/' + p.slug, summary:readingNote(p)[1], keys: [p.title,p.excerpt,...p.tags,...(p.projects || [])].join(' '), type: '笔记' })),
  ...GIT_COURSE.episodes.map(e => ({ name: e.title, path: '/courses/git?episode=' + e.number, keys: "Git 课程 " + e.topic + " " + e.short + " " + e.number, type: '课程' })),
]


export function findContent(query, projects = []) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  if (!terms[0]) return places
  const more = projects.filter(p => !featured.some(f => f.name === p.name)).map(p => ({
    name: p.name, type: '项目', publicPath: showcasePath(p.name.toLowerCase()), path: projectPath(p.name), summary: profiles[p.name]?.title || p.description,
    keys: [profiles[p.name]?.title,profiles[p.name]?.summary,p.description, p.language, p.category, ...(p.tags || [])].join(' '),
  }))
  return [...places, ...library, ...more].map(item => {
    const name = item.name.toLowerCase()
    const text = (item.keys + ' ' + item.type).toLowerCase()
    const scores = terms.map(term => name === term ? 8 : name.startsWith(term) ? 4 : name.includes(term) ? 2 : text.includes(term) ? 1 : 0)
    return { ...item, score: scores.includes(0) ? 0 : scores.reduce((a,b) => a + b) }
  }).filter(item => item.score).sort((a,b) => b.score - a.score)
}
