import { useId } from 'react'
import { msg } from '../../../i18n/terminal.js'

const towers = [14, 22, 17, 38, 26, 32, 62, 42, 29, 45, 24, 31, 37, 22, 46, 67, 41, 34, 29, 18]
const palette = {
  day: ['#134458', '#6fbcad', '#fff8c0'],
  noon: ['#174768', '#f2ac73', '#ffe2a4'],
  dusk: ['#493777', '#ff855b', '#ffda94'],
  night: ['#111d45', '#386687', '#ceeaff'],
}

// A small scene in the shell. No wall clock or animation timers while typing.
export default function StudyWindow({ scene, wake }) {
  const id = useId()
  const [top, bottom, sun] = palette[scene]
  return (
    <button className="q-window" type="button" onClick={wake} aria-label={msg('qTapCat')}>
      <svg viewBox="0 0 344 154" aria-hidden="true">
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor={top} />
            <stop offset="1" stopColor={bottom} />
          </linearGradient>
        </defs>
        <g shapeRendering="crispEdges">
          <path d="M48 129V10H296V129Z" fill="#34505c" />
          <path d="M51 129V13H293V129Z" fill="#0a1b27" />
          <path d="M56 125V18H288V125Z" fill={`url(#${id})`} />
          <circle cx="220" cy="58" r="27" fill={sun} opacity=".1" />
          <circle cx="220" cy="58" r="20" fill={sun} opacity=".19" />
          <circle cx="220" cy="58" r="15" fill={sun} />
          {scene === 'night' && <circle cx="214" cy="52" r="13" fill="#203962" />}
          {Array.from({ length: 27 }, (_, i) => (
            <rect
              key={i}
              x={60 + ((i * 179) % 221)}
              y={22 + ((i * i) % 43)}
              width={i % 3 ? 1 : 2}
              height="1.5"
              fill={sun}
              opacity=".7"
            />
          ))}
          <path
            fill={sun}
            opacity=".4"
            d="M69 57h11v-3h12v-2h10v3h8v2h14v2H69zM188 66h17v-2h19v2h11v2h-47zM237 41h8v-3h13v-2h6v3h8v2h9v1h-44z"
          />
          <path
            fill="#264655"
            opacity=".64"
            d="M56 82l43-24 37 24 16-10 21 13 21-12 17 8 50-26 27 15v55H56Z"
          />
          <g transform="translate(56 125) scale(1.16 1)">
            {towers.map((height, i) => (
              <g key={i} transform={`translate(${i * 10} ${-height})`}>
                <rect width="10" height={height} fill={['#132c3c', '#0d2234', '#1c3946'][i % 3]} />
                {height > 55 && <path stroke="#142f43" d="M2 0v-5h5v5M5 -4v-10" />}
                {Array.from({ length: Math.floor(height / 5) }, (_, j) => (
                  <rect
                    key={j}
                    x={1 + ((i * 17 + j * 31) % 6)}
                    y={j * 5 + 2}
                    width="2"
                    height="2"
                    fill={(j + i) % 3 ? '#ffcb89' : '#73a4b2'}
                    opacity={(i + j) % 5 ? 0.72 : 0.1}
                  />
                ))}
              </g>
            ))}
          </g>
          <path fill="#091823" d="M125 18h7v107h-7zm128 0h6v107h-6zM56 34h232v5H56z" />
          <path stroke="#45626a" d="M132 39v86m127-86v86M57 39h231" />
          <path fill="#142b38" d="M17 128h307v8H17zM34 136h272v5H34z" />
          <path stroke="#68817c" strokeWidth="2" d="M12 128h317" />
          <path fill="#c48b5d" d="M33 119h61v8H33zM46 100h45v8H46z" />
          <path fill="#427575" d="M39 109h63v9H39z" />
          <path stroke="#f6cd92" strokeWidth="3" d="M44 113h51M53 104h35M38 123h47" />
          <path fill="#d39b65" d="M250 106h23v18h-3v3h-17v-3h-3Z" />
          <path stroke="#ffd394" strokeWidth="3" fill="none" d="M250 106h23m1 4h6v9h-6" />
          <path
            className="q-steam"
            fill="none"
            stroke="#ffdda5"
            strokeWidth="1.6"
            d="M258 100q5-5 0-10t1-10M265 98q5-4 0-8t1-9"
          />
        </g>
        <g
          fontFamily="var(--dt-font-code),monospace"
          fontSize="21"
          fontWeight="600"
          textAnchor="middle"
          fill="#ffda96"
          stroke="#091823"
          strokeWidth="5"
          paintOrder="stroke"
        >
          <text x="168" y="81">
            {'/\\_/\\'}
          </text>
          <text className="q-cat-eyes" x="168" y="102">
            {'( o.o )'}
          </text>
          <text className="q-cat-sleep" x="168" y="102">
            {'( -.- )'}
          </text>
          <text x="168" y="123">
            {'> ^ <'}
          </text>
        </g>
      </svg>
    </button>
  )
}
