import { msg } from '../../i18n/portfolio.js'
import { useState } from 'react'
import { integration } from '../../data/gameEvidence.js'

const views = {
  truman: [msg('truman'), 2, msg('trumanNotes')],
  emma: ['Emma', 1, msg('emmaNotes')],
  observer: [msg('observer'), 0, msg('observerNotes')],
  director: [msg('director'), 0, msg('directorNotes')],
}

// Counts are snapshots taken at distinct checkpoints in the INT-019 run.
export default function Notebook() {
  const [role, select] = useState('truman')
  const [, count, intro] = views[role]
  return (
    <section className="folio-chapter notebook-layout" id="notebook" tabIndex={-1}>
      <div>
        <h2>{msg('notebookTitle')}</h2>
        <p>{msg('notebookIntro')}</p>
        <a className="work-link" href={integration + '#可玩小镇-int-019'}>
          {msg('checkTheInvestigationLog')}
        </a>
      </div>
      <div>
        <div className="folio-switch" role="group" aria-label={msg('playerRole')}>
          {Object.keys(views).map((name) => (
            <button key={name} aria-pressed={name === role} onClick={() => select(name)}>
              {views[name][0]}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="folio-notebook">
          <b>{count} {msg('notes', { count })}</b>　{intro}
        </div>
      </div>
    </section>
  )
}
