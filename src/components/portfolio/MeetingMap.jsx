import { memo } from 'react'
import { LuCoffee, LuZap, LuZapOff } from 'react-icons/lu'
import { msg } from '../../i18n/portfolio.js'
import { Block, project, TownGround, ResidentGlyph } from '../lab/TownScenery.jsx'

// Schematic routes follow the streets in TownGround. Only the destination and
// event order are recorded, so no intermediate point is presented as telemetry.
const blocks = ['house', 'house', 'library', 'office', 'park', 'house', 'cafe', 'station', 'house']
const starts = [[1.15, 3.95], [5.45, 5.4]]
const routes = {
  square: [
    [starts[0], [2, 4], [3, 4], [2.9, 3.62]],
    [starts[1], [5.5, 4], [4, 4], [3.62, 2.9]],
  ],
  cafe: [
    [starts[0], [2, 4], [4, 4], [4, 2], [5.05, 2], [5.02, 1.72]],
    [starts[1], [6, 5.5], [6, 3.75], [6, 2], [6, 1.25], [5.75, 1.05]],
  ],
}
function point([x, y]) {
  return { transform: 'translate(' + x / 10 + 'cqw, ' + y / 10 + 'cqw) translate(-50%, -80%)' }
}
function along(road, progress) {
  const t = progress * (road.length - 1)
  const i = Math.min(Math.floor(t), road.length - 2)
  return project(...road[i].map((v, j) => v + (road[i + 1][j] - v) * (t - i)))
}

const Scenery = memo(function Scenery({ venue, offline, evening }) {
  return (
    <svg viewBox="0 0 1000 630" aria-hidden="true">
      <TownGround />
      {blocks.map((kind, id) => (
        <g key={id} transform={'translate(' + project(1 + 2 * Math.floor(id / 3), 1 + 2 * (id % 3)) + ')'}
          className={offline && id === 4 ? 'square-off' : undefined}>
          <Block id={id === 6 ? 5 : id} kind={kind} showLabel={false} night={evening}
            highlight={id === (venue === 'square' ? 4 : 6)} />
        </g>
      ))}
      {routes[venue].map((road, i) => (
        <polyline key={i} className={'walk-route actor-' + i} fill="none" strokeWidth="8"
          strokeDasharray="6 14" strokeLinecap="round" points={road.map(p => project(...p).join(',')).join(' ')} />
      ))}
    </svg>
  )
})

export default function MeetingMap({ scene, inspect, inspected, changePower }) {
  const { venue, offline, action, travel } = scene
  const powerAction = offline ? msg('restore') : msg('cut')
  return (
    <div className="meeting-art" data-venue={venue} data-offline={offline} data-action={action}>
      <Scenery venue={venue} offline={offline} evening={action === 'plan'} />
      <button className="venue-tag square-switch" onClick={changePower} aria-label={powerAction} title={powerAction}>
        {offline ? <LuZapOff /> : <LuZap />}{offline ? msg('squareOn') : msg('squareCut')}
      </button>
      <button className="venue-tag cafe-tag" onClick={() => inspect('cafe')} aria-pressed={inspected === 'cafe'}>
        <LuCoffee />{msg('cafe')}
      </button>
      {['Alice', 'Lauren'].map((name, i) => (
        <button key={name} className={'meeting-person actor-' + i} aria-pressed={inspected === name}
          aria-label={msg('actorPlan', { name })} title={name} onClick={() => inspect(name)}
          style={point(along(routes[venue][i], travel))}>
          <ResidentGlyph id={i} />
        </button>
      ))}
    </div>
  )
}
