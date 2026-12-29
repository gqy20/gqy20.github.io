import { msg } from '../../i18n/study.js'
import { useEffect, useState } from 'react'
import { LuCheck, LuDroplets } from 'react-icons/lu'
import { lastVisit, saveVisit } from './visits.js'
import './Garden.css'

const pots = {
  plant: msg('windowsill'),
  fern: msg('largeWindowPlant'),
  vine: msg('pothosOnTheShelf'),
  palm: msg('deskPlant'),
}

export function growPlant(previous, date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
  if (previous.day === day) return previous
  return { day, level: Math.min(5, previous.level + 1) }
}

function readPlant(id) {
  try {
    const plant = JSON.parse(lastVisit(id))
    if (Number.isInteger(plant?.level) && plant.level >= 0 && plant.level <= 5) return plant
  } catch {
    /* Ignore a damaged save for this pot only. */
  }
  return { day: '', level: 0 }
}

function Flowers({ level }) {
  return (
    <svg className="new-growth" viewBox="0 0 60 100" aria-hidden shapeRendering="crispEdges">
      {Array.from({ length: level }, (_, i) => (
        <g key={i} transform={'translate(' + (i % 2 ? 38 : 21) + ' ' + (64 - i * 9) + ')'}>
          {i > 0 && <path d={'M0 8l' + (i % 2 ? -17 : 17) + ' 9'} stroke="#49711f" strokeWidth="2" />}
          <path d="M0 5v10" stroke="#355022" strokeWidth="2" />
          <path d="M0 12h-6V9h-2V7h6v2h2M0 14h5v-2h2v-2H2v2H0" fill="#a9bc39" />
          <path d="M-2 -5h4v3h3v5H2v3h-4V3h-3v-5h3Z" fill={i % 2 ? '#ffd782' : '#ffe4c9'} />
          <path d="M-2 -1h4v4h-4z" fill="#ed6425" />
        </g>
      ))}
    </svg>
  )
}

function Sprinkle() {
  return (
    <span className="plant-splash" aria-hidden>
      <svg viewBox="0 0 44 32" shapeRendering="crispEdges">
        <path fill="none" stroke="#193949" strokeWidth="6" d="M20 12V6h3V3h8v3h3v6m0 1h6v9h-6" />
        <path fill="none" stroke="#91d7c7" strokeWidth="2" d="M20 12V6h3V3h8v3h3v6m0 1h6v9h-6" />
        <path fill="#193949" d="M1 7h6v3h3v3h4V9h23v20H14v-6h-3v-3H8v-3H5v-3H1Z" />
        <path fill="#58b9a9" d="M4 11h3v2h3v2h7v-4h18v16H16v-6h-3v-3H9v-2H6v-2H4Z" />
        <path fill="#c4f3d0" d="M16 11h19v3H16zm2 5h3v7h-3zM2 8h4v5H2z" />
        <path fill="#187c80" d="M31 14h4v13H16v-3h15z" />
        <path fill="#ffcd73" d="M23 17h6v5h-6z" />
      </svg>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

export function Garden({ plants, onWater, splash }) {
  return (
    <>
      {Object.entries(pots).map(([id, name]) => {
        const wet = splash?.id === id
        return (
          <button
            key={id}
            type="button"
            className={'room-object garden-pot secondary obj-' + id}
            aria-label={name + msg('waterAction')}
            onClick={() => onWater(id)}
            data-wet={wet || undefined}
          >
            {id === 'vine' && <span className="vine-trail" aria-hidden />}
            {!wet && <i className="leaf-dew" aria-hidden />}
            <Flowers level={plants[id].level} />
            {wet && <Sprinkle key={splash.count} />}
            <span className="room-marker" aria-hidden>
              {wet ? <LuCheck /> : <LuDroplets />}
              <span>{wet ? (splash.grew ? msg('inBloom') : msg('watered')) : msg('water')}</span>
            </span>
          </button>
        )
      })}
      <span role="status" className="sr-only">
        {splash && (
          <span key={splash.count}>
            {pots[splash.id]}{msg('wateredPrefix')}
            {splash.grew ? msg('aNewFlowerOpened') : plants[splash.id].level === 5 ? msg('inFullBloom') : msg('moreGrowthTomorrow')}
            {!splash.stored && msg('sessionSuffix')}
          </span>
        )}
      </span>
    </>
  )
}

export function usePlant() {
  const [plants, setPlants] = useState(() =>
    Object.fromEntries(Object.keys(pots).map((id) => [id, readPlant(id)])),
  )
  const [splash, setSplash] = useState(null)
  useEffect(() => {
    if (!splash) return
    const timer = setTimeout(() => setSplash(null), 2100)
    return () => clearTimeout(timer)
  }, [splash])
  function water(id = 'plant') {
    const next = growPlant(plants[id])
    const stored = saveVisit(id, JSON.stringify(next))
    setPlants((old) => ({ ...old, [id]: next }))
    setSplash((old) => ({
      id,
      count: (old?.count || 0) + 1,
      grew: next.level > plants[id].level,
      stored,
    }))
  }
  return { plants, water, splash }
}

const seasons = ['winter', 'spring', 'summer', 'autumn', 'winter']
export function WindowAir({ paused }) {
  const [breeze, setBreeze] = useState(false)
  const season = seasons[Math.floor((new Date().getMonth() + 1) / 3)]
  return (
    <button
      className={'window-air ' + season}
      aria-label={msg('aBreezeOutside')}
      aria-pressed={breeze}
      onClick={() => setBreeze(!breeze)}
    >
      {!paused &&
        Array.from({ length: 15 }, (_, i) => (
          <i
            key={i}
            aria-hidden
            style={{
              left: ((i * 31) % 94) + '%',
              animationDelay: -(i * 1.3) + 's',
              animationDuration: 6 + (i % 6) + 's',
            }}
          />
        ))}
    </button>
  )
}
