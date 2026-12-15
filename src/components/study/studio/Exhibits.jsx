import { useEffect, useState } from 'react'
import { profiles } from '../../../data/projectProfiles.js'
import { tagline } from '../../../data/identity.js'
import { skills } from './assistant.js'

const colors = ['#85e8cb', '#ffbf83', '#9abff5', '#cdabff', '#ee98ae', '#ccd772']
function polar(i, count, radius) {
  const a = (2 * Math.PI * i) / count - Math.PI / 2
  return [320 + Math.cos(a) * radius, 185 + Math.sin(a) * radius]
}
function Controls({ items, index, select, children }) {
  return (
    <div className="q-controls">
      <button onClick={() => select((index + items.length - 1) % items.length)} aria-label="上一项">
        −
      </button>
      <small>
        {index + 1} / {items.length}
      </small>
      <button onClick={() => select((index + 1) % items.length)} aria-label="下一项">
        +
      </button>
      {children}
    </div>
  )
}

// The explorer uses actual repository creation dates, not a generated commit log.
function Repositories({ projects, kind, open }) {
  const [index, select] = useState(0)
  const [group, setGroup] = useState('')
  const groups = [...new Set(projects.map((p) => p.category))]
  const items = projects
    .filter((p) => !group || p.category === group)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const current = items[index] || items[0]
  if (!current) return <p>还没有项目数据。</p>
  const points = items.map((project, i) => {
    const radius = 66 + (i % 4) * 34
    return kind === 'orbit'
      ? polar(i, items.length, radius)
      : [32 + (i / Math.max(items.length - 1, 1)) * 576, 70 + groups.indexOf(project.category) * 44]
  })
  return (
    <div className="q-repos">
      {kind === 'skills' ? (
        <div className="q-skills">
          {groups.map((name) => (
            <button
              key={name}
              aria-pressed={group === name}
              onClick={() => {
                select(0)
                setGroup(name === group ? '' : name)
              }}
            >
              {name} <small>{projects.filter((p) => p.category === name).length}</small>
            </button>
          ))}
        </div>
      ) : (
        <svg viewBox="0 0 640 370" aria-label={kind === 'graph' ? '项目创建时间线' : '项目轨道'}>
          {kind === 'orbit' ? (
            <>
              {[66, 100, 134, 168].map((r) => (
                <circle key={r} cx="320" cy="185" r={r} stroke="#26515b" fill="none" />
              ))}
              <text x="320" y="191" textAnchor="middle">
                gqy20
              </text>
            </>
          ) : (
            <>
              <text x="20" y="24">
                created · {items[0].createdAt.slice(0, 10)} — {items.at(-1).createdAt.slice(0, 10)}
              </text>
              {groups.map((name, i) => (
                <line key={name} x1="18" y1={70 + i * 44} x2="622" y2={70 + i * 44} stroke="#254651" />
              ))}
              <polyline points={points.join(' ')} stroke="#6cafa2" opacity=".5" fill="none" />
            </>
          )}
          {points.map(([x, y], i) => (
            <g key={items[i].name} onPointerEnter={() => select(i)} onClick={() => select(i)}>
              <circle cx={x} cy={y} r="12" fill="transparent">
                <title>{items[i].name}</title>
              </circle>
              <circle
                className="q-star"
                cx={x}
                cy={y}
                r={index === i ? 8 : 4}
                fill={colors[groups.indexOf(items[i].category) % colors.length]}
              />
              {i === index && <circle cx={x} cy={y} r="15" fill="none" stroke="#fff" opacity=".7" />}
            </g>
          ))}
        </svg>
      )}
      <Controls items={items} index={index} select={select}>
        <button onClick={() => open(current.name)}>{current.name}</button>
        <small>
          {current.createdAt.slice(0, 10)} · {current.category}
        </small>
      </Controls>
      <p>{profiles[current.name]?.summary || current.description}</p>
      {kind === 'skills' && <small>{profiles[current.name]?.steps?.join('  ›  ')}</small>}
    </div>
  )
}

function Papers() {
  const [papers, setPapers] = useState(null)
  const [index, select] = useState(0)
  useEffect(() => {
    let current = true
    import('../../lab/papers.js')
      .then(({ catalog }) => {
        const linked = catalog.filter(
          (p) =>
            p.refs?.some((id) => catalog.some((q) => q.id === id)) ||
            catalog.some((q) => q.refs?.includes(p.id)),
        )
        if (current) setPapers(linked.sort((a, b) => (b.refs?.length || 0) - (a.refs?.length || 0)))
      })
      .catch(() => {
        if (current) setPapers([])
      })
    return () => {
      current = false
    }
  }, [])
  if (!papers?.length) return <p>{papers ? '未能读取引用图谱' : '正在读取论文…'}</p>
  const paper = papers[index]
  const links = papers.filter((p) => paper.refs?.includes(p.id) || p.refs?.includes(paper.id))
  return (
    <>
      <Controls items={papers} index={index} select={select}>
        <a href={paper.url} target="_blank" rel="noreferrer">
          {paper.name}
        </a>
        <small>{paper.year}</small>
      </Controls>
      <p>{paper.summary}</p>
      <div className="q-branches">
        {links.map((p, i) => (
          <button key={p.id} onClick={() => select(papers.indexOf(p))}>
            <small>
              {i === links.length - 1 ? '└' : '├'}─ {paper.refs?.includes(p.id) ? '引用' : '被引'}
            </small>{' '}
            {p.name}
          </button>
        ))}
      </div>
    </>
  )
}

function useSteps(length) {
  const [step, set] = useState(0)
  const [play, playing] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!play || step >= length - 1) return
    let timer
    const sync = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = setTimeout(() => set((s) => s + 1), 1550)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [step, play, length])
  const controls = (
    <div className="q-controls">
      <button
        onClick={() => {
          if (step === length - 1) {
            set(0)
            playing(true)
          } else playing(!play)
        }}
      >
        {step === length - 1 ? '重播' : play ? '暂停' : '播放'}
      </button>
      <button
        disabled={step === length - 1}
        onClick={() => {
          playing(false)
          set(step + 1)
        }}
      >
        单步
      </button>
      <small>
        本地模拟 · {step + 1}/{length}
      </small>
    </div>
  )
  return [step, controls]
}

function Debate({ topic, members }) {
  const [step, controls] = useSteps(5)
  const [vote, setVote] = useState(false)
  const turns = [
    '先做小规模实验，比较能否更快完成任务。',
    '如果只记录成功案例，结论会偏向预期。',
    '保留对照组，同时记录失败成本。',
    vote ? '增加一组反例，先核对原始记录。' : '按同一指标测量两组结果。',
    vote ? '暂缓判断，等待反例复核。' : '先试行一轮，再决定是否扩大。',
  ]
  return (
    <>
      <p>{topic || '智能体应该保留所有对话记忆吗？'}</p>
      {turns.slice(0, step + 1).map((line, i) => (
        <div className="q-turn" key={i}>
          <b>{members[i % 3] || ['Miso', 'Nova', 'Echo'][i % 3]}</b> {line}
        </div>
      ))}
      {controls}
      <button aria-pressed={vote} onClick={() => setVote(!vote)}>
        {vote ? '撤回质疑' : '加入一条反例'}
      </button>
    </>
  )
}

function Society({ topic }) {
  const [step, controls] = useSteps(5)
  const [closed, setClosed] = useState(false)
  const agents = ['咖啡馆', '花店', '图书馆', '公园', '车站', '码头', '剧院', '广场']
  const routes = closed ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 7, 2, 6, 3, 5, 4]
  const known = routes.slice(0, 1 + step * (closed ? 1 : 2))
  return (
    <>
      <p>
        {topic || '咖啡馆今天免单'} · {known.length}/8 处已收到消息
      </p>
      <svg viewBox="0 0 640 370" aria-label="小镇消息传播">
        {agents.map((name, i) => {
          const [x, y] = polar(i, 8, 143),
            j = (i + 1) % 8
          const [a, b] = polar(j, 8, 143)
          return (
            <g key={name}>
              <line
                x1={x}
                y1={y}
                x2={a}
                y2={b}
                stroke={
                  i === 7 && closed
                    ? 'transparent'
                    : known.includes(i) && known.includes(j)
                      ? '#84e7cc'
                      : '#284851'
                }
                strokeWidth="2"
              />
              <circle cx={x} cy={y} r="11" fill={known.includes(i) ? '#ffc480' : '#527581'} />
              <text x={x} y={y + 31} textAnchor="middle">
                {name}
              </text>
            </g>
          )
        })}
        <text x="320" y="191" textAnchor="middle">
          {closed ? '单路传递' : '双向传递'}
        </text>
      </svg>
      {controls}
      <button aria-pressed={closed} onClick={() => setClosed(!closed)}>
        {closed ? '重新连通广场' : '切断咖啡馆与广场的路径'}
      </button>
    </>
  )
}

function Memories({ memory }) {
  const [size, setSize] = useState(2)
  const items = memory.length
    ? memory
    : ['沿着小路走到书房', '记得给绿植浇水', '窗外下起小雨', '把书签留在第七页']
  return (
    <>
      <p>{memory.length ? '会话记忆' : '示例记忆 · ai remember 一句话'}</p>
      <label>
        回忆窗口 {Math.min(size, items.length)}　
        <input
          type="range"
          min="0"
          max={items.length}
          value={Math.min(size, items.length)}
          onChange={(e) => setSize(+e.target.value)}
        />
      </label>
      {items.map((line, i) => (
        <p key={i} className={i < items.length - size ? 'q-faded' : 'q-turn'}>
          {i < items.length - size ? '·' : '◇'} {line}
        </p>
      ))}
    </>
  )
}

export default function Exhibit({ job, session, projects, action }) {
  const kind = job.exhibit
  let body
  if (kind === 'papers') body = <Papers />
  if (kind === 'debate') body = <Debate topic={job.topic} members={session.members || []} />
  if (kind === 'society') body = <Society topic={job.topic} />
  if (kind === 'memory') body = <Memories memory={session.memory || []} />
  if (kind === 'coffee')
    body = (
      <>
        <div className="q-cup" aria-label="咖啡注入杯中" role="img">
          <i />
        </div>
        <button onClick={() => action('coffee', session)}>带回书房 · 阅读推荐</button>
      </>
    )
  if (kind === 'whoami')
    body = (
      <div className="q-id">
        <pre>{'  /\\_/\\\n ( o.o )   葛庆宇  ·  Qingyu Ge\n  > ^ <    gqy20@study'}</pre>
        <p>{tagline}</p>
        <button onClick={() => action('about', session)}>关于我</button>
      </div>
    )
  if (['orbit', 'graph', 'skills'].includes(kind))
    body = <Repositories projects={projects} kind={kind} open={(project) => action({ project }, session)} />
  return <div className={'q-exhibit q-' + kind}>{body}</div>
}
