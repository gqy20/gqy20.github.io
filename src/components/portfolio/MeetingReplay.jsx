import { useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { LuPause, LuPlay, LuRotateCcw, LuSkipBack } from 'react-icons/lu'
import { paths } from '../../data/gameEvidence.js'
import { msg } from '../../i18n/portfolio.js'
import { ResidentGlyph } from '../lab/TownScenery.jsx'
import { framesFor, meetingMinutes, sceneAt } from './meetingReplay.js'
import MeetingMap from './MeetingMap.jsx'

const names = { normal: msg('powerNormal'), brief: msg('powerBrief'), long: msg('powerLong') }
const titles = { normal: msg('normalEnd'), brief: msg('briefEnd'), long: msg('longEnd') }
const interval = 2100

function lines(scene) {
  const place = scene.venue === 'cafe' ? msg('cafePlace') : msg('squarePlace')
  switch (scene.action) {
    case 'plan': return [msg('planSpeech'), msg('promised')]
    case 'offer': return [msg('offerSpeech'), null]
    case 'accept': return [msg('offerSpeech'), msg('yesSpeech')]
    case 'restore': return [msg('powerBack'), null]
    case 'depart': return [null, msg('enRoute', { place })]
    case 'arrive': return [msg('arrived', { place }), null]
    default: return []
  }
}

function Exchange({ scene, inspected, run }) {
  if (inspected === 'cafe') {
    return <p>{scene.venue === 'cafe' ? msg('confirmed') : scene.offline ? msg('cafePending') : msg('unchanged')}</p>
  }
  if (inspected) {
    if (scene.action === 'offer') {
      return <p><b>{inspected}</b> · {inspected === 'Alice' ? msg('waitingReply') : msg('pendingReply')}</p>
    }
    return <p><b>{inspected}</b> · {msg('placePlan')}　{scene.venue === 'cafe' ? msg('cafe') : msg('townSquare')}</p>
  }
  if (scene.action === 'meet') {
    const delay = meetingMinutes(run) - meetingMinutes(paths[0])
    return <div className="meeting-end"><strong>{run.time} · {run.place}</strong>
      <span>{delay ? msg('timeLost', { minutes: delay }) : msg('onTime')}</span>
      <span className="folio-hidden">{titles[run.id]}</span>
    </div>
  }
  return lines(scene).map((line, i) => line && (
    <div key={i} className={'exchange-line actor-' + i}>
      <ResidentGlyph id={i} /><span><b>{i ? 'Lauren' : 'Alice'}</b>{line}</span>
    </div>
  ))
}

export default function MeetingReplay({ run, choose, ref }) {
  const frames = useMemo(() => framesFor(run), [run])
  const end = frames.length - 1
  const [position, setPosition] = useState(0)
  const [playback, setPlayback] = useState(null)
  const playing = playback !== null
  const [inspected, setInspected] = useState(null)
  const scene = sceneAt(frames, position)
  const done = scene.action === 'meet'
  const time = scene.time ?? (scene.action === 'plan' ? msg('nightBefore') : msg('powerRestored'))
  useImperativeHandle(ref, () => ({ cutPower: () => branch('long') }))

  useEffect(() => {
    if (!playback) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    // An explicit seek or a new choice starts a new playback session.
    const { from } = playback
    let frame
    function advance(now) {
      const progress = Math.min(end, from + Math.max(0, now - start) / interval)
      setPosition(reduced.matches ? Math.floor(progress) : progress)
      if (progress >= end) setPlayback(null)
      else frame = requestAnimationFrame(advance)
    }
    const pause = () => setPlayback(null)
    document.addEventListener('visibilitychange', pause)
    document.addEventListener('play', pause, true)
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', pause)
      document.removeEventListener('play', pause, true)
    }
  }, [playback, end])

  function seek(value, play = false) {
    setPosition(value)
    setInspected(null)
    setPlayback(play ? { from: value } : null)
  }
  function branch(id, restore = false) {
    choose(id)
    seek(restore ? 2 : 1, true)
  }
  function inspect(name) {
    setPlayback(null)
    setInspected(inspected === name ? null : name)
  }
  function changePower() {
    if (scene.offline) branch('brief', true)
    else branch('long')
  }
  return (
    <section id="stages" className="meeting-replay" tabIndex={-1} aria-label={msg('meetingQuestion')}>
      <div className="replay-intro">
        <span className="town-kicker">{msg('replayLabel')}</span>
        <h2>{msg('meetingQuestion')}</h2>
        <div className="scenario-compare" role="group" aria-label={msg('changePower')}>
          {paths.map(path => (
            <button key={path.id} aria-pressed={run === path} onClick={() => branch(path.id)}>
              {names[path.id]}
            </button>
          ))}
        </div>
      </div>
      <MeetingMap {...{scene, inspect, inspected, changePower}} />
      <div className="exchange" aria-live="polite" aria-atomic="true">
        <Exchange {...{scene, inspected, run}} />
      </div>
      <div className="replay-controls">
        <button className="run-toggle" aria-label={playing ? msg('pauseRun') : done ? msg('rewatch') : msg('playRun')}
          onClick={() => seek(done ? 0 : position, !playing)}>
          {playing ? <LuPause /> : done ? <LuRotateCcw /> : <LuPlay fill="currentColor" />}
        </button>
        <input type="range" min="0" max={end} step="any" value={Math.min(position,end)}
          aria-label={msg('scrub')} aria-valuetext={time + (scene.text ? ' · ' + scene.text : '')}
          onChange={e => seek(e.target.valueAsNumber)}
          onKeyDown={e => {
            if (['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)) {
              e.preventDefault()
              seek(['ArrowLeft','ArrowDown'].includes(e.key) ? Math.max(0,Math.ceil(position)-1) : Math.min(end,Math.floor(position)+1))
            }
          }} />
        <output>{time}</output>
        <button aria-label={msg('resetReplay')} onClick={() => seek(0)}><LuSkipBack /></button>
      </div>
    </section>
  )
}
