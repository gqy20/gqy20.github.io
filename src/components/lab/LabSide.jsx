import { msg } from '../../i18n/lab.js'
import { useLayoutEffect, useRef, useState } from 'react'
import SheetGrip from '../study/SheetGrip.jsx'

// The handle owns the gesture. Lists, diagrams and text keep native scrolling.
export default function LabSide({ children, back, detail, scrollKey }) {
  const [level, setLevel] = useState(1)
  const body = useRef(null)
  useLayoutEffect(() => {
    if (scrollKey == null) return
    // On narrow screens the body scrolls inside the draggable sheet.
    body.current.scrollTop = 0
    body.current.parentElement.scrollTop = 0
  }, [scrollKey])
  const names = [msg('expandPanel'), msg('openFullPanel'), msg('collapsePanel')]
  function settle(distance) {
    if (distance > 145 || (level === 0 && distance > 48)) return back()
    if (Math.abs(distance) > 34) setLevel(Math.max(0, Math.min(2, level - Math.sign(distance))))
  }
  return (
    <aside className="lab-side" data-level={level} data-detail={!!detail}>
      <SheetGrip resize={settle} label={names[level]} toggle={() => setLevel((level + 1) % 3)} />
      <div ref={body} className="lab-body">{children}</div>
    </aside>
  )
}
