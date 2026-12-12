import { useState } from 'react'
import SheetGrip from '../study/SheetGrip.jsx'

// The handle owns the gesture. Lists, diagrams and text keep native scrolling.
export default function LabSide({ children, back, detail }) {
  const [level, setLevel] = useState(1)
  const names = ['展开面板', '展开完整面板', '收起面板']
  function settle(distance) {
    if (distance > 145 || (level === 0 && distance > 48)) return back()
    if (Math.abs(distance) > 34) setLevel(Math.max(0, Math.min(2, level - Math.sign(distance))))
  }
  return (
    <aside className="lab-side" data-level={level} data-detail={!!detail}>
      <SheetGrip resize={settle} label={names[level]} toggle={() => setLevel((level + 1) % 3)} />
      <div className="lab-body">{children}</div>
    </aside>
  )
}
