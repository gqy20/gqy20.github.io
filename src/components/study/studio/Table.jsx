import { msg } from '../../../i18n/terminal.js'
import { useEffect, useState } from 'react'
import { pockets } from './pool.js'

export const colors = ['#89f2d2', '#ffb482']
const enamel = ['#fff9de', '#f9bd37', '#6b9aff', '#fb7055']

export default function Table({
  table,
  plans,
  shots,
  selected,
  stage,
  onFinish,
  choose,
  paused,
  relay,
  seek,
}) {
  const [tick, setTick] = useState(0)
  const frames = shots[selected].frames
  const running = stage === 'moving'

  useEffect(() => {
    if (!running || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setTimeout(onFinish, 500)
      return () => clearTimeout(timer)
    }
    const start = performance.now() - tick * 10
    let frame
    function animate(time) {
      const next = Math.floor((time - start) / 10)
      if (next >= frames.length) onFinish()
      else {
        setTick(Math.max(0, next))
        frame = requestAnimationFrame(animate)
      }
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
    // Resume from the last painted frame when unpaused.
  }, [running, paused, frames, onFinish])

  const position = running ? tick : (seek ?? frames.length - 1)
  const current = stage === 'ready' ? table : frames[position] || frames[0]
  return (
    <svg
      className="st-table"
      viewBox="0 0 720 390"
      role="img"
      aria-label={msg('poolDiagram')}
    >
      <defs>
        <radialGradient id="baize" cx=".52" cy=".4" r=".72">
          <stop stopColor="#257669" />
          <stop offset="1" stopColor="#10473f" />
        </radialGradient>
        <pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0h1v1H0zM2 2h1v1H2z" fill="#ecffd7" opacity=".11" />
        </pattern>
        {enamel.map((c, i) => (
          <radialGradient key={c} id={'ball' + i} cx=".34" cy=".25" r=".8">
            <stop stopColor="#fff" stopOpacity=".94" />
            <stop offset=".33" stopColor={c} />
            <stop offset=".76" stopColor={c} />
            <stop offset="1" stopColor="#12231f" stopOpacity=".7" />
          </radialGradient>
        ))}
      </defs>
      <rect x="2" y="2" width="716" height="386" rx="34" fill="#172b2d" stroke="#a58b61" strokeWidth="3" />
      <rect x="8" y="8" width="704" height="374" rx="29" fill="none" stroke="#586051" />
      <rect x="28" y="26" width="664" height="338" rx="17" fill="#0c3835" stroke="#347968" strokeWidth="4" />
      <rect x="36" y="34" width="648" height="322" fill="url(#baize)" />
      <rect x="36" y="34" width="648" height="322" fill="url(#weave)" />
      <path d="M199 34V356M199 115a80 80 0 0 0 0 160" fill="none" stroke="#ebebc338" />
      <g fill="#cbb783">
        {[117, 198, 279, 441, 522, 603].map((x) => (
          <path key={x} d={'M' + x + ' 14l3 3-3 3-3-3z m0 356l3 3-3 3-3-3z'} />
        ))}
        {[115, 195, 275].map((y) => (
          <path key={y} d={'M16 ' + y + 'l3 3-3 3-3-3z m688 0l3 3-3 3-3-3z'} />
        ))}
      </g>
      {pockets.map(([x, y]) => (
        <circle key={x + '-' + y} cx={x} cy={y} r="21" fill="#071619" stroke="#958260" strokeWidth="3" />
      ))}
      {plans.map(
        ({ id, ghost, pocket }, i) =>
          ((stage === 'ready' && !relay) || selected === i) && (
            <g
              key={i}
              stroke={colors[i]}
              fill="none"
              opacity={stage !== 'ready' ? 0.42 : selected === i ? 1 : 0.68}
              strokeWidth="2.5"
              strokeDasharray="7 6"
            >
              <path d={'M' + table[0] + ' L' + ghost + ' L' + table[id] + ' L' + pocket} />
              <circle cx={ghost[0]} cy={ghost[1]} r="14" strokeDasharray="3 3" />
              <circle cx={pocket[0]} cy={pocket[1]} r="13" strokeDasharray="none" />
              {stage === 'ready' && (
                <path
                  d={'M' + table[0] + ' L' + ghost + ' L' + pocket}
                  stroke="transparent"
                  strokeWidth="32"
                  strokeDasharray="none"
                  cursor="pointer"
                  onClick={() => choose(i)}
                />
              )}
            </g>
          ),
      )}
      {stage !== 'ready' &&
        table.map((_, i) => (
          <polyline
            key={i}
            points={frames
              .slice(0, position + 1)
              .filter((f, j) => f[i] && (j % 3 === 0 || j === position))
              .map((f) => f[i])
              .join(' ')}
            fill="none"
            stroke={enamel[i]}
            strokeWidth="1.9"
            opacity=".7"
          />
        ))}
      {current.map(
        (p, i) =>
          p && (
            <g key={i} transform={'translate(' + p + ')'}>
              <ellipse cy="6" rx="15" ry="13" fill="#03151273" />
              <circle r="14" fill={'url(#ball' + i + ')'} />
              {i > 0 && (
                <>
                  <circle r="8" fill="#fffce9" />
                  <text y="4.5" fontSize="13" textAnchor="middle" fontWeight="bold" fill="#192734">
                    {i}
                  </text>
                </>
              )}
            </g>
          ),
      )}
    </svg>
  )
}
