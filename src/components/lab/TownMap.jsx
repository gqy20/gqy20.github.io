import { msg } from '../../i18n/town.js'
import './TownMap.css'
import { Block, project, TownGround, ResidentGlyph } from './TownScenery.jsx'
import { useState } from 'react'
import { LuCoffee, LuMusic, LuCloudRain, LuLibrary, LuCheck } from 'react-icons/lu'
import { routeToGoal, places, interventions, transmissions, DAY } from './town.js'

export const eventIcons = { coffee: LuCoffee, music: LuMusic, rain: LuCloudRain, closed: LuLibrary }

function Walker({ person, offset, select, picked, muted, moving, heard, fresh, event }) {
  const [x, y] = project(person.x, person.y)
  const Icon = eventIcons[event]
  return (
    <button
      type="button"
      className={'walker' + (moving ? ' walking' : '')}
      aria-label={person.name + ' · ' + person.role}
      aria-pressed={picked}
      data-heard={heard}
      data-fresh={fresh}
      onClick={() => select(person.id)}
      style={{
        left: x / 10 + '%',
        marginLeft: offset * 2.5 + '%',
        top: (y + Math.abs(offset) * 3) / 6.3 + '%',
        '--jacket': person.color,
        zIndex: picked ? 20 : 3,
        opacity: muted ? 0.52 : 1,
      }}
    >
      <ResidentGlyph id={person.id} />
      {fresh && Icon && (
        <i className="walker-news" aria-hidden>
          <Icon />
        </i>
      )}
      <span>
        {person.name} · {person.at == null ? msg('to') : ''}
        {places[person.goal].name}
      </span>
    </button>
  )
}

export default function TownMap({
  world,
  select,
  person,
  tick,
  running,
  name,
  dim,
  preview,
  intervene,
  recent,
  dragKind,
}) {
  const [zoom, setZoom] = useState(false)
  const [over, setOver] = useState(null)
  const focus = dragKind || over
  const news = transmissions(world, recent)
  const hero = person != null && world.people[person]
  const rain = world.active.some((e) => e.kind === 'rain')
  const sites = new Set(world.active.filter((e) => e.kind !== 'rain').map((e) => interventions[e.kind].site))
  const night = tick >= 106
  const [cx, cy] = hero ? project(hero.x, hero.y) : [500, 315]
  const positions = new Map()
  world.people.forEach((p) => {
    const key = p.x + ',' + p.y
    if (!positions.has(key)) positions.set(key, [])
    positions.get(key).push(p)
  })
  return (
    <section
      className={'town-view' + (night ? ' town-night' : '') + (rain ? ' town-rain' : '')}
      data-hour={tick < 18 ? 'morning' : tick < 88 ? 'day' : night ? 'night' : 'sunset'}
      aria-label={name}
    >
      <div
        className="town-map"
        style={{
          transform: hero
            ? 'translate(' + (50 - cx / 10) + '%, ' + (50 - cy / 6.3) + '%) scale(' + (zoom ? 1.9 : 1.25) + ')'
            : zoom
              ? 'scale(1.45)'
              : 'none',
          transformOrigin: cx / 10 + '% ' + cy / 6.3 + '%',
        }}
      >
        <svg viewBox="0 0 1000 630" role="img" aria-label={msg('townMap')}>
          <TownGround />
          {places.map((p) => (
            <g key={p.id} transform={'translate(' + project(p.u, p.v).join(' ') + ')'}>
              <Block
                {...p}
                inside={world.people.filter((person) => person.at === p.id)}
                night={night}
                active={sites.has(p.id)}
                interactive={intervene && [1, 4, 5].includes(p.id)}
                highlight={focus && focus !== 'rain' && interventions[focus].site === p.id}
              />
            </g>
          ))}
          {hero && hero.at == null && (
            <g className="street-trace" aria-hidden>
              <polyline
                points={routeToGoal(hero)
                  .map((p) => project(p.x, p.y).join(','))
                  .join(' ')}
              />
              <circle
                cx={project(places[hero.goal].u, places[hero.goal].v + 1)[0]}
                cy={project(places[hero.goal].u, places[hero.goal].v + 1)[1]}
                r="9"
              />
            </g>
          )}
          {news
            .filter((m) => m.from != null && tick - m.tick <= 2)
            .map((m) => {
              const from = world.people[m.from],
                to = world.people[m.to]
              const [a, b] = project(from.x, from.y),
                [c, d] = project(to.x, to.y)
              return (
                <path
                  className="town-delivery"
                  key={m.to + '-' + m.tick}
                  d={`M${a} ${b - 16} Q${(a + c) / 2} ${Math.min(b, d) - 100} ${c} ${d - 16}`}
                />
              )
            })}
        </svg>
        {intervene &&
          ['closed', 'coffee', 'music'].map((kind) => {
            const action = interventions[kind],
              site = places[action.site]
            const [x, y] = project(site.u, site.v)
            const current = sites.has(site.id)
            const Icon = current && !preview ? LuCheck : eventIcons[kind]
            return (
              <button
                type="button"
                key={kind}
                className="town-site"
                data-site={kind}
                aria-label={site.name + ' · ' + action.text}
                aria-pressed={current}
                data-hint={focus === kind}
                disabled={!preview && (current || tick === DAY)}
                style={{ '--site-x': x / 10 + '%', '--site-y': (y - (kind === 'music' ? 24 : 42)) / 6.3 + '%' }}
                onPointerEnter={() => setOver(kind)}
                onPointerLeave={() => setOver(null)}
                onFocus={() => setOver(kind)}
                onBlur={() => setOver(null)}
                onClick={() => {
                  setOver(null)
                  intervene(kind)
                }}
              >
                <span>
                  <Icon />
                  {current || focus === kind ? action.text : site.name}
                  {focus === kind && !preview && (
                    <small>{world.people.filter((p) => p.at === site.id).length} {msg('peopleHere')}</small>
                  )}
                </span>
              </button>
            )
          })}
        {world.people.map((p) => {
          const peers = positions.get(p.x + ',' + p.y)
          return (
            <Walker
              key={p.id}
              person={p}
              offset={peers.indexOf(p) - (peers.length - 1) / 2}
              heard={news.some((m) => m.to === p.id)}
              fresh={news.some((m) => m.to === p.id && tick - m.tick <= 2)}
              event={recent?.kind}
              picked={person === p.id}
              select={(id) => {
                setZoom(false)
                select(id)
              }}
              moving={running && p.at === null}
              muted={hero && p.id !== person && !hero.friends.has(p.id)}
            />
          )
        })}
      </div>
      {!preview && (
        <button
          type="button"
          className="town-lens"
          aria-label={zoom ? msg('resetMap') : msg('zoomIn')}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? '−' : '＋'}
        </button>
      )}
      {intervene && !preview && (
        <button
          className="town-weather"
          data-site="rain"
          data-hint={focus === 'rain'}
          data-tip={msg('rain')}
          aria-label={msg('skyRain')}
          aria-pressed={rain}
          disabled={rain || tick === DAY}
          onClick={() => intervene('rain')}
        >
          <LuCloudRain />
        </button>
      )}
      {dim && <small className="town-side">{name}</small>}
    </section>
  )
}
