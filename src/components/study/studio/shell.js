import { routePath } from '../../../i18n/routes.js'
import { msg } from '../../../i18n/terminal.js'
import { contextFor, lessonCommand, lessonTerms, numbered, relatedResult } from "./pageContext.js"
import { manual, surprises } from './discovery.js'
import { readingNote } from '../readingNotes.js'
import { assistant, skills } from './assistant.js'
import { toys, flags, experiment } from './experiments.js'
import blog from '../../../data/blog/index.js'

export const commands = [
  ...toys,
  'neofetch',
  'demo', 'shuffle', 'whoami', 'git', 'papers', 'skills', 'fortune', '?',
  'env',
  'open',
  'related', 'learn', 'journey',
  'ai',
  'help',
  'echo',
  'donut',
  'rain',
  'watch',
  'sl',
  'ls',
  'cd',
  'pwd',
  'cat',
  'grep',
  'status',
  'plans',
  'shots',
  'clues',
  'pool',
  'race',
  'relay',
  'codex',
  'claude',
  'wolf',
  'next',
  'pet',
  'projects',
  'study',
  'blog',
  'courses',
  'about',
  'coffee',
  'clear',
  'history',
  'exit',
]

// Tokenize the local command vocabulary only. Never pass input to a system shell.
export function parseInput(line) {
  const stages = []
  let words = []
  let quote = '',
    token = '',
    active = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '\\' && quote !== "'") {
      if (i === line.length - 1) return { pending: 'continue' }
      if (line[++i] === '\n') continue
      token += line[i]
    } else if (quote) {
      if (c === quote) quote = ''
      else token += c
    } else if (c === "'" || c === '"') quote = c
    else if (c === '|') {
      if (active) words.push(token)
      if (!words.length) return { error: msg('missingCommandBeforePipe') }
      stages.push(words)
      words = []
      active = false
      token = ''
      continue
    } else if (/\s/.test(c)) {
      if (active) words.push(token)
      active = false
      token = ''
      continue
    } else token += c
    active = true
  }
  if (quote) return { pending: quote === "'" ? 'quote' : 'dquote' }
  if (active) words.push(token)
  if (stages.length && !words.length) return { pending: 'pipe' }
  return { words, stages: [...stages, words] }
}

export function runCommand(line, cwd, files, history, context = {}) {
  const { pending, stages, error } = parseInput(line)
  if (pending) return { pending }
  if (error) return { text: error, error: true }
  let result = {}
  for (const [index, words] of stages.entries()) {
    if (index && !['ai', 'grep', 'swarm', 'stars', 'life', 'bonsai'].includes(words[0]))
      return { text: msg('pipeTargets') }
    const next = execute(words, cwd, files, history, context, result)
    if (
      index < stages.length - 1 &&
      (next.text == null || next.action || next.mode != null || next.cwd || next.error)
    )
      return { text: next.text || msg('textOnly') }
    result = next.members || !result.members ? next : { ...next, members: result.members }
  }
  return result
}

function execute([cmd = '', ...args], cwd, files, history, context, previous) {
  const source = previous.text
  const path = (input = '') => {
    const parts = input.startsWith('/') || input.startsWith('~') ? [] : cwd.split('/').filter(Boolean)
    for (const part of input.split('/')) {
      if (part === '..') parts.pop()
      else if (part && part !== '.' && part !== '~') parts.push(part)
    }
    return '/' + parts.join('/')
  }
  const target = routePath(path(args[0]))
  const missing = msg('notFound') + target
  if (toys.includes(cmd.toLowerCase())) return experiment(cmd.toLowerCase(), args, source, previous.members)
  switch (cmd.toLowerCase()) {
    case "open": {
      if (!args.length && context.project) return {action:{project:context.project.name}}
      if (args.length > 1) return {text:msg('openUsage'),error:true}
      if (/^\d+$/.test(args[0])) {
        const item = contextFor(cwd)?.items[Number(args[0])-1]
        return item ? {action:{path:item.path}} : {text:msg('entryNotFound'),error:true}
      }
      const page = (target !== '/' || files['/README.md']) && contextFor(target.replace(/\/README\.md$/, "") || '/')
      return page ? {action:{path:page.path}} : {text:msg('openHelp'),error:true}
    }
    case "related": return relatedResult(contextFor(cwd)?.items || [],args.join(' '))
    case "learn": return lessonCommand(args,cwd)
    case "env":
      return {
        text: [
          'SHELL=qsh',
          'HOST=study',
          'PWD=~' + (cwd === '/' ? '' : cwd),
          'SCENE=' + (context.scene || 'auto'),
          'PROJECTS=' + (context.total ?? '—'),
          ...(context.project ? [
            'PROJECT=' + context.project.name,
            'LANGUAGE=' + context.project.language,
            ...(context.project.latestRelease?.tagName ? ['RELEASE=' + context.project.latestRelease.tagName] : []),
          ] : []),
          'NOTES=' + blog.posts.length,
          'AGENTS=' + (context.members?.length || 0),
          'MEMORY=' + (context.memory?.length || 0),
          'TASKS=' + (context.tasks || 0),
        ].join('\n'),
      }
    case 'ai':
      return assistant(args, source, files, { ...context, page:cwd==='/' && !files['/README.md'] ? null : contextFor(cwd) })
    case 'neofetch': {
      const seconds = Math.floor(performance.now() / 1000)
      return {
        text: [
          '  /\\_/\\     gqy20@study',
          ' ( o.o )    Qingyu Ge',
          '  > ^ <     AI Agent · MCP',
          '',
          msg('shellInfo'),
          'Notes    ' + blog.posts.length + msg('posts'),
          'Projects ' + (context.total ?? '—'),
          'Uptime   ' + Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's',
          files['/tasks.log'],
        ].join('\n'),
      }
    }
    case 'echo':
      return { text: args.join(' ') }
    case 'sl':
    case 'donut':
    case 'rain':
      return { animation: cmd.toLowerCase() }
    case 'watch': {
      const target = args[0] || 'status'
      return ['status', 'shots', 'clues', 'plans'].includes(target)
        ? { watch: target }
        : { text: 'watch [status | shots | clues | plans]' }
    }
    case '?':
    case 'help':
      return args[0] === '--all' ? { text: manual } : { guide: true }
    case 'demo': return { demo: true }
    case 'shuffle': return { shuffle: surprises[Math.floor(Math.random() * surprises.length)] }
    case 'git': return args[0] === 'graph' ? { exhibit: 'graph' } : { text: msg('gitTimeline') }
    case 'projects': return args[0] === '--orbit' ? { exhibit: 'orbit' } : { action:'projects' }
    case 'coffee': case 'whoami': case 'papers': case 'skills':
      return { exhibit: cmd.toLowerCase() }
    case 'fortune': {
      const posts = blog.posts.filter(p => p.published !== false)
      const post = posts[Math.floor(Math.random() * posts.length)]
      return post ? { text: readingNote(post).join('\n') + '\n' + post.date } : { text:msg('noPostsYet') }
    }
    case 'ls': {
      const names = entries(target,files)
      if (!names.length) return {text:missing,error:true}
      const page = names.includes('README.md') ? contextFor(target) : null
      if (!page?.items.length || args.length) return {text:names.join('   ')}
      const children = new Set(page.items.map(item=>item.dir+'/'))
      const extras = names.filter(name=>!children.has((cwd==='/'?'':cwd)+'/'+name))
      return {listing:{extras, items:page.items, base:cwd==='/'?'/':cwd+'/'},text:[extras.join('   '),numbered(page.items),msg('openNumber')].filter(Boolean).join('\n')}
    }
    case 'pwd':
      return { text: cwd }
    case 'cd': {
      const dir = args.length ? target : '/'
      return entries(dir,files).length ? { cwd: dir } : { text: missing, error: true }
    }
    case 'cat':
      if (!args.length) return { animation: 'cat' }
      return files[target] == null ? { text: missing, error: true } : { text: files[target] }
    case 'grep': {
      if (args.length !== (source != null ? 1 : 2)) return { text: msg('grepUsage') }
      const data = source ?? files[path(args[1])]
      return {
        text:
          data == null
            ? msg('fileNotFound')
            : data
                .split('\n')
                .filter((row) => row.toLowerCase().includes(args[0].toLowerCase()))
                .join('\n') || msg('noMatches'),
      }
    }
    case 'history':
      return { text: history.join('\n') }
    case 'plans':
      return { text: files['/pool/plans.txt'] }
    case 'shots':
      return { text: files['/pool/shots.log'] }
    case 'clues':
      return { text: files['/wolf/review.log'] }
    case 'status':
      return { text: files['/tasks.log'] }
    default:
      return commands.includes(cmd.toLowerCase())
        ? { action: cmd.toLowerCase() }
        : { text: msg('unknownCommand'), error: true }
  }
}

function entries(dir,files) {
  const prefix = dir==='/' ? '/' : dir+'/'
  const names = new Set()
  for (const key of Object.keys(files)) {
    if (!key.startsWith(prefix)) continue
    const [name, child] = key.slice(prefix.length).split('/')
    names.add(name + (child ? '/' : ''))
  }
  return [...names]
}

export function completions(line, cwd, files, ai = false) {
  if (ai && line.startsWith('/')) return skills.map((s) => '/' + s).filter((x) => x.startsWith(line))
  const pipe = line.lastIndexOf('|')
  if (pipe >= 0) {
    const head = line.slice(0, pipe + 1) + ' '
    return completions(line.slice(pipe + 1).trimStart(), cwd, files).map((c) => head + c)
  }
  if (!line) return []
  if (parseInput(line).pending) return []
  const prefix = line.slice(0, Math.max(line.lastIndexOf(' '), line.lastIndexOf('\n')) + 1)
  const word = line.slice(prefix.length)
  if (prefix === "learn " || prefix === "learn git ") return ["learn git",...lessonTerms.map(t=>'learn git '+t)].filter(s=>s.startsWith(line))
  if (prefix === 'ai ') return skills.filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (prefix === 'ai arena ')
    return ['pool', 'wolf', 'relay', 'maze'].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (flags[prefix.trim()] && Object.hasOwn(flags, prefix.trim()))
    return flags[prefix.trim()].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (!prefix) return commands.filter(c => c.startsWith(word) && (c !== "related" || cwd!=='/' || word.startsWith('rela')))
  if (prefix === 'git ' || prefix === 'projects ' || prefix === 'help ')
    return ['git graph', 'projects --orbit', 'help --all'].filter(cmd => cmd.startsWith(line))
  if (prefix === 'watch ')
    return ['status', 'plans', 'shots', 'clues'].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (!/^(ls|cd|cat|grep|open) /.test(line)) return []
  const dir = word.slice(0, word.lastIndexOf('/') + 1)
  const targetDir = dir ? runCommand('cd ' + dir, cwd, files, []).cwd : cwd
  if (!targetDir) return []
  return entries(targetDir,files)
    .map((n) => dir + n)
    .filter((n) => n.startsWith(word) && (!line.startsWith('cd ') || n.endsWith('/')))
    .map((n) => prefix + n)
}
