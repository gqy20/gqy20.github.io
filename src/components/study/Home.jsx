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
          <span className="plan-id">Turning curiosity into code.</span>
          <h1>葛庆宇 <i lang="en">Qingyu Ge</i></h1>
          <p>{tagline}<br />{interests}</p>
        </div>
        <div className={'plan-map' + (missing ? ' missing-art' : '')}>
          <a href="#/study" {...intent} onClick={enter}>
            {missing ? '进入书房' :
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
              <span className="plan-enter">进入书房</span>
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
  const { pathname } = useLocation()
  usePageSound(soundScene(pathname, desk, ambience.scene))
  useEffect(()=>{
    if(desk?.panel!=='projects' || desk.lab || navigator.connection?.saveData)return
    const timer=setTimeout(()=>loadLaboratory().catch(()=>{}),300)
    return ()=>clearTimeout(timer)
  },[desk?.panel,desk?.lab])

  return (
    <>
      <div inert={!!desk?.lab}>
        {page === 'archive' ? <Archive /> :
          <Stage navigation={navigation} inside={navigation.inside} paused={!!desk} ambience={ambience} />}
      </div>
      <FolioLayer navigation={navigation} visible={!desk?.lab} ambience={ambience} />
      {desk?.lab && <RecoveryBoundary local={<div className="study-loading" role="alert">
        实验室未能打开<button onClick={back}>返回</button>
      </div>}>
        <Suspense fallback={<div className="study-loading" role="status">打开实验室…<button onClick={back}>取消</button></div>}>
          <Laboratory navigation={navigation} />
        </Suspense>
      </RecoveryBoundary>}
    </>
  )
}
