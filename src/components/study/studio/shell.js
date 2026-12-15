import { manual, surprises } from './discovery.js'
import { readingNote } from '../readingNotes.js'
import { assistant, skills } from './assistant.js'
import { toys, flags, experiment } from './experiments.js'
import blog from '../../../data/blog/index.json'

export const commands = [
  ...toys,
  'neofetch',
  'demo', 'shuffle', 'whoami', 'git', 'papers', 'skills', 'fortune', '?',
  'env',
  'open',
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
      if (!words.length) return { error: '管道前缺少命令' }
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
      return { text: '管道支持 grep、ai、swarm、stars、life、bonsai' }
    const next = execute(words, cwd, files, history, context, result)
    if (
      index < stages.length - 1 &&
      (next.text == null || next.action || next.mode != null || next.cwd || next.error)
    )
      return { text: next.text || '只有文本输出可以传入下一条命令。' }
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
  const entries = (dir) => [
    ...new Set(
      Object.keys(files).flatMap((key) => {
        const prefix = dir === '/' ? '/' : dir + '/'
        if (!key.startsWith(prefix)) return []
        const [name, child] = key.slice(prefix.length).split('/')
        return [name + (child ? '/' : '')]
      }),
    ),
  ]
  const target = path(args[0])
  const missing = '找不到 ' + target
  if (toys.includes(cmd.toLowerCase())) return experiment(cmd.toLowerCase(), args, source, previous.members)
  switch (cmd.toLowerCase()) {
    case 'open':
      return context.project
        ? { action: { project: context.project.name } }
        : { text: '先进入项目目录，例如 cd ~/projects/cc_plugins', error: true }
    case 'env':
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
      return assistant(args, source, files, context)
    case 'neofetch': {
      const seconds = Math.floor(performance.now() / 1000)
      return {
        text: [
          '  /\\_/\\     gqy20@study',
          ' ( o.o )    Qingyu Ge',
          '  > ^ <     AI Agent · MCP',
          '',
          'Shell    qsh · 本地模拟',
          'Notes    ' + blog.posts.length + ' 篇',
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
    case 'git': return args[0] === 'graph' ? { exhibit: 'graph' } : { text: 'git graph · 项目创建时间线' }
    case 'projects': return args[0] === '--orbit' ? { exhibit: 'orbit' } : { action:'projects' }
    case 'coffee': case 'whoami': case 'papers': case 'skills':
      return { exhibit: cmd.toLowerCase() }
    case 'fortune': {
      const posts = blog.posts.filter(p => p.published !== false)
      const post = posts[Math.floor(Math.random() * posts.length)]
      return post ? { text: readingNote(post).join('\n') + '\n' + post.date } : { text:'暂无笔记' }
    }
    case 'ls':
      return entries(target).length ? { text: entries(target).join('   ') } : { text: missing, error: true }
    case 'pwd':
      return { text: cwd }
    case 'cd': {
      const dir = args.length ? target : '/'
      return entries(dir).length ? { cwd: dir } : { text: missing, error: true }
    }
    case 'cat':
      if (!args.length) return { animation: 'cat' }
      return files[target] == null ? { text: missing, error: true } : { text: files[target] }
    case 'grep': {
      if (args.length !== (source != null ? 1 : 2)) return { text: 'grep 关键词 文件名' }
      const data = source ?? files[path(args[1])]
      return {
        text:
          data == null
            ? '文件不存在'
            : data
                .split('\n')
                .filter((row) => row.toLowerCase().includes(args[0].toLowerCase()))
                .join('\n') || '无匹配',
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
        : { text: '未找到命令，输入 help 查看。', error: true }
  }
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
  if (prefix === 'ai ') return skills.filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (prefix === 'ai arena ')
    return ['pool', 'wolf', 'relay', 'maze'].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (flags[prefix.trim()] && Object.hasOwn(flags, prefix.trim()))
    return flags[prefix.trim()].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (!prefix) return commands.filter((c) => c.startsWith(word))
  if (prefix === 'git ' || prefix === 'projects ' || prefix === 'help ')
    return ['git graph', 'projects --orbit', 'help --all'].filter(cmd => cmd.startsWith(line))
  if (prefix === 'watch ')
    return ['status', 'plans', 'shots', 'clues'].filter((c) => c.startsWith(word)).map((c) => prefix + c)
  if (!/^(ls|cd|cat|grep) /.test(line)) return []
  const dir = word.slice(0, word.lastIndexOf('/') + 1)
  const list = runCommand('ls ' + (dir || '.'), cwd, files, []).text
  if (list.startsWith('找不到 ')) return []
  return list
    .split('   ')
    .map((n) => dir + n)
    .filter((n) => n.startsWith(word) && (!line.startsWith('cd ') || n.endsWith('/')))
    .map((n) => prefix + n)
}
