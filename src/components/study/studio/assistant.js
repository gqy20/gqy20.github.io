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
  '本地模拟 · /exit 退出',
  '/arena pool   /arena wolf   /arena relay   /arena maze',
  '/explain  页面说明或击球复盘     /analyze  证词复核',
  '/fork 0.3  试算偏差    /diff  对比两杆',
  '/spawn 20 | swarm     /ps  查看伙伴',
  '/remember 一句话      /memory   /forget',
  '/debate  本地辩论    /society  消息传播    /memory  记忆回放',
  '/dream | stars        /ask 这杆为什么没进？',
].join('\n')
const roster = ['Miso', 'Nova', 'Echo', 'Luna', 'Pico', 'Kite', 'Mori', 'Sora']

function analyze(source, context) {
  if (!context.claims?.length) return { text: '先运行 wolf，等第一位玩家发言。' }
  const rows = source.trim().split('\n')
  const claims = rows.map((row) => context.claims.find((c) => names[c.by] + ' › ' + statement(c) === row))
  if (claims.some((c) => !c)) return { text: '请传入当前对局的发言记录，例如 cat wolf/chat.log | ai analyze' }
  const shared = candidates(claims)
  const lines = claims.map((c, i) => {
    const prior = candidates(claims.slice(0, i))
    const left = candidates(claims.slice(0, i + 1))
    const removed = prior.filter((x) => !left.includes(x)).map((x) => names[x])
    return names[c.by] + '  ' + (removed.length ? '排除 ' + removed.join('、') : '没有新排除')
  })
  const conclusion =
    shared.length === 1
      ? '只有 ' + names[shared[0]] + ' 符合「仅狼说谎」。'
      : '还不能确定，候选有 ' + shared.map((x) => names[x]).join('、') + '。'
  return { text: [...lines, conclusion].join('\n') }
}

function score(shot) {
  return shot.score < 0 ? '白球落袋' : shot.score ? '进球 +' + shot.score : '未进球'
}

export function assistant(args, source, files, context) {
  const { members = [], memory = [], pool, branch } = context
  const [skill, ...rest] = args
  const question = rest.join(' ')
  switch (skill) {
    case undefined:
      return { mode: true, text: '✳ 本地助手   /help 查看能力   /exit 退出' }
    case 'exit':
      return { mode: false }
    case 'help':
      return { text: guide }
    case 'spawn': {
      const count = Number(rest[0] === '--count' ? rest[1] : (rest[0] ?? 1))
      if (!Number.isInteger(count) || count < 1 || count > 256) return { text: '人数范围 1–256', error: true }
      const group = Array.from(
        { length: count },
        (_, i) => roster[i % roster.length] + (i < 8 ? '' : '-' + (1 + Math.floor(i / 8))),
      )
      return { text: group.join('\n'), members: group }
    }
    case 'ps':
      return {
        text: members.length
          ? members.length + ' 位伙伴\n' + members.join('  ')
          : '还没有伙伴。输入 ai spawn 8',
      }
    case 'arena': {
      if (rest[0] === 'maze') return { experiment: 'maze', options: { seed: rest[1] } }
      const action = { pool: 'race', wolf: 'wolf', relay: 'relay' }[rest[0]]
      return typeof action === 'string' ? { action } : { text: 'ai arena pool | wolf | relay | maze' }
    }
    case 'analyze':
      return analyze(source ?? files['/wolf/chat.log'] ?? '', context)
    case 'explain': {
      if (context.page && source == null && !(context.cwd === "/" && files["/pool/shots.log"] && !files["/pool/shots.log"].startsWith("暂无"))) return {text:context.page.explanation}
      const log = files['/pool/shots.log']
      if (!pool || !log || log.startsWith('暂无')) return { text: '还没有击球记录，先试试 relay。' }
      if (source != null && source !== log) return { text: '请传入本局的完整记录：shots | ai explain' }
      const ideal = shoot(pool.table, pool.plan, 0)
      const actual = shoot(pool.table, pool.plan, pool.error)
      return {
        text: [
          ...log.split('\n').filter((row) => !/^\d/.test(row)),
          '同一路线模拟 · ' + pool.plan.id + ' 号球',
          pool.error + '°  ' + score(actual) + '   /   0°  ' + score(ideal),
          actual.score !== ideal.score
            ? '消除偏差后，结果会改变。用 ai fork 0.3 试另一杆。'
            : '这条路线在两次试算中得分相同。',
        ].join('\n'),
      }
    }
    case 'fork': {
      const error = Number(rest[0] ?? 0)
      if (!pool || !Number.isFinite(error) || error < 0 || error > 2) return { text: 'ai fork 0–2（角度）' }
      const { table, plan } = pool
      const compare = [pool.error, error].map((angle) => {
        const shot = shoot(table, plan, angle)
        return angle + '°  ' + score(shot) + ' · ' + shot.outcome
      })
      const text = '同局分支 · ' + plan.id + ' 号球\nA  ' + compare[0] + '\nB  ' + compare[1]
      return { text, branch: text }
    }
    case 'diff':
      return { text: branch || '先用 ai fork 0.3 创建试算分支。' }
    case 'remember':
      if (!question) return { text: 'ai remember 一句话' }
      return { memory: [...memory, question.slice(0, 200)].slice(-12), text: '已记在本次工作站会话里。' }
    case 'society': return { exhibit: 'society', topic: question }
    case 'debate': return { exhibit: 'debate', topic: question }
    case 'memory':
      return { exhibit:'memory', text: memory.join('\n') || '尚无会话记忆。' }
    case 'forget':
      return { text: '已清空会话记忆。', memory: [] }
    case 'dream': {
      const hero = members[0] || 'BitCat'
      const scene =
        memory.at(-1) || (context.claims?.length ? '月亮下有人说了一句假话' : '一颗白球擦过观测站的屋顶')
      return {
        text:
          hero +
          ' 在星图里看见了「' +
          scene +
          '」。\n' +
          (members.length > 1 ? members[1] : '窗边的猫') +
          ' 把它写进了一颗星星。',
      }
    }
    case 'ask':
      if (/狼|发言|证词|嫌疑/.test(question)) return assistant(['analyze'], null, files, context)
      if (/球|杆|台球|偏差/.test(question)) return assistant(['explain'], null, files, context)
      if (/状态|任务|在做什么/.test(question)) return { text: files['/tasks.log'] }
      if (/记忆|记得/.test(question)) return assistant(['memory'], null, files, context)
      return { text: '我能查看任务、复核证词、分析击球和读取会话记忆。试试 /help' }
    default:
      return assistant(['ask', ...args], source, files, context)
  }
}
