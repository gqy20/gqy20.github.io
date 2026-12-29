import { msg } from '../../i18n/common.js'
import { isHomeDocument, localPath } from '../../i18n/routes.js'
import { PiGraphLight } from 'react-icons/pi'
import './HomeMark.css'

export default function HomeMark({ className = '', compact = false, onClick, home = false }) {
  return <a className={'home-mark ' + className} href={isHomeDocument() ? '#/' : localPath('/')}
    aria-label={home ? 'gqy20' : msg('backHome')} data-tip={compact ? msg('home') : undefined} onClick={onClick}>
    <PiGraphLight aria-hidden />
    {!compact && 'gqy20'}
  </a>
}
