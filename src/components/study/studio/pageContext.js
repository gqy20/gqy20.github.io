// Public local index shared by ls, open, related and the offline assistant.
import { portfolioPages } from '../../../data/portfolio.js'
import { profiles } from '../../../data/projectProfiles.js'
import { projectSearchInfo } from '../../../data/projectSearch.js'
import blog from '../../../data/blog/index.json' with { type: 'json' }
import { topics } from '../../../data/topics.js'
import { timelineStages } from '../../../data/timeline.js'
import { GIT_COURSE, gitExperiments } from '../../../data/gitCourse.js'
import { introduction } from '../../../data/identity.js'
import { readingNote } from '../readingNotes.js'

const posts = blog.posts.filter((p) => p.published !== false)
const names = Object.keys(profiles)
const canonical = (name) => names.find((n) => n.toLowerCase() === name?.toLowerCase())
const postPath = (p) => '/blog/' + p.slug
const projectPath = (name) => '/projects/' + name
const topicPath = (t) => '/topics/' + t.slug
const stagePath = (s) => '/journey/' + s.id
const lessonPath = (e) => '/courses/git/' + e.number
const lessons = GIT_COURSE.episodes
const pages = new Map()
export const pageFiles = {}
const join = (lines) => lines.filter(Boolean).join('\n')

function add(dir, title, intro, links, explanation, path = dir) {
  const readme = join([title, intro])
  pages.set(dir, { path, title, readme, links, explanation: join([title, explanation]) })
  pageFiles[(dir === '/' ? '' : dir) + '/README.md'] = readme
}

add(
  '/',
  'gqy20 · 葛庆宇',
  introduction.join('\n'),
  ['/projects', '/blog', '/courses/git', '/journey', '/study', '/about', '/portfolio'],
  '从 projects 看作品，blog 读笔记，learn 打开 Git 练习。',
)
add(
  '/projects',
  '开源项目',
  'git graph · projects --orbit · skills',
  names.map(projectPath),
  'git graph 按时间浏览，skills 按能力筛选。选中项目后按 Enter 查看详情。',
)
for (const [name, p] of Object.entries(profiles)) {
  const [purpose, example] = projectSearchInfo[name.toLowerCase()] || []
  const groups = topics.filter((t) => t.projects.includes(name))
  const stages = timelineStages.filter((s) => s.projects.some((item) => item.name === name))
  const links = [
    ...(name === 'vid-agent' ? ['/courses/git'] : []),
    ...posts.filter((post) => post.projects?.includes(name.toLowerCase())).map(postPath),
    ...groups.map(topicPath),
    ...stages.map(stagePath),
    ...groups.flatMap((t) => t.projects.map(projectPath)),
  ]
  add(
    projectPath(name),
    name,
    join([p.summary, 'https://github.com/gqy20/' + name]),
    links.length ? links : ['/projects'],
    join([purpose || p.title, p.steps?.join(' → '), example, p.command && '$ ' + p.command]),
  )
}
add(
  '/blog',
  '博客',
  '用 cd 进入笔记，cat README.md 查看摘要。',
  posts.map(postPath),
  '每篇文章都关联了对应的实践项目。用 related 查看，或用 open 加编号直接阅读。',
)
for (const p of posts) {
  const [title, intro] = readingNote(p)
  const projects = (p.projects || []).map(canonical).filter(Boolean)
  const groups = topics.filter((t) => t.posts.includes(p.slug))
  add(
    postPath(p),
    title,
    join([p.date + ' · ' + p.readTime, intro]),
    [
      ...projects.map(projectPath),
      ...groups.map(topicPath),
      ...groups.flatMap((t) => t.posts.map((id) => '/blog/' + id)),
    ],
    join([p.excerpt, projects.length && '对照项目 · ' + projects.slice(0, 3).join('、')]),
  )
}
add(
  '/topics',
  '阅读专题',
  '按问题串联文章与项目。',
  topics.map(topicPath),
  '从一个问题开始，先读专题里的文章，再进入对应项目复现实验。',
  '/blog',
)
for (const t of topics) {
  const projects = t.projects.map((name) => name + ' · ' + profiles[name].title)
  add(
    topicPath(t),
    t.title,
    t.intro,
    [...t.projects.map(projectPath), ...t.posts.map((id) => '/blog/' + id)],
    join(['实践顺序', ...projects]),
  )
}
add(
  '/journey',
  '成长历程',
  '从初识到创造。',
  timelineStages.map(stagePath),
  timelineStages.map((s) => s.period + ' · ' + s.theme).join('\n'),
)
for (const s of timelineStages) {
  add(
    stagePath(s),
    s.theme,
    s.stageInsight,
    s.projects.map((p) => projectPath(p.name)),
    join([
      s.period + ' · ' + s.label,
      ...s.projects.slice(0, 3).map((p) => p.name + ' · ' + profiles[p.name].title),
    ]),
    '/journey?stage=' + s.id,
  )
}
add(
  '/about',
  '葛庆宇 · gqy20',
  introduction.join('\n'),
  ['/projects', '/journey', '/blog'],
  '从成长历程看技术方向的变化，也可以从一篇笔记找到当时在做的工具。',
)
add(
  '/study',
  '书房',
  'projects · courses · blog',
  ['/projects', '/blog', '/courses/git', '/journey'],
  '电脑连接工作站，书架通向博客，软木板记录成长历程。输入 help 浏览可运行的命令。',
)
add(
  '/archive',
  '工程档案',
  '收录项目与技术实践。',
  ['/projects', '/journey'],
  '按时间看成长历程，或在项目目录按方向筛选公开仓库。',
)
add(
  '/courses',
  '课程',
  '看得见的 Git',
  ['/courses/git'],
  '用 learn 选择实验，用 learn git 查看课程目录。',
  '/courses/git',
)
add(
  '/courses/git',
  GIT_COURSE.title,
  GIT_COURSE.description,
  lessons.map(lessonPath),
  '从工作区、暂存区到分支引用。输入 learn git add、learn git branch 或 learn git reset 试一试。',
)
const labs = {
  '02': '先提交暂存版本，观察 app.js 还有哪一次编辑留在工作区。再暂存并提交，比较两次结果。',
  '04': '创建 feature 时只多了一条引用。切换后 HEAD 跟随 feature，下一次提交会移动它，main 留在原处。',
  '08': '比较 soft、mixed、hard 三种结果。先看 HEAD，再看暂存区，最后看工作区。revert 会追加一次提交。',
}
lessons.forEach((e, i) => {
  const practice = gitExperiments.has(e.number)
  const path = '/courses/git?episode=' + e.number
  const lab = lessonPath(e) + '/lab'
  add(
    lessonPath(e),
    e.title,
    join([e.season + ' · ' + e.duration, e.description, e.url]),
    [
      ...(practice ? [lab] : []),
      ...[lessons[i - 1], lessons[i + 1]].filter(Boolean).map(lessonPath),
      '/projects/vid-agent',
    ],
    join([
      labs[e.number] || e.description,
      practice ? '输入 learn 打开本集实验。' : lessons[i + 1] && '下一集 · ' + lessons[i + 1].short,
    ]),
    path,
  )
  if (practice)
    add(lab, e.short + ' · 动手试试', e.description, [lessonPath(e)], labs[e.number], path + '&mode=lab')
})

for (const entry of portfolioPages) {
  add(entry.path.slice(0,-1),entry.title,entry.description,
    [...portfolioPages.map(p => p.path.slice(0,-1)), '/projects/TrumanWorld', '/journey'],
    entry.description,entry.path)
}
const kinds = { portfolio: '作品集', projects: '项目', blog: '文章', topics: '专题', journey: '历程', courses: '课程' }
for (const [dir, page] of pages) {
  const matches = [...new Set(page.links)].filter((target) => target !== dir && pages.has(target))
  page.items = matches.map((target) => {
    const entry = pages.get(target)
    const kind = target.endsWith('/lab') ? '实验' : kinds[target.split('/')[1]] || '导航'
    return { dir: target, path: entry.path, title: entry.title, kind }
  })
  page.links = matches.join('\n')
  if (matches.length) pageFiles[(dir === '/' ? '' : dir) + '/related.txt'] = page.links
}

export function numbered(items) {
  return items
    .map(
      (item, i) => String(i + 1).padStart(2, '0') + '  ' + item.kind + '  ' + item.title + '  ' + item.dir,
    )
    .join('\n')
}
export function relatedResult(items, query = '') {
  const matches = items.filter((item) =>
    [item.kind, item.title, item.dir].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  if (!matches.length) return { text: query ? '没有匹配的关联内容' : '没有关联条目。试试 ls 或 projects' }
  return { exhibit: 'related', items: matches, text: numbered(matches) }
}
export function pageDirectory({ pathname, search, desk, lesson }) {
  const params = new URLSearchParams(search)
  const project = desk?.panel === 'projects' ? desk.project : params.get('project')
  const [, section, slug] = pathname.split('/')
  if (project || section === 'projects') {
    const name = canonical(project || slug)
    return name ? projectPath(name) : '/projects'
  }
  if (section === 'courses') {
    const dir = '/courses/git/' + (params.get('episode') || lesson || '01')
    return pages.has(dir) ? dir : '/courses/git'
  }
  if (section === 'journey')
    return '/journey/' + (timelineStages.find((s) => s.id === params.get('stage')) || timelineStages[0]).id
  if (section === 'study' && desk?.panel === 'about') return '/about'
  const dir = pathname.replace(/\/$/, '')
  return pages.has(dir) ? dir : '/'
}

export function contextFor(cwd) {
  if (pages.has(cwd)) return pages.get(cwd)
  const match = cwd.match(/^\/projects\/([^/]+)$/i)
  if (match) return pages.get(projectPath(canonical(match[1])))
}

export function resumeShell(previous, directory) {
  const shell = previous?.shell || { lines: [], history: [], cwd: '/' }
  if (shell.manualDirectory || previous?.draft) return shell
  return { ...shell, cwd: directory }
}

const courseTerms = [
  'objects',
  'add',
  'commit',
  'branch',
  'head',
  'merge',
  'rebase',
  'reset',
  'diff',
  'log',
  'tag',
  'remote',
  'fetch',
  'ahead',
  'conflict',
  'reflog',
  'patch',
]
export const lessonTerms = courseTerms.slice(0, lessons.length)
export function lessonCommand(args, cwd) {
  const term = (args[0] === 'git' ? args[1] : args[0])?.toLowerCase()
  if (args.length > (args[0] === 'git' ? 2 : 1)) return { error: true, text: 'learn git [集数或主题]' }
  const current = cwd.match(/^\/courses\/git\/(\d+)(?:\/lab)?$/)?.[1]
  const index = term
    ? /^\d+$/.test(term)
      ? Number(term)
      : courseTerms.indexOf(term) + 1
    : current && !args.length
      ? Number(current)
      : null
  if (!args.length && !current)
    return relatedResult(
      lessons
        .filter((e) => gitExperiments.has(e.number))
        .map((e) => ({
          dir: lessonPath(e) + '/lab',
          path: '/courses/git?episode=' + e.number + '&mode=lab',
          title: e.short,
          kind: '实验',
        })),
    )
  if (index === null) return { action: { path: '/courses/git' } }
  const lesson = GIT_COURSE.episodes.find((e) => Number(e.number) === index)
  if (!lesson) return { error: true, text: 'learn git · 输入集数或主题，如 learn git branch' }
  const path = '/courses/git?episode=' + lesson.number
  return { action: { path: path + (gitExperiments.has(lesson.number) ? '&mode=lab' : '') } }
}
