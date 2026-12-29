import { isEnglish } from '../../i18n/routes.js'
import { msg } from '../../i18n/town.js'
import MemoryMap from './MemoryMap.jsx'
import { LuNetwork, LuMap, LuHistory } from 'react-icons/lu'
import LabSide from './LabSide.jsx'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LuPlay, LuPause, LuColumns2, LuListMinus, LuRotateCcw } from 'react-icons/lu'
import { transmissions, DAY, interventions, places, worldAt, timeLabel } from './town.js'
import TownMap, { eventIcons as icons } from './TownMap.jsx'
import { simulate } from '../study/Experiment.jsx'
import { readStudy, remember } from '../study/ambience.js'

const speeds = [1, 2, 4]

export default function Town({ capture, active, inspect, select, record, paper, readPaper, back, scene }) {
  const trial = scene?.mask ? simulate('trumanworld', scene.mask) : null
  const [branch, setBranch] = useState(!!(scene?.resume || trial || scene?.event || scene?.events))
  const opening = scene?.resume?.tick ?? scene?.tick ?? 5
  const [drag, setDrag] = useState(null)
  const pointer = useRef(null)
  const [highlight, setHighlight] = useState(null)
  const [savedTick] = useState(() => readStudy('town-clock'))
  const [savedEvents] = useState(() => readStudy('town-events'))
  const [tick, setTick] = useState(() => {
    if (branch) return opening
    const n = savedTick
    return Number.isInteger(n) && n >= 0 && n <= DAY ? n : 5
  })
  const [events, setEvents] = useState(() => {
    if (scene?.resume) return scene.resume.events
    if (trial) return [{ kind: 'coffee', tick: opening, audience: trial.ids.map((n) => n - 1) }]
    if (scene?.event) return [{ kind: scene.event, tick: opening }]
    if (scene?.events) return scene.events
    const saved = savedEvents
    return Array.isArray(saved)
      ? saved.filter(
          (e) =>
            Number.isInteger(e?.tick) &&
            e.tick >= 0 &&
            e.tick < DAY &&
            Object.hasOwn(interventions, e.kind),
        )
      : []
  })
  const [playing, setPlaying] = useState(
    () =>
      !scene?.resume &&
      !trial &&
      scene?.resident == null &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [speed, setSpeed] = useState(0)
  const [compare, setCompare] = useState(!!scene?.resume?.compare)
  const [network, setNetwork] = useState(false)
  const running = active && playing && tick < DAY
  const world = useMemo(() => worldAt(tick, events), [tick, events])
  const original = useMemo(() => (compare ? worldAt(tick) : null), [compare, tick])
  const person = inspect == null ? null : world.people[inspect]
  const recent = events.filter((e) => e.tick <= tick).at(-1)
  const news = transmissions(world, recent)
  const rerouted = world.people.filter((p) => p.goal !== p.decision.planned)
  const informed = news.length
  useLayoutEffect(() => {
    if (!active || !capture) return
    capture.current = () => {
      setPlaying(false)
      return { tick, events, compare, mask:scene?.mask, text:timeLabel(tick) + " · " + (recent ? interventions[recent.kind].text : msg('townSchedule')) }
    }
    return () => { capture.current = null }
  }, [active, capture, tick, events, compare, scene, recent])
  const own = news.find((m) => m.to === inspect)
  function replay(e) {
    setNetwork(true)
    setCompare(false)
    setTick(e.tick)
    setPlaying(true)
  }
  function follow(id) {
    setPlaying(false)
    select(id)
  }

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      if (!document.hidden) setTick((n) => Math.min(n + 1, DAY))
    }, 940 / speeds[speed])
    return () => clearInterval(timer)
  }, [running, speed])
  useEffect(() => {
    if (!branch) remember('town-clock', tick)
  }, [tick, branch])
  useEffect(() => {
    if (!branch) remember('town-events', events)
  }, [events, branch])

  function intervene(kind) {
    if (tick === DAY || world.active.some((e) => e.kind === kind)) return
    const next = [
      ...events.filter((e) => e.tick <= tick && !(e.tick === tick && e.kind === kind)),
      { kind, tick },
    ]
    setEvents(next)
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    record(timeLabel(tick) + ' · ' + interventions[kind].text, { event: kind, tick })
  }

  function reset() {
    setPlaying(false)
    setTick(5)
    setEvents([])
    setNetwork(false)
    setCompare(false)
  }

  function dragStart(e, kind) {
    if (!e.isPrimary || e.button !== 0 || network) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointer.current = { kind, x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  function dragMove(e) {
    const p = pointer.current
    if (!p || e.pointerId !== p.id) return
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 7) return
    p.moved = true
    const node = document.elementFromPoint(e.clientX, e.clientY)
    p.valid =
      p.kind === 'rain'
        ? !!node?.closest('.town-view:last-child')
        : node?.closest('[data-site]')?.dataset.site === p.kind
    setDrag({ kind: p.kind, x: e.clientX, y: e.clientY, valid: p.valid })
  }
  function dragEnd(e) {
    const p = pointer.current
    if (!p || p.id !== e.pointerId) return
    if (p.moved && p.valid && e.type === 'pointerup') intervene(p.kind)
    p.id = null
    setDrag(null)
    setHighlight(null)
  }

  return (
    <div
      className="lab-workspace town-space"
      data-drag={!!drag}
      style={{ '--pace': 940 / speeds[speed] + 'ms' }}
    >
      {drag && (
        <span
          className="event-ghost"
          aria-hidden
          data-valid={drag.valid}
          style={{ left: drag.x, top: drag.y }}
        >
          {interventions[drag.kind].text}
        </span>
      )}
      <div className="lab-stage">
        <div className="town-status">
          <strong>{timeLabel(tick)}</strong>
          {recent && (
            <span>
              {interventions[recent.kind].text} · {informed}{msg('informed')}
            </span>
          )}
          <button
            className="network-mode"
            data-tip={network ? msg('backToMap') : msg('memoryNetwork')}
            aria-label={network ? msg('backToMap') : msg('memoryNetwork')}
            aria-pressed={network}
            onClick={() => {
              setNetwork(!network)
              setCompare(false)
            }}
          >
            {network ? <LuMap /> : <LuNetwork />}
          </button>
          <button
            aria-pressed={compare}
            onClick={() => {
              setCompare(!compare)
              setNetwork(false)
            }}
          >
            <LuColumns2 />
            {msg('compare')}
          </button>
        </div>
        {network ? (
          <MemoryMap people={world.people} news={news} event={recent} person={person} select={follow} />
        ) : (
          <div className={'town-panes' + (compare ? ' paired' : '')}>
            {compare && (
              <TownMap
                world={original}
                name={msg('originalMeetings') + original.meetings}
                dim
                tick={tick}
                person={inspect}
                running={running}
                select={follow}
              />
            )}
            <TownMap
              world={world}
              recent={recent}
              intervene={intervene}
              dragKind={drag?.kind || highlight}
              name={msg('withEventMeetings') + world.meetings}
              dim={compare}
              tick={tick}
              person={inspect}
              running={running}
              select={follow}
            />
          </div>
        )}
        <div className="sim-time">
          <button
            aria-label={running ? msg('pauseTime') : msg('advanceTime')}
            onClick={() => {
              if (tick === DAY) setTick(0)
              setPlaying(!running)
            }}
          >
            {running ? <LuPause /> : <LuPlay />}
          </button>
          <input
            aria-label={msg('rewindTheTownClock')}
            aria-valuetext={timeLabel(tick)}
            type="range"
            min={0}
            max={DAY}
            value={tick}
            onChange={(e) => {
              setPlaying(false)
              setTick(Number(e.target.value))
            }}
          />
          <button data-tip={msg('playbackSpeed')} onClick={() => setSpeed((speed + 1) % speeds.length)}>
            {speeds[speed]}×
          </button>
          <button aria-label={msg('resetTown')} data-tip={msg('resetTown')} onClick={reset}>
            <LuRotateCcw />
          </button>
        </div>
      </div>
      <LabSide back={back} detail={inspect != null} key={person?.id ?? 'town'}>
        {person ? (
          <>
            <small>{person.role}</small>
            <h2>{person.name}</h2>
            {recent && (
              <button
                className="source-event"
                onClick={() => {
                  if (own?.from != null) follow(own.from)
                  else replay(recent)
                }}
              >
                <LuHistory />
                {own
                  ? timeLabel(own.tick) +
                    ' · ' +
                    (own.from == null ? msg('heardFirsthand') : world.people[own.from].name + msg('toldMe'))
                  : msg('hasntHeard')}{' '}
                · {interventions[recent.kind].text}
              </button>
            )}
            <div className="decision-track">
              <small>
                {person.at == null ? msg('headingTo') : msg('stayingAt')} · {timeLabel(person.decision.tick)}{' '}
                {person.decision.reason}
              </small>
              <strong>
                {person.goal !== person.decision.planned && (
                  <>
                    <s>{places[person.decision.planned].name}</s> →{' '}
                  </>
                )}
                {places[person.goal].name}
              </strong>
              {original && <small>{msg('withoutChanges')} {places[original.people[person.id].goal].name}</small>}
            </div>
            <div className="decision-archive">
              <h4 className="lab-caption">{msg('decisions')} {person.decisions.length}</h4>
              {person.decisions
                .slice()
                .reverse()
                .map((d) => (
                  <button
                    key={d.tick}
                    onClick={() => {
                      setPlaying(false)
                      setTick(d.tick)
                    }}
                  >
                    <time>{timeLabel(d.tick)}</time>
                    {d.reason} → {places[d.goal].name}
                  </button>
                ))}
            </div>
            <h3>{msg('townConnections')} {person.friends.size}</h3>
            <div className="lab-tags">
              {[...person.friends].map((id) => (
                <button key={id} onClick={() => follow(id)}>
                  {world.people[id].name}
                </button>
              ))}
            </div>
            <h3>{msg('memories')}</h3>
            <Events
              entries={person.memory}
              seek={(n) => {
                setPlaying(false)
                setTick(n)
              }}
            />
            {!paper && (
              <button className="atlas-catalog" onClick={readPaper}>
                {msg('sharedMemoryAgentsensus')}
              </button>
            )}
          </>
        ) : (
          <>
            <small>
              {branch && trial
                ? trial.options.filter((_, i) => trial.enabled[i]).join(' + ') +
                  msg('initially') +
                  trial.count +
                  msg('residents')
                : msg('localSimulation10Residents')}
            </small>
            <h2>{paper ? msg('howNewsSpreads') : msg('changeTheDay')}</h2>
            {paper && <small>{paper.name} {msg('paperPrompt')}</small>}
            <div className="event-buttons">
              {Object.entries(interventions).map(([kind, event]) => {
                const Icon = icons[kind]
                const inPlay = world.active.some((item) => item.kind === kind)
                return (
                  <button
                    key={kind}
                    disabled={tick === DAY || inPlay}
                    onPointerEnter={() => setHighlight(kind)}
                    onPointerLeave={() => setHighlight(null)}
                    onFocus={() => setHighlight(kind)}
                    onBlur={() => setHighlight(null)}
                    onPointerDown={(e) => dragStart(e, kind)}
                    onPointerMove={dragMove}
                    onPointerUp={dragEnd}
                    onPointerCancel={dragEnd}
                    onLostPointerCapture={dragEnd}
                    onClick={(e) => {
                      if (!e.detail || !pointer.current?.moved) intervene(kind)
                      pointer.current = null
                      setHighlight(null)
                    }}
                  >
                    <Icon />
                    {event.text}
                  </button>
                )
              })}
            </div>
            {branch && (
              <button
                className="source-event"
                onClick={() => {
                  reset()
                  const n = savedTick
                  if (Number.isInteger(n) && n >= 0 && n <= DAY) setTick(n)
                  if (Array.isArray(savedEvents))
                    setEvents(
                      savedEvents.filter(
                        (e) => Number.isInteger(e?.tick) && Object.hasOwn(interventions, e.kind),
                      ),
                    )
                  setBranch(false)
                }}
              >
                {msg('exploreFreely')}
              </button>
            )}
            {recent && (
              <button className="source-event" onClick={() => replay(recent)}>
                <LuHistory />
                {msg('replayNews')} {interventions[recent.kind].text}
              </button>
            )}
            {network && news.length > 0 && (
              <div className="news-chain">
                {news.map(({ from, to, tick }) => (
                  <button
                    key={to}
                    onClick={() => {
                      setTick(tick)
                      follow(to)
                    }}
                  >
                    <time>{timeLabel(tick)}</time>
                    {world.people[from]?.name || msg('heardFirsthand')} → {world.people[to].name}
                  </button>
                ))}
              </div>
            )}
            {recent && !network && (
              <section className="route-changes" aria-label={msg('routeChanges')}>
                <small>
                  {rerouted.length ? rerouted.length + msg('changedDestination') : msg('everyoneIsFollowingTheOriginal')}
                </small>
                {rerouted.map((p) => (
                  <button key={p.id} onClick={() => follow(p.id)}>
                    <b style={{ color: p.color }}>{p.name}</b>
                    <span>
                      {places[p.decision.planned].name} → {places[p.goal].name}
                    </span>
                    <small>{p.decision.reason}</small>
                  </button>
                ))}
              </section>
            )}
            <div className="lab-numbers">
              <span>
                {msg('meetings')} <b>{world.meetings}</b> {!isEnglish && msg('times')}
              </span>
              <span>
                {msg('townConnectionsLabel')} <b>{world.relations}</b> {!isEnglish && msg('pairsUnit')}
              </span>
            </div>
            <div className="resident-list" aria-label={msg('selectAResident')}>
              {world.people.map((p) => (
                <button key={p.id} onClick={() => follow(p.id)}>
                  <i
                    style={{
                      background: p.color,
                      opacity: recent && p.known.get(recent.kind) !== recent.tick ? 0.16 : 1,
                    }}
                  />
                  {p.name}
                  {recent && p.known.get(recent.kind) === recent.tick && (
                    <span aria-label={msg('townInformed')}>✓</span>
                  )}
                </button>
              ))}
            </div>
            {compare && (
              <p>
                {msg('changeInMeetings')} {world.meetings > original.meetings ? '+' : ''}
                {world.meetings - original.meetings}
              </p>
            )}
            <h3>
              {msg('timeline')}
              {events.length > 0 && (
                <button
                  data-tip={msg('undoLastEvent')}
                  aria-label={msg('undoLastEvent')}
                  onClick={() => setEvents(events.slice(0, -1))}
                >
                  <LuListMinus />
                </button>
              )}
            </h3>
            <Events
              entries={world.log}
              seek={(n) => {
                setPlaying(false)
                setTick(n)
              }}
            />
            <div className="lab-context" aria-label={msg('simulationRules')} role="note">
              <p>
                {msg('simulationRulesDetail')}
              </p>
            </div>
          </>
        )}
      </LabSide>
    </div>
  )
}

function Events({ entries, seek }) {
  return (
    <ol className="town-log">
      {entries
        .slice()
        .reverse()
        .map((entry, i) => (
          <li key={i}>
            <button
              className="jump-tick"
              aria-label={msg('returnTo') + timeLabel(entry.tick) + ' ' + entry.text}
              onClick={() => seek(entry.tick)}
            >
              <time>{timeLabel(entry.tick)}</time>
            </button>
            {entry.text}
          </li>
        ))}
    </ol>
  )
}
