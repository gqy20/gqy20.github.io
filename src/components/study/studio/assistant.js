import { msg } from '../../../i18n/terminal.js'
import { candidates, names, statement } from './council.js'
import { shoot } from './pool.js'

export const skills = [
  'help',
  'ask',
  'spawn',
  'ps',
  'arena',
  'analyze',
  'explain',
  'fork',
  'diff',
  'dream',
  'society', 'debate',
  'memory',
  'remember',
  'forget',
  'exit',
]
const guide = [
  msg('assistantExit'),
  '/arena pool   /arena wolf   /arena relay   /arena maze',
  msg('helpExplain'),
  msg('helpFork'),
  msg('helpSpawn'),
  msg('helpMemory'),
  msg('helpDebate'),
  msg('helpDream'),
].join('\n')
const roster = ['Miso', 'Nova', 'Echo', 'Luna', 'Pico', 'Kite', 'Mori', 'Sora']

function analyze(source, context) {
  if (!context.claims?.length) return { text: msg('wolfNotStarted') }
  const rows = source.trim().split('\n')
  const claims = rows.map((row) => context.claims.find((c) => names[c.by] + ' › ' + statement(c) === row))
  if (claims.some((c) => !c)) return { text: msg('useTranscript') }
  const shared = candidates(claims)
  const lines = claims.map((c, i) => {
    const prior = candidates(claims.slice(0, i))
    const left = candidates(claims.slice(0, i + 1))
    const removed = prior.filter((x) => !left.includes(x)).map((x) => names[x])
    return names[c.by] + '  ' + (removed.length ? msg('ruleOut') + removed.join(msg('comma')) : msg('assistantNoNewExclusions'))
  })
  const conclusion =
    shared.length === 1
      ? msg('only') + names[shared[0]] + msg('onlyWolf')
      : msg('undecided') + shared.map((x) => names[x]).join(msg('comma')) + msg('period')
  return { text: [...lines, conclusion].join('\n') }
}

function score(shot) {
  return shot.score < 0 ? msg('scratch') : shot.score ? msg('scored') + shot.score : msg('miss')
}

export function assistant(args, source, files, context) {
  const { members = [], memory = [], pool, branch } = context
  const [skill, ...rest] = args
  const question = rest.join(' ')
  switch (skill) {
    case undefined:
      return { mode: true, text: msg('assistantGreeting') }
    case 'exit':
      return { mode: false }
    case 'help':
      return { text: guide }
    case 'spawn': {
      const count = Number(rest[0] === '--count' ? rest[1] : (rest[0] ?? 1))
      if (!Number.isInteger(count) || count < 1 || count > 256) return { text: msg('memberLimit'), error: true }
      const group = Array.from(
        { length: count },
        (_, i) => roster[i % roster.length] + (i < 8 ? '' : '-' + (1 + Math.floor(i / 8))),
      )
      return { text: group.join('\n'), members: group }
    }
    case 'ps':
      return {
        text: members.length
          ? members.length + msg('memberCount') + members.join('  ')
          : msg('emptyCrew'),
      }
    case 'arena': {
      if (rest[0] === 'maze') return { experiment: 'maze', options: { seed: rest[1] } }
      const action = { pool: 'race', wolf: 'wolf', relay: 'relay' }[rest[0]]
      return typeof action === 'string' ? { action } : { text: 'ai arena pool | wolf | relay | maze' }
    }
    case 'analyze':
      return analyze(source ?? files['/wolf/chat.log'] ?? '', context)
    case 'explain': {
      const log = files['/pool/shots.log']
      const hasShots = context.hasShots ?? !!log
      if (context.page && source == null && !(context.cwd === '/' && hasShots)) return { text: context.page.explanation }
      if (!pool || !hasShots || !log) return { text: msg('noShotsYetTryRelay') }
      if (source != null && source !== log) return { text: msg('fullShotLog') }
      const ideal = shoot(pool.table, pool.plan, 0)
      const actual = shoot(pool.table, pool.plan, pool.error)
      return {
        text: [
          ...log.split('\n').filter((row) => !/^\d/.test(row)),
          msg('sameRoute', { id: pool.plan.id }),
          pool.error + '°  ' + score(actual) + '   /   0°  ' + score(ideal),
          actual.score !== ideal.score
            ? msg('errorMatters')
            : msg('sameScore'),
        ].join('\n'),
      }
    }
    case 'fork': {
      const error = Number(rest[0] ?? 0)
      if (!pool || !Number.isFinite(error) || error < 0 || error > 2) return { text: msg('forkUsage') }
      const { table, plan } = pool
      const compare = [pool.error, error].map((angle) => {
        const shot = shoot(table, plan, angle)
        return angle + '°  ' + score(shot) + ' · ' + shot.outcome
      })
      const text = msg('testDifference', { id: plan.id, first: compare[0], second: compare[1] })
      return { text, branch: text }
    }
    case 'diff':
      return { text: branch || msg('tryAiFork03') }
    case 'remember':
      if (!question) return { text: msg('aiRememberText') }
      return { memory: [...memory, question.slice(0, 200)].slice(-12), text: msg('savedForThisWorkstationSession') }
    case 'society': return { exhibit: 'society', topic: question }
    case 'debate': return { exhibit: 'debate', topic: question }
    case 'memory':
      return { exhibit:'memory', text: memory.join('\n') || msg('noSessionMemoriesYet') }
    case 'forget':
      return { text: msg('sessionMemoryCleared'), memory: [] }
    case 'dream': {
      const hero = members[0] || 'BitCat'
      const scene =
        memory.at(-1) || (context.claims?.length ? msg('dreamLie') : msg('dreamCueBall'))
      return {
        text:
          hero +
          msg('dreamStart') +
          scene +
          msg('dreamEnd') +
          (members.length > 1 ? members[1] : msg('theCatByTheWindow')) +
          msg('dreamRecord'),
      }
    }
    case 'ask':
      if (/狼|发言|证词|嫌疑|wolf|clue|statement|suspect|testimony/i.test(question)) return assistant(['analyze'], null, files, context)
      if (/球|杆|台球|偏差|pool|ball|shot|angle|miss/i.test(question)) return assistant(['explain'], null, files, context)
      if (/状态|任务|在做什么|status|task|progress/i.test(question)) return { text: files['/tasks.log'] }
      if (/记忆|记得|memor|recall/i.test(question)) return assistant(['memory'], null, files, context)
      return { text: msg('assistantHelp') }
    default:
      return assistant(['ask', ...args], source, files, context)
  }
}
