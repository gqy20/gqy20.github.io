import { useState } from 'react'
import { LuEye, LuClapperboard, LuPlay, LuNotebookPen, LuMessageCircle, LuMapPin, LuShare2 } from 'react-icons/lu'
import { msg } from '../../i18n/portfolio.js'
import { demos, clock } from '../../data/gameEvidence.js'

// Snapshots at the investigation checkpoints. Only Truman's two notes have
// corresponding footage. Emma receives the first observation secondhand.
const views = [
  { name: msg('truman'), notes: [
    [LuMapPin, msg('witness'), msg('witnessText'), demos.town.chapters[2][0]],
    [LuMessageCircle, msg('neighbor'), msg('neighborText'), demos.town.chapters[3][0]],
  ] },
  { name: 'Emma', notes: [[LuShare2, msg('sharedBy'), msg('sharedText')]] },
  { name: msg('observer'), notes: [], Icon: LuEye, empty: msg('observerNotes') },
  { name: msg('director'), notes: [], Icon: LuClapperboard, empty: msg('directorNotes') },
]

export default function Notebook({ watch }) {
  const [view, select] = useState(views[0])
  const { notes, Icon, empty } = view
  return (
    <section className="notebook-layout" id="notebook" tabIndex={-1}>
      <div className="case-intro">
        <span className="town-kicker">{msg('theApartmentBlackout')}</span>
        <h2>{msg('notebookTitle')}</h2>
        <button className="case-play" aria-label={msg('playTownVideo')} aria-haspopup="dialog" onClick={() => watch()}>
          <img src="/portfolio/town.jpg" alt="" loading="lazy" />
          <span><LuPlay fill="currentColor" /> {msg('ue5Gameplay')} · {clock(demos.town.duration)}</span>
        </button>
      </div>
      <div className="notebook-desk">
        <div className="folio-switch" role="group" aria-label={msg('playerRole')}>
          {views.map(v => <button key={v.name} aria-pressed={view === v} onClick={() => select(v)}>{v.name}</button>)}
        </div>
        <div className="folio-notebook" aria-live="polite">
          <div className="notebook-byline"><LuNotebookPen />{view.name}<small>{notes.length} {msg('notes', {count: notes.length})}</small></div>
          {notes.map(([Symbol, label, text, at]) => {
            const content = <><Symbol aria-hidden /><span><b>{label}</b>{text}</span></>
            return at == null ? <div className="case-note" key={label}>{content}</div> :
              <button className="case-note" key={label} onClick={() => watch(at)} aria-haspopup="dialog">
                {content}<time><LuPlay fill="currentColor" />{clock(at)}</time>
              </button>
          })}
          {empty && <p className="empty-notes"><Icon /> {empty}</p>}
        </div>
      </div>
    </section>
  )
}
