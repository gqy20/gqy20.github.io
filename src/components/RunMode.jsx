import { SoundButton, usePageSound } from "./Soundscape.jsx"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  LuBookOpen, LuCheck, LuLink2, LuNetwork,
  LuPause, LuPlay, LuRotateCcw, LuCircleAlert, LuFlaskConical,
} from 'react-icons/lu'
import { featured } from './study/featured.js'
import SheetGrip from './study/SheetGrip.jsx'
import BackControl from './ui/BackControl.jsx'
import { simulate, TrialControls } from './study/Experiment.jsx'
import { projectSearch } from './study/links.js'
import { copyText } from '../utils/clipboard.js'
import { GODOT_RUNTIME_URL, getRuntimeSupportIssue, watchStartup } from '../utils/godotRuntime.js'
import './RunMode.css'

const projects = [{ id: 'intro', name: '总览', Icon: LuNetwork }, ...featured]
const scenes = {
  intro: [
    ['任务', '先确定目标和限制'],
    ['记忆', '找回相关笔记和项目记录'],
    ['工具', '调用工具，核对原始资料'],
    ['结果', '把判断和依据一起留在项目里'],
  ],
  trumanworld: [
    ['事件', '小镇收到一条新消息'],
    ['记忆', '居民根据各自的经历作出反应'],
    ['传播', '消息沿居民之间的关系传播'],
    ['账本', '关系的变化被记入时间线'],
  ],
  issuelab: [
    ['发起', '一篇 BudgetMem 论文进入讨论'],
    ['主持', '主持人建议启动同行评审'],
    ['评审', '正向评审看到价值，批判评审追问成本'],
    ['协作', '数字分身补充了实际部署的难点'],
  ],
  'article-mcp': [
    ['提问', '把问题拆成关键词和检索条件'],
    ['检索', '从多个学术来源寻找论文'],
    ['去重', '比对标识符和标题，合并重复记录'],
    ['结果', '带着来源返回文献清单'],
  ],
}
const PROJECT_EVIDENCE = {
  trumanworld: {
    title: '小镇的事件记录',
    visual: {
      type: 'image',
      src: 'https://raw.githubusercontent.com/gqy20/TrumanWorld/main/docs/images/world-view.jpg',
      alt: 'TrumanWorld 导演控制台的真实世界视图，显示小镇地图、AI 居民位置与状态面板',
    },
    links: [
      { label: '查看世界视图', href: 'https://github.com/gqy20/TrumanWorld/blob/main/docs/images/world-view.jpg' },
      { label: '查看事件回放', href: 'https://github.com/gqy20/TrumanWorld/blob/main/docs/images/event-timeline.png' },
      { label: '打开导演控制台', href: 'https://truman.gqy25.top/' },
    ],
  },
  issuelab: {
    title: '第 61 号讨论',
    visual: {
      type: 'thread',
      items: [
        { role: 'moderator', action: '资料齐备，建议邀请同行评审' },
        { role: 'reviewer_a', action: '支持按查询分配记忆预算' },
        { role: 'reviewer_b', action: '质疑分档依据与实验对照' },
        { role: 'gqy22', action: '补充路由器训练与部署成本' },
      ],
    },
    links: [
      { label: '打开完整讨论', href: 'https://github.com/gqy20/IssueLab/issues/61' },
      { label: '查看批判评审', href: 'https://github.com/gqy20/IssueLab/issues/61#issuecomment-3863855231' },
    ],
  },
  'article-mcp': {
    title: '文献检索示例',
    visual: {
      type: 'terminal',
      lines: [
        '$ uvx article-mcp',
        '→ search_literature',
        '  keyword: "agent memory retrieval"',
        '  sources: [europe_pmc, pubmed, openalex]',
        '← structured articles + identifiers',
      ],
    },
    links: [
      { label: '查看工具定义', href: 'https://github.com/gqy20/article-mcp#5-个核心工具' },
      { label: '打开 PyPI', href: 'https://pypi.org/project/article-mcp/' },
    ],
  },
}

function parseRuntimeMessage(data) {
  if (typeof data !== 'string') return data
  try { return JSON.parse(data) } catch { return null }
}

function getErrorCopy(reason) {
  if (reason === 'download') return '演示资源未能加载，请检查网络。'
  if (reason === 'secure-context') return '请在 HTTPS 或本机打开演示。'
  if (reason === 'webassembly') return '浏览器未启用 WebAssembly。'
  if (reason === 'webgl2') return '此设备暂不支持 WebGL 2。'
  return '演示启动超时。'
}

function Evidence({ project, onClose }) {
  const ref = useRef(null)
  const [failed, setFailed] = useState(false)
  const { title, links, visual } = PROJECT_EVIDENCE[project]
  useLayoutEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={ref} className="trace-source" aria-labelledby="trace-title"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div>
      <SheetGrip onDismiss={onClose} />
      <header><BackControl label="回放" onClick={onClose} /><h3 id="trace-title">{title}</h3></header>
      {visual.type === 'image' && (failed
        ? <p role="status">预览未能加载，可查看原图。</p>
        : <img src={visual.src} alt={visual.alt} onError={() => setFailed(true)} />)}
      {visual.type === 'thread' && <ol>{visual.items.map(item =>
        <li key={item.role}><small>{item.role}</small>{item.action}</li>)}</ol>}
      {visual.type === 'terminal' && <pre><code>{visual.lines.join('\n')}</code></pre>}
      <nav>{links.map(link =>
        <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label}
        </a>)}</nav>
    </div>
  </dialog>
}

function ShareStep({ project, step, pause, trial }) {
  const [status, setStatus] = useState('')
  const url = new URL(window.location.href)
  if (trial == null) url.searchParams.set('run', project)
  else url.searchParams.delete('run')
  url.hash = '/study' + projectSearch({ project, step, trial })
  const label = trial == null ? '复制当前步骤链接' : '复制模拟结果链接'
  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus(''), 1700)
    return () => clearTimeout(timer)
  }, [status])
  return <div className="trace-share">
    <button aria-label={label} data-tip={status ? undefined : label} data-copied={status === 'copied' || undefined}
      onClick={async () => {
        pause()
        setStatus(await copyText(url.href) ? 'copied' : 'manual')
      }}>
      {status === 'copied' ? <LuCheck /> : <LuLink2 />}
    </button>
    <span role="status">{status === 'copied' ? '已复制' : ''}</span>
    {status === 'manual' && <input readOnly autoFocus aria-label="手动复制体验链接" value={url.href}
      onFocus={e => e.target.select()} onBlur={() => setStatus('')} />}
  </div>
}

// The engine owns elapsed time. Revision numbers discard frames already queued
// when the visitor pauses, jumps to another step or switches projects.
function usePlayback(frame, meter, initialProject, initialStep) {
  const [view, setView] = useState(() => ({
    project: featured.some(p => p.id === initialProject) ? initialProject : 'intro',
    step: initialStep ?? 0, playing: false, complete: false,
  }))
  const [visited, setVisited] = useState([])
  const clock = useRef({ ...view, progress: 0, revision: 0 })
  const reduced = useRef(false)

  const send = useCallback(payload => {
    frame.current?.contentWindow?.postMessage(JSON.stringify(payload), window.location.origin)
  }, [frame])

  const update = useCallback((step, progress, playing, project = clock.current.project) => {
    const complete = step === 3 && progress >= 1
    const prev = clock.current
    meter.current?.style.setProperty('--elapsed', progress)
    if (step !== prev.step || project !== prev.project || playing !== prev.playing || complete !== prev.complete) {
      setView({ project, step, playing, complete })
      if (complete) setVisited(old => old.includes(project) ? old : [...old, project])
    }
    clock.current = { project, step, progress, playing, complete, revision: prev.revision }
  }, [meter])

  const move = useCallback((step, playing, progress = 0, project) => {
    update(step, progress, playing, project)
    clock.current.revision++
    send({ type: 'gqy:run:show', ...clock.current })
  }, [send, update])
  const toggle = useCallback(() => {
    const { step, playing, progress, complete } = clock.current
    if (complete) move(0, true)
    else move(step, !playing, progress)
  }, [move])

  const begin = useCallback(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    send({ type: 'gqy:run:preferences', reducedMotion: reduced.current })
    move(initialStep ?? 0, initialStep == null && !reduced.current)
  }, [initialStep, move, send])

  const receive = useCallback(payload => {
    if (payload.revision !== clock.current.revision || !Number.isInteger(payload.step)
      || payload.step < 0 || payload.step > 3) return
    if (payload.type === 'gqy:run:jump') move(payload.step, false)
    if (payload.type === 'gqy:run:progress' && Number.isFinite(payload.progress)) {
      update(payload.step, Math.min(1, Math.max(0, payload.progress)), payload.playing === true)
    }
  }, [move, update])

  const keyAction = useCallback(key => {
    if (key === ' ') toggle()
    else if (key === 'ArrowLeft') move(Math.max(0, clock.current.step - 1), false)
    else if (key === 'ArrowRight') move(Math.min(3, clock.current.step + 1), false)
    else return false
    return true
  }, [move, toggle])

  return { view, visited, send, begin, receive, keyAction, toggle,
    seek: position => {
      const step = Math.min(3, Math.floor(position))
      move(step, false, position - step)
    },
    jump: step => move(step, false), choose: project => {
      if (project !== view.project) move(0, !reduced.current, 0, project)
    },
  }
}

function Session({ initialProject, initialStep, onClose, onReplay, returnLabel, onLab, suspended }) {
  const frame = useRef(null)
  const meter = useRef(null)
  const exit = useRef(null)
  const play = useRef(null)
  const root = useRef(null)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(() => getRuntimeSupportIssue())
  const [progress, setProgress] = useState(null)
  const [ready, setReady] = useState(false)
  const [reading, setReading] = useState(false)
  const [mask, setMask] = useState(null)
  const [slow, setSlow] = useState(false)
  const stop = useRef(null)
  const arm = useRef(null)
  const drag = useRef(null)
  const { view, send, begin, receive, keyAction, toggle, choose, jump, seek, visited } =
    usePlayback(frame, meter, initialProject, initialStep)
  const { project, step, playing, complete } = view
  const trial = mask != null && project !== 'intro' ? simulate(project, mask) : null
  const previousLevel = useCallback(() => {
    if (reading) setReading(false)
    else if (mask != null) setMask(null)
    else onClose()
  }, [reading, mask, onClose])
  function toggleBranch(i) {
    setMask(value => value == null ? null : value ^ (1 << i))
  }
  useEffect(() => {
    if (mask == null || project === 'intro') return
    const { enabled, count } = simulate(project, mask)
    send({ type:'gqy:run:trial', active:true, project, left:enabled[0], right:enabled[1], count })
    return () => send({ type:'gqy:run:trial', active:false, project })
  }, [project, mask, send])
  function scrub(event) {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    if (!start.moved && Math.abs(event.clientX - start.x) < 6) return
    start.moved = true
    const { left, width } = meter.current.getBoundingClientRect()
    seek(Math.max(0, Math.min(4, (event.clientX - left) / width * 4)))
  }
  const intro = project === 'intro'
  const current = projects.find(item => item.id === project)
  const steps = scenes[project]
  usePageSound(suspended ? null : project)

  useLayoutEffect(() => {
    const previous = document.activeElement
    document.body.classList.add('run-mode-open')
    const node = root.current
    node.showModal?.()
    exit.current.focus()
    return () => {
      node.close?.()
      document.body.classList.remove('run-mode-open')
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (error || ready) return
    const slowTimer = setTimeout(() => setSlow(true), 10000)
    let timeout
    arm.current = () => {
      clearTimeout(timeout)
      timeout = setTimeout(() => setError('timeout'), 45000)
    }
    arm.current()
    return () => {
      clearTimeout(slowTimer)
      clearTimeout(timeout)
      stop.current?.()
    }
  }, [ready, error, attempt])

  function inspect(event) {
    if (ready) return
    const node = event.currentTarget
    let bytes = 0
    stop.current?.()
    stop.current = watchStartup(node, next => {
      if (node !== frame.current) return
      if (next.failed) return setError('download')
      if (next.loaded > bytes) {
        bytes = next.loaded
        arm.current?.()
      }
      setProgress(next)
    })
  }

  useEffect(() => {
    if (!ready) return
    const sync = () => send({ type: 'gqy:run:visibility', visible: !document.hidden && !reading && !suspended })
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [ready, reading, send, suspended])

  useEffect(() => {
    function handleMessage(event) {
      if (suspended && ready) return
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== window.location.origin) return
      const data = parseRuntimeMessage(event.data)
      if (!data) return
      if (!ready) {
        if (data.type === 'gqy:run:startup-failed') setError('download')
        if (data.type === 'gqy:run:ready') {
          begin()
          setReady(true)
        }
      } else if (!reading) {
        if (mask != null) {
          if (data.type === 'gqy:run:switch' && data.project === project && [0, 1].includes(data.branch)) {
            toggleBranch(data.branch)
          }
          if (data.type === 'gqy:run:key' && data.key === 'Escape') setMask(null)
        } else if (data.type === 'gqy:run:key') {
          if (data.key === 'Escape') onClose()
          else keyAction(data.key)
        } else receive(data)
      }
    }
    function keydown(event) {
      if (suspended) return
      if (event.key === 'Escape') {
        event.preventDefault()
        previousLevel()
        return
      }
      if (!ready || reading || mask != null || event.target.tagName === 'INPUT' || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === ' ' && event.target.tagName === 'BUTTON') return
      if (keyAction(event.key)) event.preventDefault()
    }
    window.addEventListener('message', handleMessage)
    document.addEventListener('keydown', keydown)
    return () => {
      window.removeEventListener('message', handleMessage)
      document.removeEventListener('keydown', keydown)
    }
  }, [begin, keyAction, onClose, ready, reading, receive, mask, project, previousLevel, suspended])

  useLayoutEffect(() => {
    if (ready) play.current.focus({ preventScroll: true })
  }, [ready])

  const bytes = progress?.total > 0 && progress.loaded < progress.total
  const playLabel = complete ? '重新播放' : playing ? '暂停' : '播放'
  const PlayIcon = complete ? LuRotateCcw : playing ? LuPause : LuPlay

  return <dialog ref={root} className="run-mode" aria-label="项目演示"
    onCancel={event => { event.preventDefault(); previousLevel() }}>
    <header className="trace-head">
      <BackControl ref={exit} label={trial ? '回放' : returnLabel || (initialProject ? '项目' : '档案')} onClick={previousLevel} />
      <nav aria-label="选择演示">
        {projects.map(({ id, name, Icon }) => <button key={id} aria-label={name} data-tip={name}
          data-visited={visited.includes(id) || undefined} disabled={!ready}
          aria-pressed={id === project} onClick={() => { setMask(null); choose(id) }}>
          <Icon aria-hidden />{id !== 'intro' && <span>{name}</span>}
        </button>)}
      </nav>
      {ready && !intro ? <ShareStep key={project + step + ':' + mask} project={project} step={step} trial={mask}
        pause={() => { if (playing) toggle() }} /> : <span />}
    </header>
    <div className="trace-field">
      <SoundButton />
      {ready && <h2 key={project + step} className="trace-caption" aria-live="polite">
        {trial ? <><small>样例模拟</small>{trial.question}</> : steps[step][1]}
      </h2>}
      {!error && <iframe ref={frame} key={attempt} src={GODOT_RUNTIME_URL + '&attempt=' + attempt}
        title="葛庆宇的 Agent 运行拓扑" className={ready ? 'trace-frame ready' : 'trace-frame'}
        onLoad={inspect} inert={reading || !ready} allow="fullscreen" />}
    </div>
    {!ready ? <div className="trace-wait">
      {error ? <LuCircleAlert aria-hidden /> : <current.Icon aria-hidden />}
      <h2>{current.name}</h2>
      {!error && <progress aria-label="演示资源下载" value={bytes ? progress.loaded : undefined} max={progress?.total || 1} />}
      <p role={error ? 'alert' : 'status'}>{error ? getErrorCopy(error) : bytes
        ? Math.floor(100 * progress.loaded / progress.total) + '%'
        : slow ? '启动较慢，可先看图解' : progress ? '启动场景…' : '首次加载约 38 MiB'}</p>
      <div>
        {error && <button aria-label="重新加载运行时" onClick={() => {
          setProgress(null)
          setSlow(false)
          setError(getRuntimeSupportIssue())
          setAttempt(n => n + 1)
        }}><LuRotateCcw aria-hidden />重试</button>}
        {onLab && current.action && <button onClick={()=>onLab(project)}>{current.action}</button>}
        {onReplay && (slow || error) && <button onClick={onReplay}><LuPlay aria-hidden />查看轻量图解</button>}
      </div>
    </div> : trial ? <footer className="trace-trial">
      <output aria-live="polite">{trial.result}</output>
      <TrialControls trial={trial} toggle={toggleBranch} />
      {onLab && <button type="button" onClick={() => onLab(project,false,{mask})}>{current.action || "进入实验室"}</button>}
    </footer> : <footer className="trace-controls">
      <button ref={play} className="trace-play" data-tip={playLabel} aria-label={playLabel} onClick={toggle}>
        <PlayIcon aria-hidden />
      </button>
      <nav className="trace-steps" aria-label={current.name + '演示步骤'} ref={meter}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return
          drag.current = { id: event.pointerId, x: event.clientX, moved: false }
          event.target.closest('button')?.setPointerCapture(event.pointerId)
        }}
        onPointerMove={scrub}
        onPointerUp={event => {
          if (drag.current?.id === event.pointerId) {
            scrub(event)
            drag.current.id = null
          }
        }}
        onPointerCancel={() => { drag.current = null }}>
        {steps.map(([name], i) => <button key={i} aria-current={step === i ? 'step' : undefined}
          className={step > i || complete ? 'done' : ''} onClick={event => {
            if (!event.detail || !drag.current?.moved) jump(i)
            drag.current = null
          }}>
          <span>{name}</span><i aria-hidden />
        </button>)}
      </nav>
      {intro ? <button className="trace-more" onClick={() => choose('issuelab')} aria-label="进入 IssueLab">
        <LuPlay aria-hidden /><span>进入项目</span>
      </button> : <div className="trace-tools">
        <button aria-label="试一试" data-tip="试一试" onClick={() => {
          if (playing) toggle()
          setMask(0)
        }}><LuFlaskConical aria-hidden /><span>试一试</span></button>
        <button className="trace-more" onClick={() => setReading(true)} aria-label="查看资料"
          data-tip="查看资料" aria-haspopup="dialog"><LuBookOpen aria-hidden /></button>
      </div>}
    </footer>}
    {reading && <Evidence project={project} onClose={() => setReading(false)} />}
  </dialog>
}

export default function RunMode({ open, ...props }) {
  return open ? <Session {...props} /> : null
}

export { getRuntimeSupportIssue, parseRuntimeMessage }
