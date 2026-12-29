// Offline translation inventory. Never read visitor data or send text to a service.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import matter from 'gray-matter'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import { matchingExample } from './blog-code.mjs'
import { blogFor } from '../src/data/blog/index.js'
import { profiles } from '../src/data/projectProfiles.js'
import { projectSearchInfo } from '../src/data/projectSearch.js'
import { timelineStages } from '../src/data/timeline.js'
import { topics } from '../src/data/topics.js'
import { identityFor } from '../src/data/identity.js'
import { showcases } from '../src/data/showcase.js'
import { portfolioPages } from '../src/data/portfolio.js'
import { demos, paths } from '../src/data/gameEvidence.js'
import { GIT_COURSE } from '../src/data/gitCourse.js'
import catalog from '../src/data/project-portfolio.js'
import { featured } from '../src/components/study/featured.js'
import { readingNote } from '../src/components/study/readingNotes.js'
import translatedProfiles from '../src/data/en/projectProfiles.js'
import translatedSearch from '../src/data/en/projectSearch.js'
import { tracks, narratives } from '../src/data/en/catalog.js'
import { stages, subjects, notes, covers, features, identity } from '../src/data/en/editorial.js'
import { pages, recordings, runs } from '../src/data/en/portfolio.js'
import { lessons } from '../src/data/en/gitCourse.js'
import { summaries, tags } from '../src/data/en/papers.js'

const [command = 'status', ...args] = process.argv.slice(2)
const read = file => fs.readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))
const sha = source => createHash('sha256').update(JSON.stringify(source)).digest('hex').slice(0, 16)
const baseline = 'src/i18n/revisions.json'
const previous = fs.existsSync(baseline) ? json(baseline) : {}
const entries = []
const errors = []
const variables = str => [...str.matchAll(/{{\s*([\w.]+)\s*}}/g)].map(m => m[1]).sort()
function compare(source, target) {
  if (typeof source === 'string') {
    if (typeof target !== 'string' || !target.trim()) return 'missing text'
    if (!isDeepStrictEqual(variables(source), variables(target))) return 'placeholder mismatch'
    if (/\p{Script=Han}/u.test(target)) return 'untranslated Chinese text'
  } else if (source && typeof source === 'object') {
    if (!target || typeof target !== 'object') return 'missing entry'
    if (Array.isArray(source) && source.length !== target.length) return 'different number of items'
    for (const [field, value] of Object.entries(source)) {
      const issue = compare(value, target[field])
      if (issue) return field + ': ' + issue
    }
  }
}
function entry(id, source, target, file, issue = compare(source, target)) {
  const hash = sha(source)
  const state = issue ? 'missing' : previous[id] === hash ? 'current' : 'changed'
  entries.push({ id, state, file, source, target, hash })
  if (issue) errors.push(id + ' — ' + issue)
}
function dictionary(group, source, translation, file) {
  for (const [key, value] of Object.entries(source)) entry(group + '.' + key, value, translation[key], file)
  for (const key of Object.keys(translation)) {
    if (!Object.hasOwn(source, key)) errors.push(group + '.' + key + ' — no source')
  }
}

for (const name of fs.readdirSync('src/i18n/zh-CN').filter(name => name.endsWith('.json'))) {
  const target = 'src/i18n/en/' + name
  const source = json('src/i18n/zh-CN/' + name)
  dictionary('ui.' + name.slice(0, -5), source, fs.existsSync(target) ? json(target) : {}, target)
}
// A key can be present in both languages yet missing from the namespace
// imported by the component. Check direct calls without importing browser code.
if (command === 'check') {
  const bundles = new Map()
  for (const file of fs.globSync('src/**/*.{js,jsx}')) {
    const code = read(file)
    const ns = code.match(/import \{ msg \} from ['"][.\/]+i18n\/(\w+)\.js['"]/u)?.[1]
    if (!ns) continue
    if (!bundles.has(ns)) bundles.set(ns, json('src/i18n/zh-CN/' + ns + '.json'))
    for (const [, key] of code.matchAll(/\bmsg\(['"]([a-zA-Z0-9_]+)['"]\s*[,)]/g)) {
      if (!Object.hasOwn(bundles.get(ns), key)) errors.push(file + ' — missing ' + ns + '.' + key)
    }
  }
}
const editorial = 'src/data/en/editorial.js'
entry('identity', identityFor('zh-CN'), identity, editorial)
for (const item of timelineStages) entry('journey.' + item.id, [item.label, item.theme, item.stageInsight], stages[item.id], editorial)
for (const { slug, short, title, intro } of topics) entry('topic.' + slug, { short, title, intro }, subjects[slug], editorial)
for (const { id, alt } of showcases) entry('cover.' + id, alt, covers[id], editorial)
for (const { id, caption, action, topic, question, text } of featured) {
  entry('feature.' + id, { caption, action, topic, question, text }, features[id], editorial)
}
dictionary('project', Object.fromEntries(Object.entries(profiles).map(([name, { kind, command, ...copy }]) => [name, copy])),
  translatedProfiles, 'src/data/en/projectProfiles.js')
dictionary('search', projectSearchInfo, translatedSearch, 'src/data/en/projectSearch.js')
for (const { id, label, shortLabel } of catalog.tracks) entry('track.' + id, [label, shortLabel], tracks[id], 'src/data/en/catalog.js')
for (const [name, project] of Object.entries(catalog.projects)) {
  if (project.narrative) entry('story.' + name, project.narrative, narratives[name], 'src/data/en/catalog.js')
}
for (const lesson of GIT_COURSE.episodes) {
  entry('lesson.' + lesson.number, [lesson.title, lesson.short, lesson.description], lessons[lesson.number], 'src/data/en/gitCourse.js')
}
const games = 'src/data/en/portfolio.js'
for (const { asset, title, description, role, action, tags } of portfolioPages) {
  const copy = asset ? { role, description, action, tags } : { title, description, tags }
  entry('portfolio.' + (asset || 'index'), copy, pages[asset || 'index'], games)
}
for (const [id, { title, intro, label, chapters }] of Object.entries(demos)) {
  entry('reel.' + id, { title, intro, label, chapters: chapters.map(([, ...parts]) => parts) }, recordings[id], games)
}
for (const { id, name, result, events } of paths) {
  entry('run.' + id, { name, result, events: events.map(([, event]) => event) }, runs[id], games)
}
for (const [id, [, group, keywords, summary]] of Object.entries(json('src/components/lab/selection.json'))) {
  entry('paper.' + id, summary, summaries[id], 'src/data/en/papers.js')
  for (const tag of [group, ...keywords.split(' ')]) if (!tags[tag]) errors.push('Missing paper tag: ' + tag)
}

// Compare Markdown nodes, not raw punctuation. A diagram may use translated
// labels, but runnable examples, links, images and the heading hierarchy must survive.
const parser = remark().use(remarkGfm)
function structure(markdown) {
  const result = []
  function walk(node) {
    if (node.type === 'heading') result.push(['heading', node.depth])
    if (node.type === 'table') result.push(['table', node.children.length, node.align.length])
    if (node.type === 'code') result.push(['code', node.lang, node.value])
    if (['image', 'link', 'definition'].includes(node.type)) {
      const url = node.url.replace(/^\/en\//, '/').replace(/^(\/blog\/[\w-]+)\/$/, '$1')
      result.push([node.type, url])
    }
    node.children?.forEach(walk)
  }
  walk(parser.parse(markdown))
  return result
}
function sameNode(source, target) {
  if (source[0] !== 'code') return isDeepStrictEqual(source, target)
  return target?.[0] === 'code' && source[1] === target[1] && matchingExample(source[1], source[2], target[2])
}
for (const post of blogFor('zh-CN').posts) {
  const file = 'src/data/blog/en/' + post.id + '.md'
  const source = 'src/data/blog/' + post.id + '.md'
  const original = read(source)
  const translated = fs.existsSync(file) && read(file)
  const live = blogFor('en').posts.find(p => p.id === post.id)
  if (!live && command === 'check' && args.includes('--allow-pending-posts')) {
    console.warn('English article pending:', post.id)
    continue
  }
  const untranslated = []
  if (translated) {
    for (const [line, text] of translated.split('\n').entries()) {
      if (/\p{Script=Han}/u.test(text)) untranslated.push(line + 1)
    }
  }
  const issue = !live || !translated ? 'no published English post'
    : untranslated.length ? file + ' — untranslated Chinese on lines ' + untranslated.join(', ') : null
  entry('blog.' + post.id, { source, hash: sha(original) }, { file }, file, issue)
  if (!live || !translated) continue
  entry('note.' + post.id, readingNote(post, 'zh-CN'), notes[post.id], editorial)
  if (command !== 'check') continue
  const zh = matter(original)
  const en = matter(translated)
  for (const field of ['id','slug','type','author','date','updated','coverImage','fullContent','published']) {
    if (String(zh.data[field]) !== String(en.data[field])) errors.push(file + ' — different ' + field)
  }
  if (!en.content.trim().startsWith('# ' + live.title + '\n')) errors.push(file + ' — title mismatch')
  const expected = structure(zh.content)
  const actual = structure(en.content)
  const at = expected.findIndex((record, i) => !sameNode(record, actual[i]))
  if (at !== -1 || expected.length !== actual.length) {
    errors.push(file + ' — changed link, heading, code or table at node ' + (at < 0 ? expected.length : at))
  }
}
const pending = entries.filter(e => e.state !== 'current')
if (command === 'translate') {
  console.log(JSON.stringify({ sourceLanguage: 'zh-CN', targetLanguage: 'en',
    tasks: pending.map(({ id, state, source, target, file }) => ({ id, state, source, target, file })) }, null, 2))
} else if (command === 'record') {
  if (!args.length) throw new Error('Specify reviewed IDs or --all')
  const revisions = args.includes('--all') ? {} : { ...previous }
  const chosen = args.includes('--all') ? entries : args.map(id => entries.find(e => e.id === id))
  if (chosen.some(e => !e || e.state === 'missing')) throw new Error('Unknown ID or missing translation')
  for (const {id, hash} of chosen) revisions[id] = hash
  fs.writeFileSync(baseline, JSON.stringify(Object.fromEntries(Object.entries(revisions).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)), null, 2) + '\n')
  console.log('Recorded', chosen.length, 'source revisions.')
} else if (['check', 'status'].includes(command)) {
  console.table([...new Set(entries.map(e => e.id.split('.')[0]))].map(group => {
    const list = entries.filter(e => e.id.split('.')[0] === group)
    const count = state => list.filter(e => e.state === state).length
    return { group, total: list.length, current: count('current'), changed: count('changed'), missing: count('missing') }
  }))
  for (const e of pending.slice(0, 20)) console.log(e.state, e.id, '→', e.file)
  errors.forEach(issue => console.error(issue))
  if (command === 'check' && (errors.length || pending.length)) process.exitCode = 1
} else throw new Error('Expected status, translate, record or check')
