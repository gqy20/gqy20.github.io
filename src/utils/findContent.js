import { portfolioFor, harnessPath, toolsPath } from '../data/portfolio.js'
import { timelineFor } from '../data/timeline.js'
import { showcasePath } from '../data/showcase.js'
import { profilesFor } from '../data/projectProfiles.js'
import { projectSearchFor } from '../data/projectSearch.js'
import { topicsFor } from '../data/topics.js'
import { blogFor } from '../data/blog/index.js'
import { courseFor } from '../data/gitCourse.js'
import { featuredFor } from '../components/study/featured.js'
import { readingNote } from '../components/study/readingNotes.js'
import { locale, languages } from '../i18n/routes.js'

export const projectPath = name => '/projects/' + encodeURIComponent(name)

const types = {
  nav: ['导航', 'Navigation'], lab: ['实验室', 'Lab'], project: ['项目', 'Project'],
  post: ['笔记', 'Article'], course: ['课程', 'Course'],
}
const shortcuts = [
  ['/study', '书房', 'Study', '小猫 咖啡 绿植 窗边 cat coffee plants window'],
  ['/projects?view=all', '全部项目', 'All projects', '开源 代码 open source code'],
  ['/blog', '博客', 'Blog', '技术笔记 文章 articles notes'],
  ['/courses/git', '看得见的 Git', 'Git, Visualized', '课程 视频 course video'],
  ['/journey', '成长历程', 'Journey', '时间线 timeline'],
  ['/about', '关于我', 'About me', '葛庆宇 Qingyu Ge'],
  ['/about?section=now', '近况', 'Now', '最近更新 updates'],
  ['/about?section=contact', '联系', 'Contact', '邮箱 Email GitHub'],
]

// Match either language, but show only one result per destination. Keep the
// stable kind separate from the label used by search and assistive technology.
function buildIndex(language) {
  const local = pair => pair[language === 'en' ? 1 : 0]
  function entry(kind, path, names, keys, summary, publicPath) {
    return {
      kind, path, publicPath, type: local(types[kind]), name: local(names), summary,
      keys: [...types[kind], ...names, ...keys].join(' ').toLowerCase(),
    }
  }
  const places = shortcuts.map(([path, zh, en, keys]) => entry('nav', path, [zh, en], [keys]))
  const profiles = languages.map(profilesFor)
  const search = languages.map(projectSearchFor)
  function project(name, data, feature) {
    const id = name.toLowerCase()
    const details = profiles.map(p => p[name])
    const keys = details.flatMap(p => [p?.title, p?.summary])
    keys.push(...search.flatMap(s => s[id] || []))
    if (data) keys.push(data.description, data.language, data.category, ...(data.tags || []))
    if (feature) keys.push(...feature.flatMap(p => [p.topic, p.question, p.caption]))
    const summary = feature ? local(feature).caption : local(details)?.title || data?.description
    return entry('project', projectPath(name), [name, name], keys, summary, showcasePath(id))
  }
  const library = [
    entry('nav', harnessPath, ['智能体运行时 · Agent Harness', 'Agent Harness'], ['架构 记忆 上下文 感知 裁决 architecture memory context perception']),
    entry('nav', toolsPath, ['开发工具 · 试玩权限', 'Developer tools and playtest permissions'], ['CLI 关卡 回放 replay levels']),
    entry('lab', '/study?project=article-mcp&lab=1&tour=memory', ['记忆从哪里来？', 'Where does memory come from?'], ['记忆 研究 路径 research tour'],
      local(['读论文，核对预算争议，再观察小镇消息传播', 'Follow the papers, review the budget debate and trace news through town.'])),
    entry('lab', '/study?project=trumanworld&lab=1', ['微型小镇实验', 'Town simulation'], ['居民 记忆 干预 平行世界 TrumanWorld memory residents intervention']),
    entry('lab', '/study?project=issuelab&lab=1', ['科研讨论室', 'Research discussion'], ['证据 讨论 复核 数字分身 IssueLab evidence debate review']),
    entry('lab', '/study?project=article-mcp&lab=1', ['文献图谱', 'Citation graph'], ['研究图谱 文献库 论文 记忆 评测 article-mcp arXiv OpenAlex papers memory research']),
  ]
  for (const item of library) if (item.kind === 'nav') item.publicPath = item.path
  // These collections are localized from one ordered source.
  function pairs(get) {
    const [zh, en] = languages.map(get)
    return zh.map((value, i) => [value, en[i]])
  }
  for (const pair of pairs(l => portfolioFor(l).portfolioPages)) {
    const p = local(pair)
    library.push(entry('nav', p.path, pair.map(v => v.title), pair.map(v => v.tags), p.description, p.path))
  }
  for (const pair of pairs(timelineFor)) {
    const s = local(pair)
    library.push(entry('nav', '/journey?stage=' + s.id, pair.map(v => v.theme),
      ['成长历程 时间线 journey timeline', s.period, ...pair.map(v => v.label)], s.stageInsight))
  }
  for (const pair of pairs(topicsFor)) {
    const topic = local(pair)
    const path = '/topics/' + topic.slug + '/'
    library.push(entry('nav', path, pair.map(v => v.title), pair.map(v => v.short), topic.intro, path))
  }
  const featured = new Set()
  for (const pair of pairs(featuredFor)) {
    const name = local(pair).name
    featured.add(name)
    library.push(project(name, null, pair))
  }
  const blogs = languages.map(blogFor)
  for (const post of local(blogs).posts) {
    if (post.published === false) continue
    const pair = blogs.map(index => index.posts.find(p => p.id === post.id))
    const titles = pair.map((p, i) => p ? readingNote(p, languages[i])[0] : post.title)
    const keys = pair.flatMap(p => p ? [p.title, p.excerpt, ...p.tags, ...(p.projects || [])] : [])
    const path = '/blog/' + post.slug
    library.push(entry('post', path, titles, keys, readingNote(post, language)[1], path + '/'))
  }
  for (const pair of pairs(l => courseFor(l).episodes)) {
    const e = local(pair)
    library.push(entry('course', '/courses/git?episode=' + e.number, pair.map(v => v.title),
      ['Git', e.number, ...pair.flatMap(v => [v.topic, v.short])]))
  }
  return { places, library, featured, project }
}

const indexes = new Map()
export function findContent(query, projects = [], language = locale) {
  if (!indexes.has(language)) indexes.set(language, buildIndex(language))
  const { places, library, featured, project } = indexes.get(language)
  const terms = query.trim().toLowerCase().split(/\s+/)
  if (!terms[0]) return places
  const more = projects.filter(p => !featured.has(p.name)).map(p => project(p.name, p))
  return [...places, ...library, ...more].map(item => {
    const name = item.name.toLowerCase()
    const scores = terms.map(term => name === term ? 8 : name.startsWith(term) ? 4 : name.includes(term) ? 2 : item.keys.includes(term) ? 1 : 0)
    return { ...item, score: scores.includes(0) ? 0 : scores.reduce((a,b) => a + b) }
  }).filter(item => item.score).sort((a,b) => b.score - a.score)
}
