import { msg } from '../../i18n/common.js'
import { LuHouse } from 'react-icons/lu'
import './BackControl.css'

// Keep the full action available to assistive technology even when the header
// only has room for the destination icon. Use a real link for navigable destinations.
export default function BackControl({
  as: Tag = 'button',
  label,
  name,
  className = '',
  icon: Icon = LuHouse,
  ...props
}) {
  const destination = label.replace(/^(返回|Back to )/, '')
  const action = name || (label === msg('backHome') ? label : msg('backTo', { destination }))
  return (
    <Tag
      className={'back-control ' + className}
      type={Tag === 'button' ? 'button' : undefined}
      aria-label={action}
      data-icon-tip="" data-tip={action}
      {...props}
    >
      <Icon aria-hidden />
      <span aria-hidden>{destination}</span>
    </Tag>
  )
}
