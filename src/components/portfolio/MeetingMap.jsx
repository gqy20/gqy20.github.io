import { msg } from '../../i18n/portfolio.js'
import { useState } from 'react'
import { Block, project, TownGround, ResidentGlyph } from '../lab/TownScenery.jsx'

// Schematic coordinates, never the lab's clock or simulated population.
const blocks = ['house', 'library', 'house', 'office', 'park', 'house', 'cafe', 'house', 'station']
const venues = [
  { id: 'square', name: msg('townSquare'), block: 4 },
  { id: 'cafe', name: msg('cafe'), block: 6 },
]
function position(id) {
  return project(1 + 2 * Math.floor(id / 3), 1 + 2 * (id % 3))
}
function point(id) {
  const [x, y] = position(id)
  return { left: x / 10 + '%', top: y / 6.3 + '%' }
}
export default function MeetingMap({ run }) {
  const [inspected, setInspected] = useState(null)
  const selected = venues.find((place) => place.id === run.venue)
  const detail =
    inspected === run.venue
      ? msg('meetingResult', run)
      : inspected === 'square'
        ? msg('confirmedVenueChange')
        : run.id === 'brief'
          ? msg('unconfirmedVenue')
          : msg('originalPlan')
  return (
    <figure className="meeting-map">
      <div className="meeting-art">
        <svg
          viewBox="0 0 1000 630"
          role="img"
          aria-label={msg('meetingMap', run)}
        >
          <TownGround />
          {blocks.map((kind, id) => (
            <g key={id} transform={'translate(' + position(id).join(' ') + ')'}>
              <Block id={id} kind={kind} showLabel={false} highlight={id === selected.block} />
            </g>
          ))}
        </svg>
        {venues.map(({ id, name, block }) => (
          <button
            key={id}
            className={'venue-tag ' + (id === run.venue ? 'town-pin' : '')}
            style={point(block)}
            aria-label={msg('venueRecord', { name })}
            aria-pressed={inspected === id}
            onClick={() => setInspected(id)}
          >
            <span>
              <b>{name}</b>
              {id === run.venue && <time>{run.time}</time>}
            </span>
          </button>
        ))}
        <div className="meeting-pair" aria-hidden style={point(selected.block)}>
          <ResidentGlyph id={0} />
          <ResidentGlyph id={1} />
        </div>
      </div>
      <figcaption aria-live="polite">{inspected ? detail : msg('mapHint')}</figcaption>
    </figure>
  )
}
