import { msg } from '../../i18n/town.js'
import { usePreviewMotion } from "../../hooks/usePreviewMotion.js"
import { useState, useEffect } from 'react'
import { worldAt } from './town.js'
import TownMap from './TownMap.jsx'

export default function TownPreview({ launch, active }) {
  const [tick, setTick] = useState(5)
  const [paused, pause] = useState(false)
  const { visible, reduced } = usePreviewMotion()
  const moving = active && visible && !reduced && !paused
  useEffect(() => {
    if (!moving) return
    const id = setInterval(() => {
      setTick((n) => (n < 56 ? n + 1 : 5))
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
        name={msg('townPreview')}
        select={(resident) => launch({ resident, tick })}
        intervene={(event) => launch({ event, tick })}
      />
    </div>
  )
}
