import { LuArrowLeft } from 'react-icons/lu'
import './BackControl.css'

// Keep the full action available to assistive technology even when the header
// only has room for the arrow. Use a real link for navigable destinations.
export default function BackControl({ as: Tag = 'button', label, name, className = '', ...props }) {
  const destination = label.replace(/^返回/, '')
  const action = name || '返回' + destination
  return (
    <Tag
      className={'back-control ' + className}
      type={Tag === 'button' ? 'button' : undefined}
      aria-label={action}
      title={action}
      {...props}
    >
      <LuArrowLeft aria-hidden />
      <span aria-hidden>{destination}</span>
    </Tag>
  )
}
