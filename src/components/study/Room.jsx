import { useEffect, useRef, useState } from 'react'
import {
  LuLampDesk, LuVolume2, LuVolumeX, LuChevronRight, LuCat,
  LuCoffee, LuNotebookPen, LuMonitor, LuPin, LuLibrary, LuBookMarked,
  LuEye, LuEyeOff, LuSunrise, LuSunset, LuSun, LuCloudRain, LuClock, LuCheck,
  LuRotateCw, LuCircleAlert, LuMoon, LuDroplets, LuMailOpen,
} from 'react-icons/lu'
import { scenes, startRain, readStudy, remember } from './ambience.js'
import { lastVisit } from './visits.js'
import { featured } from './featured.js'
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { CoffeeNote, CoffeePour, useCoffee } from './CoffeePour.jsx'
import FoldMenu from '../ui/FoldMenu.jsx'
import { SearchButton } from '../ui/SiteSearch.jsx'
import BackControl from '../ui/BackControl.jsx'
import { PanoramaBar, usePanorama } from './Panorama.jsx'
import { Garden, usePlant, WindowAir } from './Garden.jsx'
import { BookSpines, BoardPhoto } from './Collection.jsx'
import './Room.css'

const objects = [
  { id: 'projects', name: '电脑', action: '项目', label: '精选项目', Icon: LuMonitor },
  { id: 'articles', name: '书架', action: '文章', label: '技术笔记', Icon: LuLibrary },
  { id: 'history', name: '软木板', action: '历程', label: '成长历程', Icon: LuPin },
  { id: 'course', name: '笔记本', action: '课程', label: '看得见的 Git', Icon: LuNotebookPen, extra: true },
  { id: 'about', name: '手记', action: '关于我', label: '关于我', Icon: LuBookMarked, extra: true },
  { id: 'lamp', name: '台灯', action: '开关灯', Icon: LuLampDesk, extra: true },
  { id: 'coffee', name: '咖啡杯', action: '倒咖啡', label: '倒咖啡', Icon: LuCoffee, extra: true },
  { id: 'drawer', name: '抽屉', action: '明信片', label: '光阴明信片', Icon: LuMailOpen, extra: true },
]
const times = { day: LuSunrise, noon: LuSun, dusk: LuSunset, night: LuCloudRain }

function RoomBar({ ambience, exit, sound, audioError, toggleSound, labels, toggleLabels, ready }) {
  const { scene, mode, setMode, lamp, setLamp } = ambience
  const Time = times[scene]
  const playing = sound
  return (
    <header className="room-bar">
      <BackControl as="a" href="#/" name="图纸首页" label="图纸" onClick={e => {
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) { e.preventDefault(); exit() }
      }} />
      <h1 className="sr-only">{scenes[scene]}书房</h1>
      <SearchButton />
      <FoldMenu className="room-time" id="room-times"
        label={'书房时段 · ' + (mode === 'auto' ? '自动 · ' : '') + scenes[scene]}
        trigger={<><Time aria-hidden /><span>{scenes[scene]}</span></>}>
        {close => Object.entries(scenes).map(([key, name]) =>
          <button key={key} type="button" aria-pressed={mode === key}
            onClick={() => { setMode(key); close() }}>
            {key === 'auto' ? <LuClock aria-hidden /> : <img src={'/study/preview/' + key + '.webp'}
              alt="" onError={e => { e.currentTarget.hidden = true }} />}
            {key === 'auto' ? '跟随本地时间' : name}
            {mode === key && <LuCheck aria-hidden />}
          </button>
        )}
      </FoldMenu>
      <button aria-label="台灯" aria-pressed={lamp} data-tip={lamp ? '关闭台灯' : '打开台灯'} onClick={() => setLamp(!lamp)}>
        <LuLampDesk aria-hidden />
      </button>
      <button aria-label="雨声" aria-pressed={playing} onClick={toggleSound}
        data-tip={audioError ? '重试雨声' : playing ? '关闭雨声' : '播放雨声'}>
        {playing ? <LuVolume2 /> : <LuVolumeX />}
      </button>
      {ready && <button className="room-clues" aria-label="显示全部线索" data-tip={labels ? '收起线索' : '显示全部线索'}
        aria-pressed={labels} onClick={toggleLabels}>{labels ? <LuEye /> : <LuEyeOff />}</button>}
    </header>
  )
}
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
    <button type="button" className="rain-window" aria-label="轻叩雨窗" onClick={ripple} />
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
    aria-label="轻唤窗边的小猫" aria-pressed={looking}
    onPointerEnter={e => setNear(e.pointerType === 'mouse')} onPointerLeave={() => setNear(false)}
    onClick={toggle}>
    <img className={'pose-' + sprite} src={'/study/' + sprite + '.webp'} alt=""
      onError={() => { setNear(false); if (sprite === 'cat') setMissing(true); else setPose('cat') }} />
    {looking && <span>{pose === 'stretch' ? '伸个懒腰～' : night ? '还没睡呀？' : '晒会儿太阳？'}</span>}
  </button>
}

function useIdleRoom(enabled) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timeout
    function wake() {
      clearTimeout(timeout)
      setIdle(false)
      if (!motion.matches && !document.hidden) timeout = setTimeout(() => setIdle(true), 45000)
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'visibilitychange']
    events.forEach(name => document.addEventListener(name, wake))
    motion.addEventListener('change', wake)
    wake()
    return () => {
      clearTimeout(timeout)
      events.forEach(name => document.removeEventListener(name, wake))
      motion.removeEventListener('change', wake)
    }
  }, [enabled])
  return enabled && idle
}

function useRoomArt(plate) {
  const [current, setCurrent] = useState(null)
  const [failed, setFailed] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    let active = true
    setFailed(null)
    setSlow(false)
    const timer = setTimeout(() => setSlow(true), 1800)
    const image = new Image()
    const source = '/study/' + plate + '.webp' + (attempt ? '?retry=' + attempt : '')
    const finish = (ok) => {
      clearTimeout(timer)
      if (!active) return
      setSlow(false)
      if (ok) setCurrent({ plate, src: source })
      else setFailed(plate)
    }
    image.src = source
    if (image.decode) image.decode().then(() => finish(true), () => finish(false))
    else {
      image.onload = () => finish(true)
      image.onerror = () => finish(false)
    }
    return () => { clearTimeout(timer); active = false }
  }, [plate, attempt])
  return { current, slow, failed: failed === plate, retry: () => setAttempt(n => n + 1) }
}

export default function Room({ open, paused, ambience, exit }) {
  const { night, lamp, setLamp, plate } = ambience
  const art = useRoomArt(plate)
  const [simple, setSimple] = useState(false)
  const ready = !!art.current && !simple
  const preparing = !ready && !simple && !art.failed
  const camera = usePanorama(ready)
  const idle = useIdleRoom(ready && !paused)
  const recent = featured.find(item => item.id === lastVisit('project'))
  const [sound, setSound] = useState(false)
  const [audioError, setAudioError] = useState(false)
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
  const sceneRef = usePointerLight(ready && !paused, '.room-object, .room-cat')
  const audio = useRef(null)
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
      if (audioError) setAudioError(false)
      else if (coffee.phase !== 'empty') dismissCoffee()
      else if (labels) setLabels(false)
      else exit()
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  }, [paused, exit, coffee.phase, labels, audioError])

  useEffect(() => {
    if (!audioError) return
    const timer = setTimeout(() => setAudioError(false), 8000)
    return () => clearTimeout(timer)
  }, [audioError])

  useEffect(() => () => { audio.current?.close() }, [])
  useEffect(() => {
    const sync = () => {
      if (!audio.current) return
      if (sound && !paused && !document.hidden) {
        audio.current.resume().catch(() => { setSound(false); setAudioError(true) })
      } else {
        audio.current.suspend()
      }
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [paused, sound])

  function toggleSound() {
    try {
      setAudioError(false)
      if (audio.current?.state === 'closed') audio.current = null
      audio.current ??= startRain()
      setSound(!sound)
    } catch {
      setAudioError(true)
    }
  }

  function activate(id, trigger, pot) {
    if (id === 'coffee') {
      if (!ready) open('coffee')
      else if (!brewing) {
        coffeeTrigger.current = trigger
        coffee.pour()
      }
      return
    }
    if (id !== 'lamp') coffee.dismiss()
    if (id === 'lamp') setLamp(!lamp)
    else if (id === 'cat') {
      if (looking || perched) setPerched(!perched)
      setLooking(!looking)
    } else if (id === 'plant') {
      water(pot)
    } else {
      trigger?.focus({ preventScroll: true })
      open(id)
    }
  }

  function directory(close) {
    function choose(id, event) {
      const trigger = close ? event.currentTarget.closest('.fold-menu').querySelector('.fold-trigger') : event.currentTarget
      close?.()
      if (ready) camera.reveal(id === 'cat' ? '.room-cat' : '.obj-' + id)
      activate(id, trigger)
    }
    return <nav className="room-shortcuts" aria-label="书房物品">
      {objects.filter(item => item.id !== 'lamp' && (item.id !== 'drawer' || labels || !ready)).map(({ id, Icon, label }) =>
        <button key={id} onClick={event => choose(id, event)} aria-disabled={id === 'coffee' && brewing || undefined}>
          <Icon aria-hidden />{id === 'coffee' && !ready ? '随便读读' : label}<LuChevronRight aria-hidden />
        </button>
      )}
      {ready && <button onClick={event => choose('cat', event)}><LuCat aria-hidden />轻唤小猫<LuChevronRight aria-hidden /></button>}
      {ready && <button onClick={event => choose('plant', event)}><LuDroplets aria-hidden />给花浇水</button>}
    </nav>
  }

  return (
    <div className={'study-room' + (preparing ? ' room-preparing' : !ready ? ' room-plain' : '')}
      onPointerDown={event => {
        if (fresh && !event.target.closest('.coffee-note')) coffee.dismiss()
        if (audioError && !event.target.closest('.room-notice')) setAudioError(false)
      }}>
      <RoomBar {...{ ambience, exit, sound, audioError, toggleSound, labels, ready }}
        toggleLabels={() => setLabels(!labels)} />
      <div className={'room-scene' + (labels ? ' show-clues' : '') + (idle ? ' room-idle' : '')} ref={sceneRef}
        style={{ '--plate': art.current ? 'url(' + art.current.src + ')' : undefined }}>
        {preparing && <div className="room-arrival">
          <span className="sr-only" role="status">正在打开书房</span>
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
          {art.slow && <button onClick={() => setSimple(true)}>先看目录 <LuChevronRight aria-hidden /></button>}
        </div>}
        {!ready && !preparing && <div className="room-placeholder" style={{ backgroundImage: 'url(/study/preview/' + plate + '.webp)' }}>
          <div>
            <strong role="status">{simple ? '文字目录' : '插图暂时无法加载'}</strong>
            {simple ? <button onClick={() => setSimple(false)}>显示场景</button> :
              <button onClick={art.retry}><LuRotateCw />重试插图</button>}
          </div>
        </div>}
        <div className="room-pan" ref={camera.pan} {...camera.gestures}>
          <div className="room-world" style={{ backgroundImage: 'url(/study/preview/' + (art.current?.plate || plate) + '.webp)' }}>
            {ready && <>
              <img className="room-art" key={art.current.src} src={art.current.src} alt="" />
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
                      open('articles', book)
                    } else activate(id, event.currentTarget)
                  }}>
                  {id === 'coffee' && <i className="steam" aria-hidden />}
                  {id === 'drawer' && <><i className="drawer-front" aria-hidden /><b aria-hidden /></>}
                  {id === 'about' && <i className="note-ribbon" aria-hidden />}
                  {id === 'articles' && <BookSpines />}
                  {id === 'history' && <BoardPhoto />}
                  {id === 'projects' && (recent || idle) && <i className="screen-memory" aria-hidden>
                    {idle ? <LuMoon /> : <><recent.Icon />{recent.name}</>}
                  </i>}
                  <span className="room-marker" aria-hidden>
                    <Icon /><span>{id === 'lamp' ? (lamp ? '关灯' : '开灯') : label}</span>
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
        <div className="room-light" data-light aria-hidden />
        {(audioError || (ready && (art.failed || art.slow))) && <div role="status" className="room-notice">
          <LuCircleAlert aria-hidden />
          {audioError ? <>雨声未能播放<button onClick={toggleSound}>重试</button></> :
            art.failed ? <>未能切换场景<button onClick={art.retry}>重试</button></> : '切换中…'}
        </div>}
      </div>
      {ready ? <PanoramaBar camera={camera} plate={art.current.plate}>{directory}</PanoramaBar>
        : preparing ? <div className="panorama-wait" aria-hidden /> : directory()}
      <span className="sr-only" role="status">{brewing ? '正在倒咖啡' : fresh ? '咖啡好了，可以随便读读。' : ''}</span>
    </div>
  )
}
