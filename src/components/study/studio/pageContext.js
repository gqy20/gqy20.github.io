import { msg } from '../../../i18n/terminal.js'
// Public local index shared by ls, open, related and the offline assistant.
import { portfolioPages } from '../../../data/portfolio.js'
import { exampleFor } from '../../../data/projectCommands.js'
import { profiles } from '../../../data/projectProfiles.js'
import { projectSearchInfo } from '../../../data/projectSearch.js'
import blog from '../../../data/blog/index.js'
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
  msg('gqy20QingyuGe'),
  introduction.join('\n'),
  ['/projects', '/blog', '/courses/git', '/journey', '/study', '/about', '/portfolio'],
  msg('terminalStart'),
)
add(
  '/projects',
  msg('openSourceProjects'),
  'git graph · projects --orbit · skills',
  names.map(projectPath),
  msg('terminalProjects'),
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
    join([purpose || p.title, p.steps?.join(' → '), example, p.command && '$ ' + exampleFor(name, p.command).format()]),
  )
}
add(
  '/blog',
  msg('blog'),
  msg('terminalPosts'),
  posts.map(postPath),
  msg('postHelp'),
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
    join([p.excerpt, projects.length && msg('pagecontextProjects') + projects.slice(0, 3).join(msg('comma'))]),
  )
}
add(
  '/topics',
  msg('topics'),
  msg('explorePostsAndProjectsBy'),
  topics.map(topicPath),
  msg('topicHelp'),
  '/blog',
)
for (const t of topics) {
  const projects = t.projects.map((name) => name + ' · ' + profiles[name].title)
  add(
    topicPath(t),
    t.title,
    t.intro,
    [...t.projects.map(projectPath), ...t.posts.map((id) => '/blog/' + id)],
    join([msg('suggestedOrder'), ...projects]),
  )
}
add(
  '/journey',
  msg('journey'),
  msg('fromFirstStepsToMaking'),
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
  msg('qingyuGeGqy20'),
  introduction.join('\n'),
  ['/projects', '/journey', '/blog'],
  msg('journeyHelp'),
)
add(
  '/study',
  msg('study'),
  'projects · courses · blog',
  ['/projects', '/blog', '/courses/git', '/journey'],
  msg('studyHelp'),
)
add(
  '/archive',
  msg('engineeringArchive'),
  msg('projectsAndEngineeringNotes'),
  ['/projects', '/journey'],
  msg('archiveHelp'),
)
add(
  '/courses',
  msg('courses'),
  msg('gitVisualized'),
  ['/courses/git'],
  msg('courseHelp'),
  '/courses/git',
)
add(
  '/courses/git',
  GIT_COURSE.title,
  GIT_COURSE.description,
  lessons.map(lessonPath),
  msg('practiceHelp'),
)
const labs = {
  '02': msg('addHelp'),
  '04': msg('branchHelp'),
  '08': msg('resetHelp'),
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
      practice ? msg('typeLearnForThisLab') : lessons[i + 1] && msg('nextLesson') + lessons[i + 1].short,
    ]),
    path,
  )
  if (practice)
    add(lab, e.short + msg('tryLab'), e.description, [lessonPath(e)], labs[e.number], path + '&mode=lab')
})

for (const entry of portfolioPages) {
  add(entry.path.slice(0,-1),entry.title,entry.description,
    [...portfolioPages.map(p => p.path.slice(0,-1)), '/projects/TrumanWorld', '/journey'],
    entry.description,entry.path)
}
const kinds = { portfolio: msg('portfolio'), projects: msg('project'), blog: msg('article'), topics: msg('topic'), journey: msg('pagecontextJourney'), courses: msg('courses') }
for (const [dir, page] of pages) {
  const matches = [...new Set(page.links)].filter((target) => target !== dir && pages.has(target))
  page.items = matches.map((target) => {
    const entry = pages.get(target)
    const kind = target.endsWith('/lab') ? msg('lab') : kinds[target.split('/')[1]] || msg('navigation')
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
  if (!matches.length) return { text: query ? msg('noMatchingEntries') : msg('emptyRelated') }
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
  if (args.length > (args[0] === 'git' ? 2 : 1)) return { error: true, text: msg('learnUsage') }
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
          kind: msg('lab'),
        })),
    )
  if (index === null) return { action: { path: '/courses/git' } }
  const lesson = GIT_COURSE.episodes.find((e) => Number(e.number) === index)
  if (!lesson) return { error: true, text: msg('learnHint') }
  const path = '/courses/git?episode=' + lesson.number
  return { action: { path: path + (gitExperiments.has(lesson.number) ? '&mode=lab' : '') } }
}
