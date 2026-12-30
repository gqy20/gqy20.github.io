import { msg } from '../../../i18n/terminal.js'
import { groups } from './discovery.js'

const catalog = new Map(groups.flatMap(([, entries]) => entries))
const favorites = ['projects --orbit', 'ai society', 'coffee']
const labels = {
  'projects --orbit': msg('qLaunch'),
  'ai society': msg('qTown'),
  coffee: msg('qRead'),
  'git graph': msg('qGraph'),
}

export function suggested(cwd, history, ai) {
  const choices = ai
    ? ['ai debate', 'ai society', 'ai memory']
    : cwd.startsWith('/courses')
      ? ['learn', 'related', 'ai explain']
      : cwd.startsWith('/blog')
        ? ['related', 'cat README.md', 'coffee']
        : cwd.startsWith('/projects/')
          ? ['ai explain', 'related', 'projects --orbit']
          : cwd.startsWith('/projects')
            ? ['projects --orbit', 'git graph', 'skills']
            : cwd === '/'
              ? favorites
              : ['ls', 'related', 'ai explain']
  const recent = [...new Set(history.slice().reverse())].filter(
    (cmd) =>
      catalog.has(cmd) &&
      !choices.includes(cmd) &&
      !['exit', 'clear', 'ai forget', 'history', 'demo', 'ai exit'].includes(cmd),
  )
  const rows = (commands) =>
    commands.map((cmd) => [ai ? '/' + cmd.slice(3) : cmd, labels[cmd] || catalog.get(cmd)])
  return { picks: rows(choices), recent: ai ? [] : rows(recent.slice(0, 4)) }
}

export function relatedCommands(draft, ai) {
  if (!draft || draft.includes('\n')) return []
  const text = ai ? 'ai ' + draft.replace(/^\//, '') : draft
  const family = {
    projects: ['projects', 'projects --orbit', 'git graph', 'skills'],
    ai: ['ai', 'ai spawn 8', 'ai society', 'ai debate'],
    git: ['git graph', 'learn git branch'],
  }
  const list = Object.hasOwn(family, text)
    ? family[text]
    : [...catalog.keys()].filter((cmd) => cmd.startsWith(text))
  return list.slice(0, 4).map((cmd) => [ai ? '/' + cmd.slice(3) : cmd, catalog.get(cmd)])
}
