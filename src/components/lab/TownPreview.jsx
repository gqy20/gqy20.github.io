import {townFrame} from '../study/Experiment.jsx'
import { useState, useEffect } from 'react'
import { worldAt } from './town.js'
import TownMap from './TownMap.jsx'

export default function TownPreview({ launch, active, step }) {
  const [tick, setTick] = useState(5)
  const [paused, pause] = useState(false)
  const moving = active && !paused && step == null
  useEffect(() => {
    if (!moving || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      if (!document.hidden) setTick((n) => (n < 56 ? n + 1 : 5))
    }, 1200)
    return () => clearInterval(id)
  }, [moving])
  const {tick:now,events}=step==null ? {tick,events:[]} : townFrame(step)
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
        world={worldAt(now, events)}
        tick={now}
        running={moving}
        name="小镇预览"
        select={(resident) => launch({ resident, tick: now, events })}
        intervene={(event) => launch({ event, tick: now })}
        recent={events[0]}
      />
    </div>
  )
}
