import { msg } from '../../i18n/study.js'
import { RoomAudio } from "../Soundscape.jsx"
import { useContext, useEffect, useRef, useState } from 'react'
import {
  LuLampDesk, LuCat,
  LuCoffee, LuNotebookPen, LuMonitor, LuPin, LuLibrary, LuBookMarked,
  LuRotateCw, LuCircleAlert, LuMoon, LuDroplets, LuMailOpen,
} from 'react-icons/lu'
import { readStudy, remember } from './ambience.js'
import { lastVisit } from './visits.js'
import { featured } from './featured.js'
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { CoffeeNote, CoffeePour, useCoffee } from './CoffeePour.jsx'
import RoomBar from './RoomBar.jsx'
import { PanoramaBar, usePanorama } from './Panorama.jsx'
import { Garden, usePlant, WindowAir } from './Garden.jsx'
import { BookSpines, BoardPhoto } from './Collection.jsx'
import './Room.css'
import './Depth.css'
import { Monitor } from './PlanLife.jsx'

const objects = [
  { id: 'projects', name: msg('computer'), action: msg('projects'), label: msg('workstationFeaturedProjects'), Icon: LuMonitor },
  { id: 'articles', name: msg('bookshelf'), action: msg('blog'), label: msg('blog'), Icon: LuLibrary },
  { id: 'history', name: msg('corkboard'), action: msg('timeline'), label: msg('journey'), Icon: LuPin },
  { id: 'course', name: msg('courseNotebook'), action: msg('courses'), label: msg('gitVisualized'), Icon: LuNotebookPen, extra: true },
  { id: 'about', name: msg('notebook'), action: msg('aboutMe'), label: msg('aboutMe'), Icon: LuBookMarked, extra: true },
  { id: 'lamp', name: msg('lamp'), action: msg('toggleLamp'), Icon: LuLampDesk, extra: true },
  { id: 'coffee', name: msg('coffeeCup'), action: msg('pourCoffee'), label: msg('pourCoffee'), Icon: LuCoffee, extra: true },
  { id: 'drawer', name: msg('drawer'), action: msg('postcard'), label: msg('postcards'), Icon: LuMailOpen, extra: true },
]
function Rain() {
  const canvas = useRef(null)
  const rings = useRef([])
  function ripple(event) {
    const rect = canvas.current.getBoundingClientRect()
    const x = event.detail ? (event.clientX - rect.left) * 790 / rect.width : 395
    const y = event.detail ? (event.clientY - rect.top) * 500 / rect.height : 250
    rings.current = [...rings.current.slice(-4), { x, y, start: performance.now() }]
  }
  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    if (!ctx) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const drops = Array.from({ length: 125 }, () => [Math.random() * 780, Math.random() * 530, .28 + Math.random() * .33])
    let frame
    function paint(t) {
      ctx.clearRect(0, 0, 790, 500)
      ctx.fillStyle = '#a4d7ff61'
      for (const [x, y, v] of drops) {
        if ((x > 190 && x < 230) || (x > 670 && x < 711)) continue
        ctx.fillRect(Math.floor(x), Math.floor((y + t * v) % 530) - 25, 1, Math.round(v * 29))
      }
      rings.current = rings.current.filter(ring => t - ring.start < 850)
      for (const ring of rings.current) {
        const age = Math.max(0, t - ring.start) / 850
        ctx.lineWidth = 2
        ctx.strokeStyle = 'rgba(193,229,255,' + (1 - age) * .85 + ')'
        for (const radius of [64, 42]) {
          ctx.beginPath()
          ctx.arc(ring.x, ring.y, radius * Math.sqrt(age), 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      frame = requestAnimationFrame(paint)
    }
    function sync() {
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, 790, 500)
      if (!media.matches) frame = requestAnimationFrame(paint)
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
      cancelAnimationFrame(frame)
    }
  }, [])
  return <>
    <canvas width="790" height="500" aria-hidden="true" ref={canvas} />
    <button type="button" className="rain-window" aria-label={msg('tapTheRainyWindow')} onClick={ripple} />
  </>
}

function Cat({ night, looking, toggle, asleep, perched, paused, curious }) {
  const [pose, setPose] = useState('cat')
  const [near, setNear] = useState(false)
  const [hopping, setHopping] = useState(false)
  const previous = useRef(perched)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (previous.current === perched) return
    previous.current = perched
    setHopping(true)
    const timer = setTimeout(() => setHopping(false), 660)
    return () => clearTimeout(timer)
  }, [perched])
  useEffect(() => {
    setPose(looking ? 'look' : 'cat')
    if (paused || asleep || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers = []
    const after = (delay, fn) => timers.push(setTimeout(fn, delay))
    function stretch() {
      setPose('stretch')
      after(1750, () => setPose('cat'))
      after(30000 + Math.random() * 20000, stretch)
    }
    if (looking) {
      after(950, () => setPose('blink'))
      after(1140, () => setPose('look'))
      after(3000, stretch)
    } else after(22000, stretch)
    return () => timers.forEach(clearTimeout)
  }, [looking, paused, asleep])
  if (missing) return null
  const sprite = asleep ? 'nap' : (near||curious) && pose === 'cat' ? 'look' : pose
  return <button className={'room-cat' + (perched ? ' perched' : '') + (hopping ? ' hopping' : '')}
    aria-label={msg('callWindowCat')} aria-pressed={looking}
    onPointerEnter={e => setNear(e.pointerType === 'mouse')} onPointerLeave={() => setNear(false)}
    onClick={toggle}>
    <img className={'pose-' + sprite} src={'/study/' + sprite + '.webp'} alt=""
      onError={() => { setNear(false); if (sprite === 'cat') setMissing(true); else setPose('cat') }} />
    {sprite === "look" && <i className="cat-gaze" aria-hidden />}
    {looking && <span>{pose === 'stretch' ? msg('bigStretch') : night ? msg('stillUp') : msg('aLittleSun')}</span>}
  </button>
}

function useIdleRoom(enabled) {
  const [quiet, setQuiet] = useState(false)
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timeout, fade
    function wake() {
      clearTimeout(timeout)
      clearTimeout(fade)
      setIdle(false)
      setQuiet(false)
      if (!motion.matches && !document.hidden) {
        fade = setTimeout(() => setQuiet(true), 7000)
        timeout = setTimeout(() => setIdle(true), 45000)
      }
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'visibilitychange']
    events.forEach(name => document.addEventListener(name, wake))
    motion.addEventListener('change', wake)
    wake()
    return () => {
      clearTimeout(timeout)
      clearTimeout(fade)
      events.forEach(name => document.removeEventListener(name, wake))
      motion.removeEventListener('change', wake)
    }
  }, [enabled])
  return { idle: enabled && idle, quiet: enabled && quiet }
}

function useRoomArt(plate) {
  const [current, setCurrent] = useState(null)
  const [failed, setFailed] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setFailed(null)
    const image = new Image()
    const source = '/study/' + plate + '.webp' + (attempt ? '?retry=' + attempt : '')
    const finish = (ok) => {
      if (!active) return
      if (ok) setCurrent(old => old?.src===source ? old : { plate, src: source, previous: old?.src })
      else setFailed(plate)
    }
    image.src = source
    if (image.decode) image.decode().then(() => finish(true), () => finish(false))
    else {
      image.onload = () => finish(true)
      image.onerror = () => finish(false)
    }
    return () => { active = false }
  }, [plate, attempt])
  return { current, failed: failed === plate, retry: () => setAttempt(n => n + 1) }
}

export default function Room({ open, paused, ambience, exit }) {
  const [preview, setPreview] = useState(null)
  const scene = preview || ambience.scene
  const night = scene === 'night'
  const lamp = preview ? (ambience.manual ?? night) : ambience.lamp
  const plate = preview ? (night && !lamp ? 'off' : scene) : ambience.plate
  const { setLamp } = ambience
  const art = useRoomArt(plate)
  const ready = !!art.current
  const camera = usePanorama(ready)
  const {idle,quiet} = useIdleRoom(ready && !paused)
  const recent = featured.find(item => item.id === lastVisit('project'))
  const [labels, setLabels] = useState(() => readStudy('clues', false))
  const [looking, setLooking] = useState(false)
  const [perched, setPerched] = useState(false)
  const { plants, water, splash } = usePlant()
  const [flight,setFlight]=useState(false)
  useEffect(()=>{
    if(paused||idle||night||!ready)return
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    function plan(delay){
      timer=setTimeout(()=>{
        if(document.hidden||motion.matches){plan(12000);return}
        setFlight(true)
        timer=setTimeout(()=>{setFlight(false);plan(31000)},5400)
      },delay)
    }
    plan(6200)
    return ()=>{clearTimeout(timer);setFlight(false)}
  },[paused,idle,night,ready])
  const coffee = useCoffee()
  const brewing = coffee.phase === 'pouring'
  const fresh = coffee.phase === 'ready'
  const coffeeTrigger = useRef(null)
  function dismissCoffee() {
    coffee.dismiss()
    coffeeTrigger.current?.focus({ preventScroll: true })
  }
  const audio = useContext(RoomAudio)
  const sceneRef = usePointerLight(ready && !paused, ".room-object, .room-cat", audio)
  useEffect(() => { remember('clues', labels) }, [labels])

  useEffect(() => {
    if (!looking) return
    const timer = setTimeout(() => setLooking(false), 4800)
    return () => clearTimeout(timer)
  }, [looking])

  useEffect(() => {
    if (paused) return
    const keydown = event => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return
      if (coffee.phase !== 'empty') dismissCoffee()
      else if (labels) setLabels(false)
      else exit()
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  }, [paused, exit, coffee.phase, labels])


  function activate(id, trigger, pot) {
    if (id === 'coffee') {
      if (!brewing) {
        coffeeTrigger.current = trigger
        audio?.current?.mixer.effects.cue("pour", .25)
        coffee.pour()
      }
      return
    }
    if (id !== 'lamp') coffee.dismiss()
    if (id === 'lamp') setLamp(!lamp)
    else if (id === 'cat') {
      audio?.current?.mixer.effects.cue("purr", -.18)
      if (looking || perched) setPerched(!perched)
      setLooking(!looking)
    } else if (id === 'plant') {
      water(pot)
    } else {
      if (id === "drawer") audio?.current?.mixer.effects.cue("drawer", .24)
      if (["articles","course","about"].includes(id)) audio?.current?.mixer.effects.cue("page", .08)
      trigger?.focus({ preventScroll: true })
      open(id)
    }
  }

  function directory(close) {
    function choose(id, event) {
      const trigger = event.currentTarget.closest(".fold-menu").querySelector(".fold-trigger")
      close()
      camera.reveal(id === 'cat' ? '.room-cat' : '.obj-' + id)
      activate(id, trigger)
    }
    return <nav className="room-shortcuts" aria-label={msg('objectsInTheStudy')}>
      {objects.filter(item => item.id !== 'lamp' && (item.id !== 'drawer' || labels)).map(({ id, Icon, label }) =>
        <button key={id} onClick={event => choose(id, event)} aria-disabled={id === 'coffee' && brewing || undefined}>
          <Icon aria-hidden />{label}
        </button>
      )}
      <button onClick={event => choose('cat', event)}><LuCat aria-hidden />{msg('callTheCat')}</button>
      <button onClick={event => choose('plant', event)}><LuDroplets aria-hidden />{msg('waterPlants')}</button>
    </nav>
  }

  return (
    <div className={'study-room' + (!ready ? " room-preparing" : "")}
      onPointerDown={event => {
        if (fresh && !event.target.closest('.coffee-note')) coffee.dismiss()
      }}>
      <RoomBar ambience={{...ambience,scene,lamp}} preview={setPreview}
        {...{ exit, labels, ready, quiet }}
        toggleLabels={() => setLabels(!labels)} />
      <div className={'room-scene' + (labels ? ' show-clues' : '') + (idle ? ' room-idle' : '')} ref={sceneRef}
        style={{ '--plate': art.current ? 'url(' + art.current.src + ')' : undefined }}>
        {!ready && !art.failed && <div className="room-arrival">
          <span className="sr-only" role="status">{msg('openingTheStudy')}</span>
          <div className="arrival-light" aria-hidden>
            <svg viewBox="0 0 76 44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
              <path d="M3 39h70M9 38v-4h16v4M17 34 8 18 27 6l5 6"/>
              <path fill="#e49046" d="m23 17 6-6 10 2 6 8H23z"/>
              <path className="lamp-cone" fill="#ffce72" stroke="none" d="M24 22h20l12 16H17Z"/>
              <path fill="#ffcb79" d="M31 22a3 3 0 0 0 6 0Z"/>
              <path d="M36 38v-6l11 2 11-2v6m-11-4v4M63 38V20h5v18m3-13v13"/>
              <path className="arrival-page" fill="#fff2cc" d="M47 34q4-6 10-6l-1 4z"/>
            </svg>
          </div>
        </div>}
        <div className="room-pan" ref={camera.pan} {...camera.gestures}>
          <div className="room-world" style={{ backgroundImage: art.current?.previous ? 'url(' + art.current.previous + ')' : 'url(/study/preview/' + (art.current?.plate || plate) + '.webp)' }}>
            {plate === "day" && !navigator.connection?.saveData && <div className="day-reveal" aria-hidden>
              <i className="day-pigment day-window"/><i className="day-pigment day-shelf"/><i className="day-pigment day-desk"/>
            </div>}
            {ready && <>
              <img className="room-art" key={art.current.src} src={art.current.src} alt="" />
              <i className="window-depth" aria-hidden />
              <i className="chair-depth" aria-hidden />
              {art.current.plate === plate && !night && lamp && <img className="room-art room-lit" src="/study/sunlit.webp" alt=""
                onError={() => setLamp(false)} />}
              {!paused && ['night', 'off'].includes(art.current.plate) && <Rain />}
              {!['night', 'off'].includes(art.current.plate) && <WindowAir paused={paused || idle} />}
              {flight && <div className="window-flock" aria-hidden>{[0,1,2].map(i=><svg key={i} viewBox="0 0 32 16"><path d="M1 2h7v2h4v2h4v3h2V6h4V4h4V2h5v3h-5v2h-4v2h-3v4h-5V9h-3V7H7V5H1Z"/></svg>)}</div>}
              <div className="room-reflection" aria-hidden />
              <Garden plants={plants} onWater={pot => activate('plant', null, pot)} splash={splash} />
              {objects.map(({ id, name, action, label, Icon, extra }) => (
                <button key={id} className={'room-object obj-' + id + (extra ? ' secondary' : '')
                  + (id === 'coffee' ? (brewing ? ' brewing' : fresh ? ' fresh' : '') : '')}
                  aria-label={name + ' · ' + action} aria-pressed={id === 'lamp' ? lamp : undefined}
                  aria-disabled={id === 'coffee' && brewing || undefined}
                  onClick={event => {
                    const book = event.target.closest('[data-book]')?.dataset.book
                    if (id === 'articles' && book) {
                      event.currentTarget.focus({ preventScroll: true })
                      audio?.current?.mixer.effects.cue("page", .08)
                      open('articles', book)
                    } else activate(id, event.currentTarget)
                  }}>
                  {id === 'coffee' && <><i className="steam" aria-hidden /><i className="cup-ring" aria-hidden /></>}
                  {id === "course" && <i className="leaf-corner" aria-hidden />}
                  {id === "lamp" && !lamp && <i className="light-preview" aria-hidden />}
                  {id === 'drawer' && <><i className="drawer-front" aria-hidden /><b aria-hidden /></>}
                  {id === 'about' && <i className="note-ribbon" aria-hidden />}
                  {id === 'articles' && <BookSpines />}
                  {id === 'history' && <BoardPhoto />}
                  {id === 'projects' && <i className="screen-memory" aria-hidden>
                    <i className="screen-process" />
                    {idle ? <LuMoon /> : recent && !readStudy('monitor') ? <><recent.Icon />{recent.name}</> : <Monitor idle={false} />}
                  </i>}
                  <span className="room-marker" aria-hidden>
                    <Icon /><span>{id === 'lamp' ? (lamp ? msg('lampOff') : msg('lampOn')) : label}</span>
                  </span>
                </button>
              ))}
              {brewing && <CoffeePour />}
              {fresh && !idle && <CoffeeNote read={() => {
                dismissCoffee()
                open('coffee')
              }} />}
              <Cat curious={flight||brewing||!!splash} night={night} looking={looking} asleep={idle} perched={perched} paused={paused} toggle={() => activate('cat')} />
            </>}
          </div>
        </div>
        <i className="colour-wash" aria-hidden />
        <div className="room-light" data-light aria-hidden />
        {art.failed && <div role="status" className="room-notice">
          <LuCircleAlert aria-hidden /> {ready ? msg('couldntSwitchScenes') : msg('couldntLoadTheIllustration')}
          <button onClick={art.retry}><LuRotateCw aria-hidden />{msg('retry')}</button>
        </div>}
      </div>
      {ready ? <PanoramaBar camera={camera} plate={art.current.plate}>{directory}</PanoramaBar>
        : <div className="panorama-wait" aria-hidden />}
      <span className="sr-only" role="status">{brewing ? msg('pouringCoffee') : fresh ? msg('coffeesReadyPickAStory') : ''}</span>
    </div>
  )
}
