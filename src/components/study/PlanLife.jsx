import { locale } from '../../i18n/routes.js'
import { useEffect, useState } from 'react'
import { readStudy } from './ambience.js'
import { PixelCat } from './studio/BitCat.jsx'

function TinyClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const update = () => setNow(new Date())
    const timer = setInterval(update, 10000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return (
    <>
      <path fill="#14354a" d="M0 0h120v90H0z" />
      <circle cx="89" cy="22" r="10" fill="#ffdc9c" />
      <path fill="#508080" d="M0 52 24 41 49 55 70 45 96 51 120 40V90H0Z" />
      <path fill="#081b2f" d="M0 47 40 65 76 58 112 47 120 48V90H0Z" />
      <path d="M86 53V44a9 9 0 0 1 18 0v9Z" fill="#203646" />
      <path d="M89 48h3m3 0h3" stroke="#ffc578" strokeWidth="3" />
      <text x="8" y="36" fill="#fff1d7" fontFamily="Georgia,serif" fontSize="21">
        {now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })}
      </text>
      {[0, 1, 2, 3].map((i) => (
        <circle
          key={i}
          cx={43 + i * 11}
          cy="76"
          r="3.5"
          fill={['#96e5d1', '#8fb7ff', '#c6b8f9', '#ffbd80'][i]}
        />
      ))}
    </>
  )
}

// The tiny display uses the last scene's public state, never command history.
export function Monitor({ idle }) {
  const saved = readStudy('monitor')
  const app = idle ? 'stars' : saved?.app || 'desktop'
  return (
    <svg
      aria-hidden="true"
      className="plan-monitor"
      data-app={app}
      viewBox="0 0 120 90"
      preserveAspectRatio="none"
    >
      <path fill="#0d2130" d="M0 0h120v90H0z" />
      {app === 'stars' ? (
        Array.from({ length: 24 }, (_, i) => (
          <circle
            key={i}
            className="sleep-star"
            cx={(i * 29) % 118}
            cy={(i * i * 7) % 87}
            r={i % 4 === 0 ? 2 : 1}
            fill="#fae1ac"
            style={{ animationDelay: -(i * 0.37) + 's' }}
          />
        ))
      ) : app === 'terminal' ? (
        <g fill="#8deace">
          <path d="m14 23 13 12-13 12" stroke="#8deace" strokeWidth="5" fill="none" />
          <path className="tiny-caret" d="M36 44h16v5H36z" />
        </g>
      ) : app === 'pool' && Array.isArray(saved.balls) ? (
        <>
          <rect x="4" y="10" rx="6" width="112" height="68" fill="#237360" stroke="#e7ba78" strokeWidth="2" />
          {[10, 60, 110].map((x) => (
            <g key={x} fill="#07151f">
              <circle cx={x} cy="16" r="4" />
              <circle cx={x} cy="72" r="4" />
            </g>
          ))}
          {saved.balls.map(
            (p, i) =>
              p && (
                <circle
                  key={i}
                  cx={p[0] / 6}
                  cy={p[1] / 4.4}
                  r="4"
                  fill={['#fff', '#f8c145', '#8abcff', '#ff7967'][i]}
                />
              ),
          )}
        </>
      ) : app === 'wolf' ? (
        <>
          <circle cx="60" cy="45" r="31" fill="none" stroke="#87ddc2" strokeDasharray="3 4" />
          <path d="M62 32a13 13 0 1 0 11 16 11 11 0 0 1-11-16" fill="#ffe299" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx="60"
              cy="14"
              r="6"
              transform={'rotate(' + i * 72 + ' 60 45)'}
              fill={i < saved.count ? '#ffa765' : '#637798'}
            />
          ))}
        </>
      ) : (
        <TinyClock />
      )}
    </svg>
  )
}

export default function PlanLife() {
  return (
    <svg className="plan-life" viewBox="0 0 800 800" aria-hidden="true">
      <defs>
        <radialGradient id="plan-light">
          <stop stopColor="#ffcf69" stopOpacity=".84" />
          <stop offset="1" stopColor="#ffba49" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="plan-glass" x2="1" y2="1">
          <stop stopColor="var(--window-ink)" stopOpacity=".06" />
          <stop offset="1" stopColor="var(--window-ink)" stopOpacity=".52" />
        </linearGradient>
      </defs>
      <path fill="url(#plan-glass)" d="M74 199 353 91V362L73 453Z" />
      <g className="plan-night-lights" fill="#ffcc73">
        {[87, 125, 147, 178, 219, 246, 278, 325, 339].map((x, i) => (
          <rect key={x} x={x} y={Math.round(365 - x * 0.28 + (i % 2) * 7)} width="4" height="6" />
        ))}
      </g>
      <g className="plan-lamp">
        <ellipse cx="433" cy="423" rx="140" ry="127" fill="url(#plan-light)" />
        <ellipse cx="411" cy="350" rx="30" ry="7" fill="#ffda7a" transform="rotate(-14 411 350)" />
      </g>
      <g className="plan-cat">
        <path
          d="M226 475q-10 8-21 1"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="7"
          className="plan-tail"
        />
        <g className="plan-face">
          <path d="M189 400l1-20 10 7h13l9-7v20q-3 14-17 14t-16-14" fill="currentColor" />
          <g className="plan-eyes" fill="#ffca72">
            <ellipse cx="198" cy="399" rx="3" ry="4" />
            <ellipse cx="214" cy="399" rx="3" ry="4" />
          </g>
          <path stroke="var(--paper)" d="M204 405h4m-18-2-10-2m11 6h-10m39-4 10-2m-10 6h10" />
        </g>
      </g>
      <g className="plan-steam" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M629 477q-9-8 0-15t0-14" />
        <path d="M638 476q-7-7 0-13t0-13" />
      </g>
      <g className="plan-kettle" stroke="currentColor" strokeWidth="2.5" fill="var(--paper)">
        <path d="M626 447l8-10-9-18-30 8-1 23 22 5zM596 432q-23-8-15 10l13 2" />
        <path d="M591 427l11-10 14 1 9 1z" fill="var(--red)" />
        <path d="M632 439q6 9 3 40" stroke="var(--red)" fill="none" strokeDasharray="44" />
      </g>
      <g className="plan-leaves" fill="var(--leaf-ink)" stroke="currentColor" strokeWidth="1.5">
        <path d="M711 583q-8-46-48-50 35 11 48 50Z" />
        <path d="M715 585q0-68 28-85-17 28-28 85Z" />
        <path d="M716 591q20-55 48-47-28 5-48 47Z" />
      </g>
      <g className="plan-bitcat" transform="translate(548 326) scale(.76)">
        <PixelCat />
      </g>
    </svg>
  )
}
