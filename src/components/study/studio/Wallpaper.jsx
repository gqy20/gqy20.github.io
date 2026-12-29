import { locale } from '../../../i18n/routes.js'
import { useEffect, useState } from 'react'

// A fixed sky, so background tasks and clock ticks never move the stars.
function noise(i) {
  const n = Math.sin(i * 791.17 + 73) * 4937
  return n - Math.floor(n)
}
const stars = Array.from({ length: 185 }, (_, i) => {
  const x = noise(i) * 1600
  const y = noise(i + 400) * 590
  return (
    <circle
      key={i}
      cx={x}
      cy={y}
      r={0.45 + noise(i + 90) ** 4 * 1.65}
      opacity={0.2 + noise(i + 120) * 0.75}
    />
  )
})

function ridge(y, scale, seed) {
  let path = 'M-20 1000'
  for (let x = -20; x <= 1620; x += 5) {
    const height =
      Math.sin(x / 180 + seed) * 0.7 +
      Math.sin(x / 79 + seed) * 0.32 +
      Math.sin(x / 25 + seed) * 0.11 +
      noise(x + seed) * 0.07
    path += ' L' + x + ' ' + Math.round(y + scale * height)
  }
  return path + ' V1000Z'
}

const landscape = (
  <svg
    className="st-landscape"
    viewBox="0 0 1600 960"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="dusk" x2="0" y2="1">
        <stop stopColor="#071529" />
        <stop offset=".33" stopColor="#164159" />
        <stop offset=".55" stopColor="#538884" />
        <stop offset=".67" stopColor="#edac78" />
        <stop offset=".8" stopColor="#593944" />
      </linearGradient>
      <radialGradient id="moon-haze">
        <stop stopColor="#ffe8b6" stopOpacity=".32" />
        <stop offset="1" stopColor="#ffe8b6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="cupola">
        <stop stopColor="#658780" />
        <stop offset=".36" stopColor="#254450" />
        <stop offset="1" stopColor="#102333" />
      </linearGradient>
      <path id="fir" d="M0 0l-7 22 4-1-9 18 6-2-12 22 8-3-11 19h42L10 56l8 3L6 37l6 2-9-18 4 1Z" />
    </defs>
    <path fill="url(#dusk)" d="M0 0h1600v960H0z" />
    <g fill="#ffefcf">{stars}</g>
    <g className="st-meteor" stroke="#ffefcf" strokeLinecap="round">
      <path d="M900 108l-94 42" opacity=".48" />
      <path d="M826 141l-20 9" strokeWidth="2" />
    </g>
    <circle cx="1050" cy="265" r="248" fill="url(#moon-haze)" />
    <circle cx="1050" cy="265" r="60" fill="#ffe6b2" />
    <g fill="none" stroke="#fce9b5" opacity=".27">
      <ellipse cx="1050" cy="265" rx="174" ry="44" transform="rotate(-21 1050 265)" />
      <circle cx="1050" cy="265" r="96" strokeDasharray="1 8" />
    </g>
    <path d={ridge(591, 105, 1)} fill="#3c6066" />
    <path d={ridge(656, 101, 9)} fill="#264454" />
    <path d={ridge(738, 74, 33)} fill="#152d40" />
    <path d="M0 769Q300 802 570 770T997 683Q1120 638 1240 644T1600 543V960H0Z" fill="#0e2331" />
    <g transform="translate(1110 627)">
      <path d="M-124 46V-13L-72-44 -22-16V46Z" fill="#0d202b" />
      <path d="M-136-8L-75-49 -32-23" stroke="#27414a" strokeWidth="9" fill="none" />
      <path d="M-54-63H59V40H-54Z" fill="#122834" />
      <path d="M-64-64a66 66 0 0 1 132 0Z" fill="url(#cupola)" stroke="#182e3a" strokeWidth="3" />
      <path d="M-35-64Q-32-120 0-130M49-64Q44-115 6-130" fill="none" stroke="#142d39" strokeWidth="3" />
      <path d="M-50-110l-47-36-11 15 49 36Z" fill="#0e202d" />
      <path d="M-112-130l17-21" stroke="#0d1d2a" strokeWidth="8" />
      <path d="M-69-63H74" stroke="#0b1b2a" strokeWidth="10" />
      <path d="M-50-53H59" stroke="#4d6464" strokeWidth="2" />
      <g fill="#ffc578">
        {[-105, -91, -77, -38, -22, 16, 32].map((x) => (
          <rect key={x} x={x} y="-10" width="9" height="18" />
        ))}
      </g>
      <circle cy="0" r="100" fill="url(#moon-haze)" opacity=".45" />
    </g>
    <path d="M0 660Q340 834 639 805Q860 749 970 684Q1170 629 1265 658L1600 560V960H0Z" fill="#091a28" />
    <g fill="#071725">
      {Array.from({ length: 112 }, (_, i) => {
        const x = i * 15
        const y = 805 - Math.max(0, x - 640) * 0.27 - Math.max(0, 640 - x) * 0.27
        const size = 0.3 + noise(i + 41) * (x > 1200 || x < 480 ? 2.5 : 0.65)
        return x < 965 || x > 1210 ? (
          <use
            key={i}
            href="#fir"
            transform={'translate(' + x + ' ' + (y - 64 * size) + ') scale(' + size + ')'}
          />
        ) : null
      })}
    </g>
    <path d="M0 632Q444 845 740 804T1600 532V960H0Z" fill="#071725" />
  </svg>
)

export default function Wallpaper() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="st-wall">
      {landscape}
      <div className="st-clock">
        <time>{now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
        <span>{now.toLocaleDateString(locale, { month: 'long', day: 'numeric', weekday: 'long' })}</span>
      </div>
    </div>
  )
}
