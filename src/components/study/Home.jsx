import { msg } from '../../i18n/study.js'
import { isEnglish, localPath } from '../../i18n/routes.js'
import { LuClapperboard } from 'react-icons/lu'
import { indexPage, projectLabel } from '../../data/portfolio.js'
import { useQuickTerminal } from "../QuickTerminal.jsx"
import { tagline, interests } from '../../data/identity.js'
import { useRoomCamera } from "./useRoomCamera.js"
import { usePageSound } from "../Soundscape.jsx"
import { soundScene } from "../soundscape.js"
import { useLocation } from "react-router-dom"
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { LuRotateCw, LuCircleAlert } from 'react-icons/lu'
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { featured } from './featured.js'
import { useScene } from './ambience.js'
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
const loadLaboratory=()=>import('../lab/Laboratory.jsx')
const Laboratory = lazy(loadLaboratory)
const planImage = document.getElementById('plan-image')


// Positions are percentages of the square blueprint, independent of the room panorama.
const planPins = [
  ['cat',msg('windowCat'), 25, 52], ['lamp',msg('lamp'), 51, 42], ['books',msg('bookshelf'), 66, 26],
  ['board',msg('corkboard'), 86, 44], ['pc',msg('computer'), 65, 50], ['cup',msg('coffeeCup'), 79, 62],
  ['notebook',msg('courseNotebook'), 49, 60], ['drawer',msg('drawer'), 72, 75], ['plant',msg('plant'), 89, 70],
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
    const timer = setTimeout(() => surpriseWith(null), surprise.name === 'orbit' ? 1400 : 3400)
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
      letters = event.key.length===1 ? (letters+event.key.toLowerCase()).slice(-6) : ''
      if (letters==='coffee') surpriseWith({name:'coffee'})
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
  },[active])
  const [missing, setMissing] = useState(false)
  const [preview, setPreview] = useState(null)
  const paper = usePointerLight(active, '.pin')
  function lightStudy() {
    if (surprise?.name === 'orbit') {
      for (const animation of paper.current.getAnimations?.({ subtree:true }) || []) {
        if (['brand-trace', 'plan-pulse'].includes(animation.animationName)) animation.currentTime = 0
      }
    }
    surpriseWith({ name:'orbit' })
  }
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
      <PageHeader open={open} onLogo={lightStudy} />
      <div className="plan-hero">
        <div className="plan-intro">
          <span className="plan-id">Turning curiosity into code.</span>
          <h1>{msg('qingyuGe')} {isEnglish ? <i lang="zh-CN">葛庆宇</i> : <i lang="en">Qingyu Ge</i>}</h1>
          <p>{tagline}{isEnglish ? ' ' : <br />}{interests}</p>
          <a className="plan-portfolio" href={localPath(indexPage.path)}><LuClapperboard aria-hidden /> {indexPage.title}</a>
        </div>
        <div className={'plan-map' + (missing ? ' missing-art' : '')}>
          <a href="#/study" {...intent} onClick={enter}>
            {missing ? msg('enterTheStudy') :
              <img src="/study/blueprint.webp" srcSet={planImage?.getAttribute('imagesrcset')}
                sizes={planImage?.getAttribute('imagesizes')} alt=""
                width="1254" height="1254" fetchPriority="high" onError={() => setMissing(true)} />}
            <span aria-hidden="true" ref={screen} className="plan-screen" style={{ backgroundImage: 'url(/study/preview/' + plate + '.webp)' }}>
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
              <span className="plan-enter">{msg('enterTheStudy')}</span>
            </>}
          </a>
        </div>
      </div>
      <section className="plan-index" aria-label={msg('featuredProjects')}>
        <h2>{msg('featuredProjects')}</h2>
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
            <span>{projectLabel(name)}<small>{caption}</small></span>
          </button>
        ))}
      </section>
    </div>
  )
}

function Stage({ navigation, inside, paused, ambience }) {
  const { screen, layer, show } = useRoomCamera(navigation, paused)

  return <>
    <div inert={inside} aria-hidden={inside}>
      <Blueprint open={navigation.open} enterRoom={navigation.enter} screen={screen} ambience={ambience} active={!inside && !paused} />
    </div>
    {show && <div className="study-layer" tabIndex={-1} ref={layer} inert={!inside}>
      <Room open={navigation.open} paused={paused || !inside} ambience={ambience} exit={navigation.exit} />
    </div>}
  </>
}

export default function Home({ page = 'plan' }) {
  const ambience = useScene()
  const navigation = useDesk()
  const { desk, back } = navigation
  const quick = useQuickTerminal()
  const { pathname } = useLocation()
  usePageSound(soundScene(pathname, desk, ambience.scene))

  return (
    <>
      <div inert={!!desk?.lab}>
        {page === 'archive' ? <Archive /> :
          <Stage navigation={navigation} inside={navigation.inside} paused={!!desk || !!quick?.active} ambience={ambience} />}
      </div>
      <FolioLayer navigation={navigation} visible={!desk?.lab} ambience={ambience} />
      {desk?.lab && <RecoveryBoundary local={<div className="study-loading" role="alert">
        {msg('couldntOpenTheLab')}<button onClick={back}>{msg('back')}</button>
      </div>}>
        <Suspense fallback={<div className="study-loading" role="status">{msg('openingLab')}<button onClick={back}>{msg('cancel')}</button></div>}>
          <Laboratory navigation={navigation} />
        </Suspense>
      </RecoveryBoundary>}
    </>
  )
}
