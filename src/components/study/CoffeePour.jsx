import { msg } from '../../i18n/study.js'
import { useEffect, useState } from 'react'
import { LuBookOpen } from 'react-icons/lu'
import './CoffeePour.css'

export function useCoffee() {
  const [phase, setPhase] = useState('empty')
  const pour = () => setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ready' : 'pouring')
  useEffect(() => {
    if (phase !== 'pouring') return
    const timer = setTimeout(() => setPhase('ready'), 2050)
    return () => clearTimeout(timer)
  }, [phase])
  return { phase, pour, dismiss: () => setPhase('empty') }
}

// The tip of the spout (112,31) is the pivot. The cup rim is at (117,116).
export function CoffeePour() {
  return <svg className="coffee-pour" viewBox="0 0 148 128" aria-hidden="true">
    <path className="pour-stream" d="M112 31Q117 36 117 55V116"
      stroke="#ffbc66" strokeWidth="5" fill="none" pathLength="100" />
    <path className="pour-stream" d="M112 31Q117 36 117 55V116"
      stroke="#803816" strokeWidth="3" fill="none" pathLength="100" />
    <g className="pour-pot" shapeRendering="crispEdges">
      <path fill="#251c2b" fillRule="evenodd" d="M35 24H10V28H5V54H9V61H16V66H27V54H19V50H15V35H35Z" />
      <path fill="#bb6950" d="M10 27H31V30H10ZM8 31H11V48H8Z" />
      <path fill="#2a1a2a" d="M26 19H77V24H96V27H112V33H104V38H98V43H93V53H88V62H80V85H74V89H24V84H20V69H23V55H27Z" />
      <path fill="#ffdc92" d="M74 27H93V30H106V33H99V37H94V42H89V51H83V58H73Z" />
      <path fill="#a35426" d="M79 32H97V35H92V40H87V47H81Z" />
      <path fill="#ac5227" d="M31 23H74V36H77V67H79V82H73V85H27V82H24V69H27V54H31Z" />
      <path fill="#ee9550" d="M38 24H66V42H69V66H72V81H30V66H33V44H38Z" />
      <path fill="#ffe1a2" d="M42 25H55V46H58V66H62V79H36V62H39V44H42Z" />
      <path fill="#fff0c4" d="M44 27H49V46H46V64H41V47H44Z" />
      <path fill="#813926" d="M26 73H77V77H26ZM30 32H74V35H30Z" />
      <path fill="#2d2230" d="M23 18H29V13H41V5H45V2H58V5H62V13H74V17H80V25H23Z" />
      <path fill="#bf6529" d="M27 19H34V16H69V19H76V22H27Z" />
      <path fill="#ffe0a1" d="M34 16H58V20H34ZM45 5H55V8H45Z" />
    </g>
    <g className="pour-splash" fill="#ffe4ac" shapeRendering="crispEdges">
      <path d="M107 109h3v4h-3zM123 103h3v4h-3zM109 115h13v2h-13z" />
    </g>
  </svg>
}

export function CoffeeNote({ read }) {
  return <div className="coffee-note">
    <button onClick={read}><LuBookOpen aria-hidden />{msg('surpriseMe')}</button>
  </div>
}
