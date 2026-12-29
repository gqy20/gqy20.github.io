import { msg } from '../../../i18n/terminal.js'
export const toys = ['sky', 'stars', 'bonsai', 'sand', 'swarm', 'life', 'maze']
export const flags = {
  maze: ['--seed', '--solve'],
  sky: ['now', '--speed', '--meteor', '--constellation'],
  bonsai: ['--seed', '--sakura', '--autumn', '--winter'],
  sand: ['--moon', '--water', '--gravity'],
  swarm: ['--follow', '--chaos', '--predator'],
  life: ['--random', '--glider', '--seed'],
}
export function experiment(name, args, source, members) {
  const options = {}
  const values = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (!arg.startsWith('--')) {
      values.push(arg)
      continue
    }
    if (!flags[name]?.includes(arg)) return { text: msg('unknownArgument') + arg }
    const flag = arg.slice(2)
    if (['speed', 'seed', 'gravity'].includes(flag)) {
      const value = args[++i]
      if (!value || value.startsWith('--')) return { text: arg + msg('needsAValue') }
      options[flag] = value
    } else options[flag] = true
  }
  if (name === 'swarm') {
    const count = Number(values[0] ?? (source ? members?.length || source.split('\n').length : 80))
    if (!Number.isInteger(count) || count < 1 || count > 500) return { text: 'swarm 1–500' }
    options.count = count
    options.members = members
  }
  if (name === 'sky') {
    const date = values[0]
    if (date && date !== 'now') {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
      )
        return { text: 'sky YYYY-MM-DD' }
      options.date = date
    }
    if (options.speed != null && !(+options.speed > 0 && +options.speed <= 1000))
      return { text: 'sky --speed 1–1000' }
  }
  if (name === 'sand' && options.gravity != null && !(+options.gravity >= 0.05 && +options.gravity <= 3))
    return { text: 'sand --gravity 0.05–3' }
  options.seed = options.seed ?? source ?? values[0]
  return { experiment: name, options }
}
