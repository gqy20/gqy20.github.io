import { useState } from 'react'
import { LuDroplets } from 'react-icons/lu'
import { lastVisit, saveVisit } from './visits.js'
import './Garden.css'

export function growPlant(previous, date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
  if (previous.day === day) return previous
  return { day, level: Math.min(5, previous.level + 1) }
}

function readPlant() {
  try {
    const plant = JSON.parse(lastVisit('plant'))
    if (Number.isInteger(plant?.level) && plant.level >= 0 && plant.level <= 5) return plant
  } catch { /* Discard an unreadable local save. */ }
  return { day: '', level: 0 }
}

export function Garden({ plant, onWater, splash }) {
  return <button type="button" className="room-object obj-plant secondary" aria-label="窗台 · 浇水"
    onClick={onWater}>
    <svg className="new-growth" viewBox="0 0 60 100" aria-hidden shapeRendering="crispEdges">
      {Array.from({ length: plant.level }, (_, i) =>
        <g key={i} transform={'translate(' + (i % 2 ? 38 : 21) + ' ' + (64 - i * 9) + ')'}>
          {i > 0 && <path d={'M0 8l' + (i % 2 ? -17 : 17) + ' 9'} stroke="#49711f" strokeWidth="2" />}
          <path d="M0 5v10" stroke="#355022" strokeWidth="2" />
          <path d="M0 12h-6V9h-2V7h6v2h2M0 14h5v-2h2v-2H2v2H0" fill="#a9bc39" />
          <path d="M-2 -5h4v3h3v5H2v3h-4V3h-3v-5h3Z" fill={i % 2 ? '#ffd782' : '#ffe4c9'} />
          <path d="M-2 -1h4v4h-4z" fill="#ed6425" />
        </g>)}
    </svg>
    {splash > 0 && <span key={splash} className="plant-splash" aria-hidden><i /><i /><i /><i /></span>}
    <span className="room-marker" aria-hidden><LuDroplets /><span>浇水</span></span>
  </button>
}

export function usePlant() {
  const [plant, setPlant] = useState(readPlant)
  function water() {
    const next = growPlant(plant)
    saveVisit('plant', JSON.stringify(next))
    setPlant(next)
  }
  return { plant, water }
}

const seasons = ['winter', 'spring', 'summer', 'autumn', 'winter']
export function WindowAir({ paused }) {
  const [breeze, setBreeze] = useState(false)
  const season = seasons[Math.floor((new Date().getMonth() + 1) / 3)]
  return <button className={'window-air ' + season} aria-label="窗外微风" aria-pressed={breeze}
    onClick={() => setBreeze(!breeze)}>
    {!paused && Array.from({ length: 15 }, (_, i) =>
      <i key={i} aria-hidden style={{ left: (i * 31 % 94) + '%', animationDelay: -(i * 1.3) + 's',
        animationDuration: (6 + i % 6) + 's' }} />)}
  </button>
}
