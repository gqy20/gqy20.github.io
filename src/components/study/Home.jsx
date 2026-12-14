import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LuArrowRight, LuArrowUpRight, LuGithub, LuRotateCw, LuCircleAlert } from 'react-icons/lu'
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { PiGraphLight } from 'react-icons/pi'
import { GITHUB_URL } from '../../data/social.js'
import { getRuntimeSupportIssue } from '../../utils/godotRuntime.js'
import { featured } from './featured.js'
import { readStudy, useScene } from './ambience.js'
import { useDesk } from './useDesk.js'
import { RecoveryBoundary } from '../Recovery.jsx'
import FolioLayer from './Folio.jsx'
import Room from './Room.jsx'
import { SearchButton } from '../ui/SiteSearch.jsx'
import './Home.css'

const Archive = lazy(() => import('../Hero.jsx'))
const RunMode = lazy(() => import('../RunMode.jsx'))
const loadLaboratory=()=>import('../lab/Laboratory.jsx')
const Laboratory = lazy(loadLaboratory)
const planImage = document.getElementById('plan-image')

function directProject() {
  const id = new URLSearchParams(window.location.search).get('run')
  return featured.some(project => project.id === id) ? id : null
}

function Blueprint({ open, enterRoom, screen, plate }) {
  const [missing, setMissing] = useState(false)
  const paper = usePointerLight(true, '.pin')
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
  return (
    <div className="blueprint" ref={paper}>
      <div data-light className="paper-light" aria-hidden />
      <header className="plan-header">
        <a className="plan-logo" href="#/"><PiGraphLight aria-hidden />gqy20</a>
        <nav aria-label="首页导航">
          <a href="#/projects">项目</a>
          <a href="#/blog">文章</a>
          <a href="#/courses/git">课程</a>
          <a href="#/about" aria-haspopup="dialog" onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            open('about')
          }}>关于</a>
          <SearchButton />
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub"><LuGithub aria-hidden /></a>
        </nav>
      </header>
      <div className="plan-hero">
        <div className="plan-intro">
          <span className="plan-id">AGENT LAB</span>
          <h1>葛庆宇 <i lang="en">Qingyu Ge</i></h1>
          <p>从生物信息学走向智能体工程。<br />探索 Agent 的记忆、工具与协作。</p>
          <div className="plan-actions">
            <a href="#/study" {...intent} onClick={enter}>进入书房 <LuArrowRight /></a>
            <a href="#/projects?view=all">全部项目 <LuArrowUpRight /></a>
          </div>
        </div>
        <div className={'plan-map' + (missing ? ' missing-art' : '')}>
          <a href="#/study" aria-label="从书房图纸进入像素场景" {...intent} onClick={enter}>
            {missing ? '打开书房目录 →' :
              <img src="/study/blueprint.webp" srcSet={planImage?.getAttribute('imagesrcset')}
                sizes={planImage?.getAttribute('imagesizes')} alt="窗边的猫、电脑和藏书架组成的书房线稿"
                width="1254" height="1254" fetchPriority="high" onError={() => setMissing(true)} />}
            <span ref={screen} className="plan-screen" style={{ backgroundImage: 'url(/study/preview/' + plate + '.webp)' }} />
          </a>
          <button className="pin books-pin" onClick={() => open('articles')} aria-label="文章"><i aria-hidden /><span>文章</span></button>
          <button className="pin board-pin" onClick={() => open('history')} aria-label="成长历程"><i aria-hidden /><span>历程</span></button>
          <button className="pin pc-pin" onClick={() => open('projects')} aria-label="项目"><i aria-hidden /><span>项目</span></button>
        </div>
      </div>
      <section className="plan-index" aria-label="精选项目">
        <h2>精选项目</h2>
        {featured.map(({ name, id, Icon }, i) => (
          <button key={id} onClick={() => open(id)}>
            <Icon aria-hidden /><i>0{i + 1}</i>{name}<LuArrowRight aria-hidden />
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
      <Blueprint open={navigation.open} enterRoom={navigation.enter} screen={screen} plate={ambience.plate} />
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
