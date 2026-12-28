import { useState } from 'react'
import { Block, project, TownGround, ResidentGlyph } from '../lab/TownScenery.jsx'

// Schematic coordinates, never the lab's clock or simulated population.
const blocks = ['house', 'library', 'house', 'office', 'park', 'house', 'cafe', 'house', 'station']
const venues = [
  { name: '广场', block: 4 },
  { name: '咖啡馆', block: 6 },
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
  const selected = venues.find((place) => place.name === run.place)
  const detail =
    inspected === run.place
      ? 'Alice 和 Lauren 于 ' + run.time + ' 在' + run.place + '见面。'
      : inspected === '广场'
        ? '广场持续不可用，双方确认改约。'
        : run.id === 'brief'
          ? '咖啡馆是备选地点，提议未获确认。'
          : '原约有效，双方没有改去咖啡馆。'
  return (
    <figure className="meeting-map">
      <div className="meeting-art">
        <svg
          viewBox="0 0 1000 630"
          role="img"
          aria-label={'会面地点示意，' + run.time + ' 在' + run.place + '会面'}
        >
          <TownGround />
          {blocks.map((kind, id) => (
            <g key={id} transform={'translate(' + position(id).join(' ') + ')'}>
              <Block id={id} kind={kind} showLabel={false} highlight={id === selected.block} />
            </g>
          ))}
        </svg>
        {venues.map(({ name, block }) => (
          <button
            key={name}
            className={'venue-tag ' + (name === run.place ? 'town-pin' : '')}
            style={point(block)}
            aria-label={'查看' + name + '的赴约记录'}
            aria-pressed={inspected === name}
            onClick={() => setInspected(name)}
          >
            <span>
              <b>{name}</b>
              {name === run.place && <time>{run.time}</time>}
            </span>
          </button>
        ))}
        <div className="meeting-pair" aria-hidden style={point(selected.block)}>
          <ResidentGlyph id={0} />
          <ResidentGlyph id={1} />
        </div>
      </div>
      <figcaption aria-live="polite">{inspected ? detail : '会面示意图，点选广场或咖啡馆查看记录'}</figcaption>
    </figure>
  )
}
