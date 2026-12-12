import MemoryMap from './MemoryMap.jsx'
import { LuNetwork, LuMap, LuHistory } from 'react-icons/lu'
import LabSide from './LabSide.jsx'
import { useEffect, useMemo, useState } from 'react'
import {
  LuCloudRain,
  LuCoffee,
  LuLibrary,
  LuPlay,
  LuPause,
  LuColumns2,
  LuUndo2,
  LuMusic,
  LuRotateCcw,
} from 'react-icons/lu'
import { transmissions, DAY, interventions, places, worldAt, timeLabel } from './town.js'
import TownMap from './TownMap.jsx'
import { readStudy, remember } from '../study/ambience.js'

const icons = { closed: LuLibrary, coffee: LuCoffee, rain: LuCloudRain, music: LuMusic }
const speeds = [1, 2, 4]

export default function Town({ active, inspect, select, record, paper, readPaper, back }) {
  const [tick, setTick] = useState(() => {
    const n = readStudy('town-clock')
    return Number.isInteger(n) && n >= 0 && n <= DAY ? n : 5
  })
  const [events, setEvents] = useState(() => {
    const saved = readStudy('town-events')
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
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [speed, setSpeed] = useState(0)
  const [compare, setCompare] = useState(false)
  const [network, setNetwork] = useState(false)
  const running = active && playing && tick < DAY
  const world = useMemo(() => worldAt(tick, events), [tick, events])
  const original = useMemo(() => (compare ? worldAt(tick) : null), [compare, tick])
  const person = inspect == null ? null : world.people[inspect]
  const recent = events.filter((e) => e.tick <= tick).at(-1)
  const news = transmissions(world, recent)
  const informed = news.length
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
    remember('town-clock', tick)
  }, [tick])
  useEffect(() => {
    remember('town-events', events)
  }, [events])

  function intervene(kind) {
    const next = [
      ...events.filter((e) => e.tick <= tick && !(e.tick === tick && e.kind === kind)),
      { kind, tick },
    ]
    setEvents(next)
    setPlaying(true)
    record(timeLabel(tick) + ' · ' + interventions[kind].text)
  }

  function reset() {
    setPlaying(false)
    setTick(5)
    setEvents([])
    setNetwork(false)
    setCompare(false)
  }

  return (
    <div className="lab-workspace town-space" style={{ '--pace': 940 / speeds[speed] + 'ms' }}>
      <div className="lab-stage">
        <div className="town-status">
          <strong>{timeLabel(tick)}</strong>
          {recent && (
            <span>
              {interventions[recent.kind].text} · {informed}/10 人知晓
            </span>
          )}
          <button
            className="network-mode"
            title={network ? '回到地图' : '记忆网络'}
            aria-label={network ? '回到地图' : '记忆网络'}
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
            对照
          </button>
        </div>
        {network ? (
          <MemoryMap people={world.people} news={news} event={recent} person={person} select={follow} />
        ) : (
          <div className={'town-panes' + (compare ? ' paired' : '')}>
            {compare && (
              <TownMap
                world={original}
                name={'原线 · 相遇 ' + original.meetings}
                dim
                tick={tick}
                person={inspect}
                running={running}
                select={follow}
              />
            )}
            <TownMap
              world={world}
              name={'干预线 · 相遇 ' + world.meetings}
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
            aria-label={running ? '暂停时间' : '推进时间'}
            onClick={() => {
              if (tick === DAY) setTick(0)
              setPlaying(!running)
            }}
          >
            {running ? <LuPause /> : <LuPlay />}
          </button>
          <input
            aria-label="回溯小镇时间"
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
          <button title="播放速度" onClick={() => setSpeed((speed + 1) % speeds.length)}>
            {speeds[speed]}×
          </button>
          <button aria-label="重置小镇" title="重置小镇" onClick={reset}>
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
                    (own.from == null ? '直接得知' : world.people[own.from].name + ' 告诉我')
                  : '尚未得知'}{' '}
                · {interventions[recent.kind].text}
              </button>
            )}
            <p>
              {person.at == null ? '正前往' : '正在'}
              {places[person.goal].name}
            </p>
            {original && (
              <p>
                原线 · {places[original.people[person.id].goal].name}　干预线 ·{' '}
                {places[person.goal].name}
              </p>
            )}
            <h3>相识 · {person.friends.size}</h3>
            <div className="lab-tags">
              {[...person.friends].map((id) => (
                <button key={id} onClick={() => follow(id)}>
                  {world.people[id].name}
                </button>
              ))}
            </div>
            <h3>记忆</h3>
            <Events entries={person.memory} />
            {!paper && (
              <button className="atlas-catalog" onClick={readPaper}>
                共享记忆 · Agentsensus ↗
              </button>
            )}
          </>
        ) : (
          <>
            <small>本地规则模拟 · 10 位居民</small>
            <h2>{paper ? '消息如何传开' : '改变这一天'}</h2>
            {paper && <small>{paper.name} · 选一件事，再查看居民记忆</small>}
            <div className="event-buttons">
              {Object.entries(interventions).map(([kind, event]) => {
                const Icon = icons[kind]
                const inPlay = world.active.some((item) => item.kind === kind)
                return (
                  <button key={kind} disabled={tick === DAY || inPlay} onClick={() => intervene(kind)}>
                    <Icon />
                    {event.text}
                  </button>
                )
              })}
            </div>
            {recent && (
              <button className="source-event" onClick={() => replay(recent)}>
                <LuHistory />
                回放传播 · {interventions[recent.kind].text}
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
                    {world.people[from]?.name || '直接得知'} → {world.people[to].name}
                  </button>
                ))}
              </div>
            )}
            <div className="lab-numbers">
              <span>
                相遇 <b>{world.meetings}</b> 次
              </span>
              <span>
                结识 <b>{world.relations}</b> 对
              </span>
            </div>
            <div className="resident-list" aria-label="选择居民">
              {world.people.map((p) => (
                <button key={p.id} onClick={() => follow(p.id)}>
                  <i
                    style={{
                      background: p.color,
                      opacity: paper && recent && p.known.get(recent.kind) !== recent.tick ? 0.16 : 1,
                    }}
                  />
                  {p.name}
                  {paper && recent && p.known.get(recent.kind) === recent.tick && (
                    <span aria-label="已知晓">✓</span>
                  )}
                </button>
              ))}
            </div>
            {compare && (
              <p>
                相遇次数变化 {world.meetings > original.meetings ? '+' : ''}
                {world.meetings - original.meetings}
              </p>
            )}
            <h3>
              时间线
              {events.length > 0 && (
                <button
                  title="撤销上次事件"
                  aria-label="撤销上次事件"
                  onClick={() => setEvents(events.slice(0, -1))}
                >
                  <LuUndo2 />
                </button>
              )}
            </h3>
            <Events entries={world.log} />
            <details>
              <summary>模拟规则</summary>
              <p>
                每格五分钟。消息沿邻里与相遇关系传播，居民按工作、休息与天气调整路线。两条时间线起点相同，回溯后添加事件会替换后续干预。
              </p>
            </details>
          </>
        )}
      </LabSide>
    </div>
  )
}

function Events({ entries }) {
  return (
    <ol className="town-log">
      {entries
        .slice()
        .reverse()
        .map((entry, i) => (
          <li key={i}>
            <time>{timeLabel(entry.tick)}</time>
            {entry.text}
          </li>
        ))}
    </ol>
  )
}
