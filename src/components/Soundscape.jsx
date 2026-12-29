import { msg } from '../i18n/common.js'
import { useQuickTerminal } from "./QuickTerminal.jsx"
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuVolumeX, LuVolume1, LuVolumeOff } from 'react-icons/lu'
import { createMixer, soundScene } from './soundscape.js'
import './Soundscape.css'

const AudioState = createContext(null)
const Scene = createContext(null)
export const RoomAudio = createContext(null)
const preference = 'gqy20-audio'

export function usePageSound(scene) {
  const select = useContext(Scene)
  useLayoutEffect(() => {
    if (!select || !scene) return
    select(scene)
    return () => select(null)
  }, [scene, select])
}

export default function Soundscape({ children }) {
  const { pathname } = useLocation()
  const [override, select] = useState(null)
  const baseScene = override || soundScene(pathname)
  const scene = useQuickTerminal()?.active && baseScene !== "silent" ? "terminal" : baseScene
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(preference) !== 'off' } catch { return true }
  })
  const [status, report] = useState('waiting')
  const meter = useRef(null)
  const engine = useRef(null)

  useEffect(() => {
    if (!enabled) return
    const AudioEngine = window.AudioContext || window.webkitAudioContext
    if (!AudioEngine) { report('unsupported'); return }
    let context, mixer
    try {
      context = new AudioEngine()
      mixer = createMixer(context, report)
    } catch (error) {
      console.warn('Audio initialization failed', error)
      context?.close()
      report('error')
      return
    }
    meter.current = mixer.analyser
    let away = false
    const sync = () => {
      if (away || document.hidden) {
        if (context.state === 'running') context.suspend().catch(() => report('error'))
      } else if (context.state === 'running') {
        mixer.play(engine.current.scene)
      } else if (context.state !== 'closed') {
        context.resume().catch(() => report('waiting'))
      }
    }
    engine.current = { scene, sync, mixer }
    const wake = event => {
      if (event.target.closest?.('.sound-toggle') || event.repeat || context.state === 'running') return
      sync()
    }
    context.onstatechange = () => {
      if (context.state === 'running') { report('active'); sync() }
      else report('waiting')
    }
    const hide = () => { away = true; sync() }
    const show = () => { away = false; sync() }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('pointerup', wake, true)
    document.addEventListener('keydown', wake, true)
    return () => {
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      document.removeEventListener('visibilitychange', sync)
      document.removeEventListener('pointerup', wake, true)
      document.removeEventListener('keydown', wake, true)
      context.onstatechange = null
      engine.current = meter.current = null
      mixer.close()
    }
  }, [enabled])

  useEffect(() => {
    if (!engine.current) return
    engine.current.scene = scene
    engine.current.sync()
  }, [scene, enabled])

  function toggle() {
    if (enabled && (status === 'error' || status === 'waiting') && engine.current && scene !== 'silent') {
      report('waiting')
      engine.current.sync()
      return
    }
    const next = !enabled
    try { localStorage.setItem(preference, next ? 'on' : 'off') } catch { /* session only */ }
    report('waiting')
    setEnabled(next)
  }

  return (
    <Scene.Provider value={select}>
      <AudioState.Provider value={{ enabled, status, meter, toggle, scene }}>
        <RoomAudio.Provider value={engine}>{children}</RoomAudio.Provider>
      </AudioState.Provider>
    </Scene.Provider>
  )
}

export function SoundButton() {
  const audio = useContext(AudioState)
  if (!audio || audio.status === 'unsupported') return null
  const { enabled, status, toggle, meter, scene } = audio
  const label = !enabled ? msg('enableSound') : status === 'error' ? msg('retryAudio') :
    status === 'waiting' && scene !== 'silent' ? msg('playSound') : msg('mute')
  return (
    <button type="button" className="sound-toggle" aria-label={msg('sound')} aria-pressed={enabled}
      data-scene={scene} data-status={enabled ? status : 'muted'} data-tip={label} onClick={toggle}>
      {enabled && status === 'waiting' ? <LuVolume1 aria-hidden /> : enabled && (scene === 'silent' || status === 'error') ? <LuVolumeOff aria-hidden /> : enabled ? <Meter key={scene} playing={(status === 'playing' || status === 'active') && scene !== 'silent'} meter={meter} /> : <LuVolumeX aria-hidden />}
    </button>
  )
}

function Meter({ playing, meter }) {
  const icon = useRef(null)
  useEffect(() => {
    const analyser = meter.current
    if (!playing || !analyser) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const bars = [...icon.current.children]
    const samples = new Uint8Array(analyser.fftSize)
    let timer
    function measure() {
      analyser.getByteTimeDomainData(samples)
      bars.forEach((bar, i) => {
        let peak = 0
        const slice = Math.floor(samples.length / bars.length)
        for (let k = i * slice; k < (i + 1) * slice; k++) peak = Math.max(peak, Math.abs(samples[k] - 128))
        bar.style.setProperty('--level', Math.min(1, 0.2 + peak / 8))
      })
    }
    function sync() {
      clearInterval(timer)
      bars.forEach((bar) => bar.style.removeProperty('--level'))
      if (!reduce.matches && !document.hidden && !icon.current?.closest('[inert]')) timer = setInterval(measure, 100)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    reduce.addEventListener('change', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      reduce.removeEventListener('change', sync)
      bars.forEach((bar) => bar.style.removeProperty('--level'))
    }
  }, [playing, meter])
  return (
    <svg
      ref={icon}
      className="sound-meter"
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {[6, 14, 21, 12, 7].map((height, i) => (
        <path key={height} d={'M' + (3 + i * 4.5) + ' ' + (12 - height / 2) + 'v' + height} />
      ))}
    </svg>
  )
}
