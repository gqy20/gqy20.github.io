import { msg } from '../../i18n/town.js'
import { timeLabel, interventions } from './town.js'

export default function MemoryMap({ people, news, event, person, select }) {
  const positions = people.map((_, i) => {
    const a = (2 * Math.PI * i) / people.length
    return [50 + 39 * Math.sin(a), 50 - 37 * Math.cos(a)]
  })
  const connections = event
    ? news
    : people.flatMap((p) =>
        [...p.friends].filter((id) => id < p.id).map((id) => ({ from: id, to: p.id })),
      )
  return (
    <div className="memory-stage">
      <div className="memory-map">
        <svg width="100%" height="100%" aria-hidden>
          <ellipse
            cx="50%"
            cy="50%"
            rx="39%"
            ry="37%"
            stroke="#9eb7ca40"
            strokeDasharray="2 7"
            fill="none"
          />
          {connections.map(({ from, to }) => {
            const [x, y] = positions[from] || [50, 50]
            const [u, v] = positions[to]
            return (
              <line
                key={from + '-' + to}
                className={event ? 'signal' : ''}
                x1={x + '%'}
                y1={y + '%'}
                x2={u + '%'}
                y2={v + '%'}
                opacity={person && from !== person.id && to !== person.id ? 0.18 : 1}
              />
            )
          })}
        </svg>
        <div className="memory-center">
          {event ? interventions[event.kind].text : msg('connections')}
          <b>{event ? news.length + ' / ' + people.length : connections.length + msg('pairs', { count: connections.length })}</b>
        </div>
        {people.map((p) => {
          const link = news.find((item) => item.to === p.id)
          return (
            <button
              key={p.id}
              data-known={!!link || !event}
              aria-pressed={p === person}
              style={{
                left: positions[p.id][0] + '%',
                top: positions[p.id][1] + '%',
                '--resident': p.color,
              }}
              onClick={() => select(p.id)}
            >
              {p.name}
              <small>{!event ? p.friends.size + msg('residents', { count: p.friends.size }) : link ? timeLabel(link.tick) : msg('unaware')}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
