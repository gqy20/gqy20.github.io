import { PiGraphLight } from 'react-icons/pi'
import './HomeMark.css'

export default function HomeMark({ className = '', compact = false, onClick, home = false }) {
  return <a className={'home-mark ' + className} href={window.location.pathname === '/' ? '#/' : '/'}
    aria-label={home ? 'gqy20' : '返回首页'} data-tip={compact ? '首页' : undefined} onClick={onClick}>
    <PiGraphLight aria-hidden />
    {!compact && 'gqy20'}
  </a>
}
