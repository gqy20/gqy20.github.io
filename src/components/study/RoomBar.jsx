import { msg } from '../../i18n/study.js'
import LanguageLink from '../ui/LanguageLink.jsx'
import { useRef } from "react"
import { SoundButton } from "../Soundscape.jsx"
import { LuCheck, LuClock, LuCloudRain, LuLampDesk, LuSun, LuSunrise, LuSunset } from 'react-icons/lu'
import FoldMenu from '../ui/FoldMenu.jsx'
import { SearchButton } from '../ui/SiteSearch.jsx'
import RoomMark from '../ui/RoomMark.jsx'
import { scenes } from './ambience.js'
import './RoomBar.css'

const times = { day: LuSunrise, noon: LuSun, dusk: LuSunset, night: LuCloudRain }
const phases = Object.keys(times)

function TimeArc({ scene, setMode, preview, compact }) {
  const drag = useRef(null)
  const index = phases.indexOf(scene)
  function change(e) {
    const next = phases[Number(e.currentTarget.value)]
    if (drag.current !== null) {
      drag.current = next
      preview(next)
    } else setMode(next)
  }
  function finish(commit) {
    if (drag.current === null) return
    if (commit) setMode(drag.current)
    drag.current = null
    preview(null)
  }
  return (
    <div className={'time-arc' + (compact ? ' inline-arc' : ' panel-arc')}>
      <svg viewBox="0 0 144 44" aria-hidden="true">
        <path d="M12 31 Q72 -13 132 31" fill="none" stroke="currentColor" strokeDasharray="2 3" />
        {phases.map((phase, i) => (
          <circle
            key={phase}
            cx={12 + i * 40}
            cy={i === 0 || i === 3 ? 31 : 11.45}
            r={3}
            fill="currentColor"
          />
        ))}
        <circle
          className="arc-sun"
          cx="12"
          cy="31"
          r="5.5"
          style={{
            transform: 'translate(' + index * 40 + 'px,' + (index === 0 || index === 3 ? 0 : -19.55) + 'px)',
          }}
        />
      </svg>
      <input
        type="range"
        min="0"
        max="3"
        step="1"
        value={index}
        aria-label={msg('dragToChangeTheTime')}
        aria-valuetext={scenes[scene]}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          drag.current = scene
          e.currentTarget.setPointerCapture?.(e.pointerId)
        }}
        onChange={change}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        onLostPointerCapture={() => finish(false)}
        onBlur={() => finish(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && drag.current !== null) {
            e.preventDefault()
            e.stopPropagation()
            finish(false)
          }
        }}
      />
    </div>
  )
}


function Clues() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 2 4 4-4 4-4-4z" />
      <path d="m5 12 4 4-4 4-4-4z" />
      <path d="m19 12 4 4-4 4-4-4z" />
    </svg>
  )
}

export default function RoomBar({
  ambience,
  preview,
  exit,
  labels,
  toggleLabels,
  ready,
  quiet,
}) {
  const { scene, mode, setMode, lamp, setLamp } = ambience
  const Time = times[scene]
  const arc = { scene, setMode, preview }
  return (
    <header className="room-bar" data-quiet={quiet || undefined}>
      <a
        className="room-home"
        href="#/"
        aria-label={msg('backToTheBlueprint')}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
          e.preventDefault()
          exit()
        }}
      >
        <RoomMark />
        <span className="plan-peek" aria-hidden="true">
          <img
            src="/study/blueprint-480.webp"
            width="144"
            height="144"
            alt=""
            onError={(e) => {
              e.currentTarget.parentElement.hidden = true
            }}
          />
          <i />
        </span>
      </a>
      <h1 className="sr-only">{msg('studyScene', { scene: scenes[scene] })}</h1>
      <div className="room-tools">
        <TimeArc {...arc} compact />
        <FoldMenu
          className="room-time"
          id="room-times"
          label={msg('studyTime') + (mode === 'auto' ? msg('auto') : '') + scenes[scene]}
          trigger={
            <>
              <Time aria-hidden />
              <span>{scenes[scene]}</span>
            </>
          }
        >
          {(close) => (
            <>
              <TimeArc {...arc} />
              {phases.map((key) => {
                const Icon = times[key]
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={mode === key}
                    data-current={scene === key || undefined}
                    onClick={() => {
                      setMode(key)
                      close()
                    }}
                  >
                    <Icon aria-hidden />
                    {scenes[key]}
                  </button>
                )
              })}
              <button
                type="button"
                className="follow-time"
                aria-pressed={mode === 'auto'}
                onClick={() => {
                  setMode('auto')
                  close()
                }}
              >
                <LuClock aria-hidden />
                {msg('followLocalTime')}{mode === 'auto' && <LuCheck aria-hidden />}
              </button>
            </>
          )}
        </FoldMenu>
        <button
          className="room-lamp"
          aria-label={msg('lamp')}
          aria-pressed={lamp}
          data-tip={lamp ? msg('turnLampOff') : msg('turnLampOn')}
          onClick={() => setLamp(!lamp)}
        >
          <LuLampDesk aria-hidden />
        </button>
        <LanguageLink />
        <SoundButton />
        {ready && (
          <button
            className="room-clues"
            aria-label={msg('showAllClues')}
            data-tip={labels ? msg('hideClues') : msg('showAllClues')}
            aria-pressed={labels}
            onClick={toggleLabels}
          >
            <Clues />
          </button>
        )}
        <SearchButton />
      </div>
    </header>
  )
}
