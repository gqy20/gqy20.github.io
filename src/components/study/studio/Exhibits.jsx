import ProjectOrbit from './ProjectOrbit.jsx'
import blog from '../../../data/blog/index.js'
import { readingNote } from '../readingNotes.js'
import { categoryLabel } from '../../../data/categories.js'
import { msg } from '../../../i18n/terminal.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { profiles } from '../../../data/projectProfiles.js'
import { tagline } from '../../../data/identity.js'
import { skills } from './assistant.js'

// Commands own their selection. The shell handles only focus and dismissal.
function useKeys(keyboard, handle) {
  useLayoutEffect(() => {
    keyboard.current = handle
    return () => {
      keyboard.current = null
    }
  })
}

function nextItem(key, index, count) {
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, PageUp: -8, PageDown: 8 }[key]
  return delta ? (((index + delta) % count) + count) % count : null
}
const colors = ['#85e8cb', '#ffbf83', '#9abff5', '#cdabff', '#ee98ae', '#ccd772']
function polar(i, count, radius) {
  const a = (2 * Math.PI * i) / count - Math.PI / 2
  return [320 + Math.cos(a) * radius, 185 + Math.sin(a) * radius]
}
function Controls({ items, index, select, children }) {
  return (
    <div className="q-controls">
      <button onClick={() => select((index + items.length - 1) % items.length)} aria-label={msg('previous')}>
        −
      </button>
      <small>
        {index + 1} / {items.length}
      </small>
      <button onClick={() => select((index + 1) % items.length)} aria-label={msg('next')}>
        +
      </button>
      {children}
    </div>
  )
}

// The explorer uses actual repository creation dates, not a generated commit log.
function Repositories({ projects, kind, open, keyboard }) {
  const [index, select] = useState(0)
  const [group, setGroup] = useState('')
  const groups = [...new Set(projects.map((p) => p.category))]
  const items = projects
    .filter((p) => !group || p.category === group)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const current = items[index] || items[0]
  useKeys(keyboard, (key) => {
    if (!current) return false
    if (kind === 'graph' && ['ArrowUp', 'ArrowDown'].includes(key)) {
      const row = groups[nextItem(key, groups.indexOf(current.category), groups.length)]
      const candidates = items.map((project, i) => (project.category === row ? i : -1)).filter((i) => i >= 0)
      select(candidates.reduce((near, i) => (Math.abs(i - index) < Math.abs(near - index) ? i : near)))
    } else if (kind === 'skills' && ['ArrowUp', 'ArrowDown'].includes(key)) {
      const categories = ['', ...groups]
      setGroup(categories[nextItem(key, categories.indexOf(group), categories.length)])
      select(0)
    } else if (key === 'Enter') open(current.name)
    else {
      const next = nextItem(key, index, items.length)
      if (next == null) return false
      select(next)
    }
    return true
  })
  if (!current) return <p>{msg('noProjectDataYet')}</p>
  const points = items.map((project, i) => [
    32 + (i / Math.max(items.length - 1, 1)) * 576,
    70 + groups.indexOf(project.category) * 44,
  ])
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
              {categoryLabel(name)} <small>{projects.filter((p) => p.category === name).length}</small>
            </button>
          ))}
        </div>
      ) : (
        <svg viewBox="0 0 640 370" aria-label={msg('projectTimeline')}>
          <text x="20" y="24">
            created · {items[0].createdAt.slice(0, 10)} — {items.at(-1).createdAt.slice(0, 10)}
          </text>
          {groups.map((name, i) => (
            <line key={name} x1="18" y1={70 + i * 44} x2="622" y2={70 + i * 44} stroke="#254651" />
          ))}
          <polyline points={points.join(' ')} stroke="#6cafa2" opacity=".5" fill="none" />
          {points.map(([x, y], i) => (
            <g
              key={items[i].name}
              onPointerMove={(event) => {
                if (event.movementX || event.movementY) select(i)
              }}
              onClick={() => select(i)}
            >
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
        <button aria-live="polite" onClick={() => open(current.name)}>
          {current.name}
        </button>
        <small>
          {current.createdAt.slice(0, 10)} · {categoryLabel(current.category)}
        </small>
      </Controls>
      <p>{profiles[current.name]?.summary || current.description}</p>
      {kind === 'skills' && <small>{profiles[current.name]?.steps?.join('  ›  ')}</small>}
    </div>
  )
}

function Papers({ keyboard }) {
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
  const paper = papers?.[index]
  const links = papers?.filter((p) => paper.refs?.includes(p.id) || p.refs?.includes(paper.id)) || []
  const [branch, highlight] = useState(-1)
  const list = useRef(null)
  const source = useRef(null)
  function visit(next) {
    highlight(-1)
    select(next)
  }
  useKeys(keyboard, (key) => {
    if (!paper) return false
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (!links.length) return false
      const next = nextItem(key, branch < 0 && key === 'ArrowUp' ? 0 : branch, links.length)
      highlight(next)
      list.current.children[next]?.scrollIntoView?.({ block: 'nearest' })
    } else if (key === 'Enter' && links[branch]) visit(papers.indexOf(links[branch]))
    else if (key === 'Enter' || key === 'o') source.current.click()
    else {
      const next = nextItem(key, index, papers.length)
      if (next == null) return false
      visit(next)
    }
    return true
  })
  if (!paper) return <p>{papers ? msg('couldntLoadTheCitationGraph') : msg('loadingPapers')}</p>
  return (
    <>
      <Controls items={papers} index={index} select={visit}>
        <a ref={source} href={paper.url} target="_blank" rel="noreferrer">
          {paper.name}
        </a>
        <small>{paper.year}</small>
      </Controls>
      <p>{paper.summary}</p>
      <div className="q-branches" ref={list}>
        {links.map((p, i) => (
          <button
            key={p.id}
            aria-current={branch === i || undefined}
            onClick={() => visit(papers.indexOf(p))}
          >
            <small>
              {i === links.length - 1 ? '└' : '├'}─{' '}
              {paper.refs?.includes(p.id) ? msg('references') : msg('citations')}
            </small>{' '}
            {p.name}
          </button>
        ))}
      </div>
    </>
  )
}

function useSteps(length, keyboard, toggle) {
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
  function playback() {
    if (step === length - 1) {
      set(0)
      playing(true)
    } else playing(!play)
  }
  useKeys(keyboard, (key) => {
    if (key === 'Enter') toggle()
    else if (key === ' ') playback()
    else {
      const next = nextItem(key, step, length)
      if (next == null) return false
      playing(false)
      set(next)
    }
    return true
  })
  const controls = (
    <div className="q-controls">
      <button onClick={playback}>
        {step === length - 1 ? msg('replay') : play ? msg('pause') : msg('play')}
      </button>
      <button
        disabled={step === length - 1}
        onClick={() => {
          playing(false)
          set(step + 1)
        }}
      >
        {msg('step')}
      </button>
      <small>
        {msg('localSimulation')} {step + 1}/{length}
      </small>
    </div>
  )
  return [step, controls]
}

function Debate({ topic, members, keyboard }) {
  const [vote, setVote] = useState(false)
  const [step, controls] = useSteps(5, keyboard, () => setVote(!vote))
  const turns = [
    msg('debatePilot'),
    msg('debateBias'),
    msg('debateControl'),
    vote ? msg('debateCounter') : msg('debateMeasure'),
    vote ? msg('debateWait') : msg('debateProceed'),
  ]
  return (
    <>
      <p>{topic || msg('shouldAgentsRememberEveryConversation')}</p>
      {turns.slice(0, step + 1).map((line, i) => (
        <div className="q-turn" key={i}>
          <b>{members[i % (members.length || 3)] || ['Miso', 'Nova', 'Echo'][i % 3]}</b> {line}
        </div>
      ))}
      {controls}
      <button aria-pressed={vote} onClick={() => setVote(!vote)}>
        {vote ? msg('withdrawChallenge') : msg('addCounterexample')}
      </button>
    </>
  )
}

function Society({ topic, keyboard, members, remember, follow }) {
  const [closed, setClosed] = useState(false)
  const [step, controls] = useSteps(5, keyboard, () => setClosed(!closed))
  const agents = [
    msg('cafe'),
    msg('florist'),
    msg('library'),
    msg('park'),
    msg('station'),
    msg('pier'),
    msg('theater'),
    msg('square'),
  ]
  const routes = closed ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 7, 2, 6, 3, 5, 4]
  const known = routes.slice(0, 1 + step * (closed ? 1 : 2))
  const delivery = members.length
    ? msg('qDelivery', { agent: members[known.at(-1) % members.length], place: agents[known.at(-1)] })
    : ''
  const result = [
    topic || msg('coffeeIsFreeToday'),
    closed ? msg('oneWay') : msg('twoWay'),
    known.length + msg('newsCount'),
    delivery,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <p>
        {topic || msg('coffeeIsFreeToday')} · {known.length}
        {msg('newsCount')}
      </p>
      <svg viewBox="60 -10 520 400" aria-label={msg('townNews')}>
        <circle cx="320" cy="185" r="96" fill="#0d21319c" stroke="#365760" strokeDasharray="2 6" />
        <circle cx="320" cy="185" r="71" fill="none" stroke="#234754" />
        {agents.map((name, i) => {
          const [x, y] = polar(i, 8, 143),
            j = (i + 1) % 8
          const [a, b] = polar(j, 8, 143)
          const [tx, ty] = polar(i, 8, i===2 || i===6 ? 165 : 186)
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
              {known.includes(i) && <circle cx={x} cy={y} r="21" fill="#ffbe7322" />}
              <circle cx={x} cy={y} r="12" fill={known.includes(i) ? '#ffc480' : '#527581'} />
              <text
                x={tx}
                y={ty + 6}
                textAnchor={i===2 ? 'start' : i===6 ? 'end' : 'middle'}
                style={{ fill: known.includes(i) ? '#ffce90' : '#9cb7c2' }}
              >
                {name}
              </text>
            </g>
          )
        })}
        <text x="320" y="191" textAnchor="middle">
          {closed ? msg('oneWay') : msg('twoWay')}
        </text>
      </svg>
      {delivery && <small aria-live="polite">{delivery}</small>}
      {controls}
      <button aria-pressed={closed} onClick={() => setClosed(!closed)}>
        {closed ? msg('reconnectTheSquare') : msg('disconnectSquare')}
      </button>
      <div className="q-controls">
        <button onClick={() => remember(result)}>{msg('qSaved')}</button>
        {members.length > 0 && <button onClick={() => follow('debate')}>{msg('qLink')}</button>}
      </div>
    </>
  )
}

function Memories({ memory, keyboard }) {
  const [size, setSize] = useState(2)
  const items = memory.length
    ? memory
    : [msg('memoryLane'), msg('rememberToWaterThePlants'), msg('itsDrizzlingOutside'), msg('memoryBookmark')]
  useKeys(keyboard, (key) => {
    const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[key]
    if (!delta) return false
    setSize(Math.max(0, Math.min(items.length, Math.min(size, items.length) + delta)))
    return true
  })
  return (
    <>
      <p>{memory.length ? msg('sessionMemory') : msg('sampleMemoryHint')}</p>
      <label>
        {msg('memoryWindow')} {Math.min(size, items.length)}　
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

function Related({ items, keyboard, open }) {
  const [index, select] = useState(0)
  const list = useRef(null)
  useKeys(keyboard, (key) => {
    if (key === 'Enter') {
      open(items[index])
      return true
    }
    const next = nextItem(key, index, items.length)
    if (next == null) return false
    select(next)
    list.current.children[next]?.scrollIntoView?.({ block: 'nearest' })
    return true
  })
  return (
    <div ref={list} className="q-results" role="group" aria-label={msg('relatedItems')}>
      {items.map((item, i) => (
        <button
          type="button"
          key={item.dir}
          aria-current={i === index ? 'true' : undefined}
          onFocus={() => select(i)}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) select(i)
          }}
          onClick={() => open(item)}
        >
          <small>{item.kind}</small>
          <span>{item.title}</span>
          <code>{item.dir}</code>
        </button>
      ))}
    </div>
  )
}

function Coffee({ open }) {
  const [post] = useState(() => {
    const posts = blog.posts.filter((p) => p.published !== false)
    return posts[Math.floor(Math.random() * posts.length)]
  })
  return (
    <>
      <div className="q-cup" aria-label={msg('pouringCoffee')} role="img">
        <i />
      </div>
      {post && (
        <button className="q-coffee-note" onClick={() => open('/blog/' + post.slug)}>
          <span>{readingNote(post)[0]}</span>
          <small>{msg('qPickNote')} ↗</small>
        </button>
      )}
    </>
  )
}

export default function Exhibit({ job, session, projects, action, keyboard, follow, remember }) {
  const kind = job.exhibit
  let body
  if (kind === 'related')
    body = (
      <Related items={job.items} keyboard={keyboard} open={(item) => action({ path: item.path }, session)} />
    )
  if (kind === 'papers') body = <Papers keyboard={keyboard} />
  if (kind === 'debate')
    body = <Debate keyboard={keyboard} topic={job.topic} members={session.members || []} />
  if (kind === 'society')
    body = (
      <Society
        keyboard={keyboard}
        topic={job.topic}
        members={session.members || []}
        follow={follow}
        remember={remember}
      />
    )
  if (kind === 'memory') body = <Memories keyboard={keyboard} memory={session.memory || []} />
  if (kind === 'coffee') body = <Coffee open={(path) => action({ path }, session)} />
  if (kind === 'orbit')
    body = (
      <ProjectOrbit
        projects={projects}
        snapshot={job.snapshot}
        initial={session.cwd.split('/')[2]}
        keyboard={keyboard}
        open={(project, snapshot) =>
          action({ project }, { ...session, returnView: { exhibit: 'orbit', snapshot } })
        }
      />
    )
  if (kind === 'whoami')
    body = (
      <div className="q-id">
        <pre>{'  /\\_/\\\n ( o.o )   葛庆宇  ·  Qingyu Ge\n  > ^ <    gqy20@study'}</pre>
        <p>{tagline}</p>
        <button onClick={() => action('about', session)}>{msg('aboutMe')}</button>
      </div>
    )
  if (['graph', 'skills'].includes(kind))
    body = (
      <Repositories
        keyboard={keyboard}
        projects={projects}
        kind={kind}
        open={(project) => action({ project }, session)}
      />
    )
  return <div className={'q-exhibit q-' + kind}>{body}</div>
}
