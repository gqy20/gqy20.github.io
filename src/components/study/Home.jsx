import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LuRotateCw, LuCircleAlert } from 'react-icons/lu'
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { getRuntimeSupportIssue } from '../../utils/godotRuntime.js'
import { featured } from './featured.js'
import { readStudy, useScene } from './ambience.js'
import { useDesk } from './useDesk.js'
import { RecoveryBoundary } from '../Recovery.jsx'
import FolioLayer from './Folio.jsx'
import Room from './Room.jsx'
import ProjectInk from './ProjectInk.jsx'
import PageHeader from '../PageHeader.jsx'
import PlanLife, { Monitor } from './PlanLife.jsx'
import './Home.css'
import './PlanLife.css'

const Archive = lazy(() => import('../Hero.jsx'))
const RunMode = lazy(() => import('../RunMode.jsx'))
const loadLaboratory=()=>import('../lab/Laboratory.jsx')
const Laboratory = lazy(loadLaboratory)
const planImage = document.getElementById('plan-image')

function directProject() {
  const id = new URLSearchParams(window.location.search).get('run')
  return featured.some(project => project.id === id) ? id : null
}

// Positions are percentages of the square blueprint, independent of the room panorama.
const planPins = [
  ['cat','窗边的猫', 25, 52], ['lamp','台灯', 51, 42], ['books','书架', 66, 26],
  ['board','软木板', 86, 44], ['pc','电脑', 65, 50], ['cup','咖啡杯', 79, 62],
  ['notebook','笔记本', 49, 60], ['drawer','抽屉', 72, 75], ['plant','绿植', 89, 70],
]

function Blueprint({ open, enterRoom, screen, ambience, active }) {
  const { plate, scene, lamp } = ambience
  const [surprise, surpriseWith] = useState(null)
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    function show(event) { surpriseWith({name:event.detail}) }
    window.addEventListener('plan-surprise', show)
    return () => window.removeEventListener('plan-surprise', show)
  }, [])
  useEffect(() => {
    if (!surprise) return
    const timer = setTimeout(() => surpriseWith(null), 3400)
    return () => clearTimeout(timer)
  }, [surprise])
  useEffect(() => {
    if (!active) return
    let letters = '', timer
    function wake(){
      clearTimeout(timer)
      setIdle(false)
      timer=setTimeout(()=>setIdle(true),45000)
    }
    function key(event) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return
      wake()
      if (event.key === '\x60') {
        event.preventDefault()
        open('quick-terminal')
      } else {
        letters = event.key.length===1 ? (letters+event.key.toLowerCase()).slice(-6) : ''
        if (letters==='coffee') surpriseWith({name:'coffee'})
      }
    }
    wake()
    window.addEventListener('keydown',key)
    window.addEventListener('pointermove',wake,{passive:true})
    window.addEventListener('pointerdown',wake,{passive:true})
    return ()=>{
      clearTimeout(timer)
      window.removeEventListener('keydown',key)
      window.removeEventListener('pointermove',wake)
      window.removeEventListener('pointerdown',wake)
    }
  },[active,open])
  const [missing, setMissing] = useState(false)
  const [preview, setPreview] = useState(null)
  const paper = usePointerLight(active, '.pin')
  const warmed = useRef(null)
  function warmRoom() {
    if (warmed.current?.plate === plate || navigator.connection?.saveData) return
    const image = new Image()
    image.src = '/study/' + plate + '.webp'
    warmed.current = { plate, image }
  }
  const intent = { onPointerEnter: warmRoom, onFocus: warmRoom, onPointerDown: warmRoom }
  function enter(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    enterRoom()
  }
  function clearPreview() {
    setPreview(null)
  }
  return (
    <div className="blueprint" ref={paper} data-time={scene} data-lit={lamp || undefined}
      data-asleep={idle || undefined} data-paused={!active || undefined} data-surprise={surprise?.name}>
      <div data-light className="paper-light" aria-hidden />
      <PageHeader open={open} onLogo={() => surpriseWith({ name: 'orbit' })} />
      <div className="plan-hero">
        <div className="plan-intro">
          <span className="plan-id">AGENT LAB</span>
          <h1>葛庆宇 <i lang="en">Qingyu Ge</i></h1>
          <p>从生物信息学走向智能体工程。<br />探索 Agent 的记忆、工具与协作。</p>
        </div>
        <div className={'plan-map' + (missing ? ' missing-art' : '')}>
          <a href="#/study" aria-label="进入书房" {...intent} onClick={enter}>
            {missing ? '进入书房' :
              <img src="/study/blueprint.webp" srcSet={planImage?.getAttribute('imagesrcset')}
                sizes={planImage?.getAttribute('imagesizes')} alt="窗边的猫、电脑和藏书架组成的书房线稿"
                width="1254" height="1254" fetchPriority="high" onError={() => setMissing(true)} />}
            <span ref={screen} className="plan-screen" style={{ backgroundImage: 'url(/study/preview/' + plate + '.webp)' }}>
              {!missing && <Monitor idle={idle}/>}
            </span>
            {!missing && <>
              <PlanLife />
              <ProjectInk project={preview} />
              {planPins.map(([id, label, x, y]) => (
                <span className="pin" key={id} data-object={id} aria-hidden="true" style={{ left: x + '%', top: y + '%' }}>
                  <span>{label}</span>
                </span>
              ))}
              <span className="plan-enter" aria-hidden="true">进入书房</span>
            </>}
          </a>
        </div>
      </div>
      <section className="plan-index" aria-label="精选项目">
        <h2>精选项目</h2>
        {featured.map(({ name, id, Icon, caption }) => (
          <button key={id} type="button" aria-haspopup="dialog"
            onPointerEnter={event => { if (event.pointerType !== 'touch') setPreview(id) }}
            onPointerDown={() => setPreview(id)}
            onPointerLeave={clearPreview}
            onPointerCancel={clearPreview}
            onFocus={() => setPreview(id)}
            onBlur={clearPreview}
            onClick={() => { clearPreview(); open(id) }}>
            <Icon aria-hidden />
            <span>{name}<small>{caption}</small></span>
          </button>
        ))}
      </section>
    </div>
  )
}

// Only the visible scene starts inside the monitor. The toolbar and the
// portrait shortcut list are revealed as the viewport opens.
function monitorFrame(monitor, scene, viewport) {
  const scale = Math.max(monitor.width / scene.width, monitor.height / scene.height)
  const x = monitor.left + monitor.width / 2 - (scene.left + scene.width / 2) * scale
  const y = monitor.top + monitor.height / 2 - (scene.top + scene.height / 2) * scale
  const dx = (scene.width - monitor.width / scale) / 2
  const dy = (scene.height - monitor.height / scale) / 2
  const inset = [
    scene.top + dy, viewport.width - scene.right + dx,
    viewport.height - scene.bottom + dy, scene.left + dx,
  ].map(value => Math.max(0, value) + 'px')
  return {
    transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')',
    clipPath: 'inset(' + inset.join(' ') + ')',
  }
}

function Stage({ navigation, inside, paused, ambience }) {
  const screen = useRef(null)
  const layer = useRef(null)
  const previous = useRef(inside)
  const [retained, setRetained] = useState(inside)
  useLayoutEffect(() => {
    const wasInside = previous.current
    previous.current = inside
    if (inside === wasInside) return
    if (!inside) window.scrollTo(0, readStudy('planScroll', 0))
    const node = layer.current
    if (!node?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRetained(inside)
      if (!inside) screen.current.parentElement.focus({ preventScroll: true })
      return
    }
    if (inside) setRetained(true)
    const start = screen.current.getBoundingClientRect()
    const scene = node.querySelector('.room-scene').getBoundingClientRect()
    const viewport = node.getBoundingClientRect()
    const inView = start.bottom > 0 && start.top < viewport.height && scene.bottom > 0
    const animation = node.animate([
      inView ? monitorFrame(start, scene, viewport) : { opacity: 0 },
      { transform: 'none', clipPath: 'inset(0px)', opacity: 1 },
    ], {
      duration: inside ? 460 : 340,
      easing: 'cubic-bezier(.24,.72,.22,1)',
      direction: inside ? 'normal' : 'reverse',
      fill: 'both',
    })
    animation.onfinish = () => {
      window.removeEventListener('keydown', skip)
      animation.cancel()
      if (!inside) {
        setRetained(false)
        screen.current.parentElement.focus({ preventScroll: true })
      } else node.querySelector('.room-bar a')?.focus({ preventScroll: true })
    }
    const skip = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        animation.finish()
      }
    }
    window.addEventListener('keydown', skip)
    return () => {
      animation.cancel()
      window.removeEventListener('keydown', skip)
    }
  }, [inside])

  return <>
    <div inert={inside} aria-hidden={inside}>
      <Blueprint open={navigation.open} enterRoom={navigation.enter} screen={screen} ambience={ambience} active={!inside && !paused} />
    </div>
    {(inside || retained) && <div className="study-layer" ref={layer} inert={!inside}>
      <Room open={navigation.open} paused={paused || !inside} ambience={ambience} exit={navigation.exit} />
    </div>}
  </>
}

export default function Home({ page = 'plan' }) {
  const ambience = useScene()
  const navigation = useDesk()
  const { desk, back } = navigation
  const [direct, setDirect] = useState(directProject)
  const run = desk?.run || direct
  useEffect(()=>{
    if(desk?.panel!=='projects' || desk.lab || navigator.connection?.saveData)return
    const timer=setTimeout(()=>loadLaboratory().catch(()=>{}),300)
    return ()=>clearTimeout(timer)
  },[desk?.panel,desk?.lab])
  const closeRun = useCallback(() => {
    if (!direct) return back()
    setDirect(null)
    const url = new URL(window.location.href)
    url.searchParams.delete('run')
    window.history.replaceState(window.history.state, '', url)
  }, [back, direct])

  useEffect(() => {
    if (!direct || !getRuntimeSupportIssue()) return
    closeRun()
    if (desk?.project !== direct) navigation.open(direct)
  }, [direct, closeRun])

  return (
    <>
      <div inert={!!run || !!desk?.lab}>
        {page === 'archive' ? <Archive onRun={navigation.run} /> :
          <Stage navigation={navigation} inside={navigation.inside} paused={!!desk || !!run} ambience={ambience} />}
      </div>
      <FolioLayer navigation={navigation} visible={!run && !desk?.lab} ambience={ambience} />
      {run && <RecoveryBoundary local={<div className="study-loading" role="alert">
        <LuCircleAlert />演示未能加载<button onClick={closeRun}>返回</button>
        <button onClick={() => window.location.reload()}><LuRotateCw />刷新</button>
      </div>}>
        <Suspense fallback={<div className="study-loading" role="status">
          准备运行演示… <button onClick={closeRun}>取消</button>
        </div>}>
          <RunMode open initialStep={direct && desk?.project === direct ? desk.step : null} initialProject={run === 'intro' ? null : run} onClose={closeRun}
            onLab={navigation.laboratory} suspended={!!desk?.lab}
            returnLabel={direct && !desk ? (navigation.inside ? '书房' : '首页') : undefined}
            onReplay={() => {
              if (direct) {
                closeRun()
                if (desk?.project === direct && desk.step != null) return
              }
              navigation.replayInstead(run)
            }} />
        </Suspense>
      </RecoveryBoundary>}
      {desk?.lab && <RecoveryBoundary local={<div className="study-loading" role="alert">
        实验室未能打开<button onClick={back}>返回</button>
      </div>}>
        <Suspense fallback={<div className="study-loading" role="status">打开实验室…<button onClick={back}>取消</button></div>}>
          <Laboratory navigation={navigation} fromRun={!!run} />
        </Suspense>
      </RecoveryBoundary>}
    </>
  )
}
