import { useRef } from 'react'
import './SheetGrip.css'

export default function SheetGrip({ onDismiss, resize, label, toggle }) {
  const drag = useRef(null)
  const moved = useRef(false)
  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return
    const target = event.currentTarget.closest(resize ? 'aside' : 'dialog')
    event.currentTarget.setPointerCapture(event.pointerId)
    moved.current = false
    drag.current = {
      id: event.pointerId,
      start: event.clientY,
      target,
      motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
  }
  function track(event) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId) return
    const delta = event.clientY - gesture.start
    if (Math.abs(delta) > 6) moved.current = true
    if (!gesture.motion) return
    gesture.target.dataset.dragging = ''
    gesture.target.style.setProperty('--pull', (resize ? delta : Math.max(0, delta)) + 'px')
  }
  function finish(event) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId) return
    drag.current = null
    delete gesture.target.dataset.dragging
    const delta = event.clientY - gesture.start
    gesture.target.style.removeProperty('--pull')
    if (event.type !== 'pointerup') return
    if (resize) resize(delta)
    else if (delta >= 64) onDismiss()
  }
  const handlers = {
    onPointerDown: begin,
    onPointerMove: track,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  }
  return resize ? (
    <button
      className="sheet-grip"
      {...handlers}
      aria-label={label}
      data-tip={label}
      onClick={(e) => {
        if (!e.detail || !moved.current) toggle()
      }}
    />
  ) : (
    <div aria-hidden className="sheet-grip" {...handlers} />
  )
}
