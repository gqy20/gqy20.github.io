import { useRef } from 'react'
import './SheetGrip.css'

// Only the paper's top edge handles a drag. Scrolling, links and text selection
// inside the body of the sheet remain native.
export default function SheetGrip({ onDismiss }) {
  const drag = useRef(null)

  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return
    const dialog = event.currentTarget.closest('dialog')
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId, start: event.clientY, dialog,
      motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
  }
  function track(event) {
    const gesture = drag.current
    if (!gesture?.motion || gesture.id !== event.pointerId) return
    gesture.dialog.dataset.dragging = ''
    gesture.dialog.style.setProperty('--pull', Math.max(0, event.clientY - gesture.start) + 'px')
  }
  function finish(event) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId) return
    drag.current = null
    delete gesture.dialog.dataset.dragging
    if (event.type === 'pointerup' && event.clientY - gesture.start >= 64) {
      if (gesture.motion) gesture.dialog.dataset.released = ''
      onDismiss()
    } else gesture.dialog.style.removeProperty('--pull')
  }

  return <div aria-hidden className="sheet-grip" onPointerDown={begin} onPointerMove={track}
    onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} />
}
