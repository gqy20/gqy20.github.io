import { msg } from '../../../i18n/study.js'
export function PixelCat({ speaking = false }) {
  return (
    <g fill="#efad79" shapeRendering="crispEdges">
      <path className="st-tail" d="M48 39h12V24h-5V13h9v6h5v18h-4v8H48z" />
      <path d="M6 34V12h5V6h6v5h5v4h11v-4h5V6h6v6h5v16h7v8h4v11H11v-6H6z" />
      <path fill="#ffe4bb" d="M11 31h10v-5h12v5h11v6H32v6h-9v-6H11zM14 44h10v5H14zM39 44h10v5H39z" />
      <path fill="#ae6843" d="M24 15h6v7h-6zM48 28h5v7h-5zM8 23h4v6H8z" />
      <path fill="#0e2528" d="M24 30h6v4h-6z" />
      <path
        className="st-eyes"
        fill="#0e2528"
        d={speaking ? 'M14 24h7v3h-7zM34 24h7v3h-7z' : 'M15 21h5v7h-5zM35 21h5v7h-5z'}
      />
    </g>
  )
}

export default function BitCat({ speaking, pet, tip, busy }) {
  return (
    <div className={'st-cat' + (busy ? ' busy' : '')}>
      <button aria-label={msg('petBitcat')} data-tip={msg('petBitcat')} onClick={pet} aria-pressed={speaking}>
        <svg viewBox="0 0 72 54" aria-hidden="true">
          <PixelCat speaking={speaking} />
        </svg>
      </button>
      <span role="status">{speaking ? tip : busy ? msg('imWatching') : 'BitCat'}</span>
    </div>
  )
}
