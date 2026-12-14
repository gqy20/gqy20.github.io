import { useState, useEffect } from 'react'
import { worldAt } from './town.js'
import TownMap from './TownMap.jsx'

export default function TownPreview({ launch, active }) {
  const [tick, setTick] = useState(5)
  const [paused, pause] = useState(false)
  const moving = active && !paused
  useEffect(() => {
    if (!moving || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      if (!document.hidden) setTick((n) => (n < 56 ? n + 1 : 5))
    }, 1200)
    return () => clearInterval(id)
  }, [moving])
  return (
    <div
      className="town-preview"
      onPointerEnter={() => pause(true)}
      onPointerLeave={() => pause(false)}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
    >
      <TownMap
        preview
        world={worldAt(tick, [])}
        tick={tick}
        running={moving}
        name="小镇预览"
        select={(resident) => launch({ resident, tick })}
        intervene={(event) => launch({ event, tick })}
      />
    </div>
  )
}
