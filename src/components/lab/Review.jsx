import { decisionLabel } from './decisions.js'
import { msg } from '../../i18n/lab.js'
import { Export } from './Workbench.jsx'
import { useState } from 'react'
import { lastVisit } from '../study/visits.js'
import LabSide from './LabSide.jsx'
import { LuCheck, LuFileSearch, LuNetwork, LuUsersRound } from 'react-icons/lu'

export default function Review({
  items,
  decisions,
  update,
  select,
  inspect,
  browse,
  discussion,
  mode,
  setMode,
  record,
  back,
}) {
  const [dragging, drag] = useState(null)
  const [zone, over] = useState(null)
  const [excerpt, setExcerpt] = useState(null)
  let notes = {}
  try {
    notes = JSON.parse(lastVisit('atlas')) || {}
  } catch {
    /* Ignore unreadable notes. */
  }
  const chosen = items.find((p) => p.id === inspect)
  const checked = items.filter((item) => decisions[item.id]?.checked)
  const done = items.filter((item) => decisions[item.id]?.[mode])
  const kept = done.filter((item) => decisions[item.id][mode] === 'keep').length
  const pending = done.filter((item) => decisions[item.id][mode] === 'pending')
  const remaining = items.filter((p) => !decisions[p.id]?.[mode])
  const compared = items.filter((item) => decisions[item.id]?.cross && decisions[item.id]?.solo)
  const changed = compared.filter((item) => decisions[item.id].cross !== decisions[item.id].solo)
  const data = decisions[chosen?.id] || {}
  const final = !remaining.length && !pending.length
  const next = remaining[0] || pending.find((p) => p !== chosen)
  function decide(vote, item = chosen) {
    if (!item) return
    const status = decisions[item.id] || {}
    if (mode === 'cross' && !status.checked && vote !== 'pending') {
      select(item.id)
      return
    }
    update(item.id, { [mode]: vote })
    if (vote !== 'pending' && [...remaining, ...pending].every((p) => p === item)) {
      const count = kept - Number(status[mode] === 'keep') + Number(vote === 'keep')
      const summary = { total: items.length, kept: count }
      record(msg('reviewReport', summary), summary)
    }
  }
  return (
    <div className="lab-workspace">
      <div className="lab-stage review-desk">
        <div className="review-flow">
          <span>
            <LuNetwork />
            {msg('research')}
          </span>
          <i />
          {mode === 'cross' && (
            <>
              <span className={checked.length ? 'lit' : ''}>
                <LuFileSearch />
                {msg('reviewReview')}
              </span>
              <i />
            </>
          )}
          <span className={final ? 'lit' : ''}>
            <LuUsersRound />{msg('you')}
          </span>
        </div>
        <div className="review-pile">
          {items.map((p, i) => {
            const status = decisions[p.id] || {}
            return (
              <button
                key={p.id}
                className="review-slip"
                draggable
                onDragStart={(e) => {
                  drag(p)
                  e.dataTransfer.setData('text/plain', p.id)
                }}
                onDragEnd={() => {
                  drag(null)
                  over(null)
                }}
                aria-pressed={p === chosen}
                onClick={() => select(p.id)}
              >
                <small>
                  {String(i + 1).padStart(2, '0')}　{status.checked ? msg('checked') : msg('unchecked')}
                </small>
                <strong>{p.name}</strong>
                <span>{status.checked ? p.tags.join(' · ') : p.author + msg('coAuthorYear') + p.year}</span>
                <b data-decision={status[mode]}>{decisionLabel(status[mode]) || msg('viewEvidence')}</b>
              </button>
            )
          })}
        </div>
        <div className="decision-zones" aria-live="polite">
          {['keep', 'pending', 'exclude'].map((label, i) => (
            <div
              key={label}
              data-hot={zone === label}
              data-ready={!!dragging}
              onDragOver={(e) => {
                if (dragging) {
                  e.preventDefault()
                  over(label)
                }
              }}
              onDragLeave={() => over(null)}
              onDrop={(e) => {
                e.preventDefault()
                if (dragging) decide(label, dragging)
                drag(null)
                over(null)
              }}
            >
              <button
                aria-label={decisionLabel(label)}
                disabled={!chosen || (label !== 'pending' && mode === 'cross' && !data.checked)}
                aria-pressed={data[mode] === label}
                onClick={() => decide(label)}
              >
                {decisionLabel(label)} <b>{[kept, pending.length, done.length - kept - pending.length][i]}</b>
              </button>
            </div>
          ))}
        </div>
      </div>
      <LabSide back={back} detail={inspect != null} key={inspect ?? mode}>
        <div className="lab-tags">
          {[
            ['cross', msg('crossCheck')],
            ['solo', msg('directReview')],
          ].map(([id, name]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>
              {name}
            </button>
          ))}
        </div>
        {chosen ? (
          <>
            <h2>{chosen.name}</h2>
            {data.checked ? (
              <div className="review-source">
                <small>{chosen.work ? msg('readingGuide') : msg('paperTitle')}</small>
                <p
                  onPointerUp={(e) => {
                    const selected = window.getSelection()
                    const value = selected?.toString().trim()
                    setExcerpt(
                      value &&
                        e.currentTarget.contains(selected.anchorNode) &&
                        e.currentTarget.contains(selected.focusNode)
                        ? { id: chosen.id, value }
                        : null,
                    )
                  }}
                >
                  {chosen.summary}
                </p>
                {excerpt?.id === chosen.id && (
                  <button
                    onClick={() => {
                      update(chosen.id, {
                        evidence: [data.evidence, excerpt.value]
                          .filter(Boolean)
                          .join('\n')
                          .slice(0, 1200),
                      })
                      setExcerpt(null)
                    }}
                  >
                    {msg('quotedPassage')}
                  </button>
                )}
              </div>
            ) : (
              <button className="lab-primary" onClick={() => update(chosen.id, { checked: true })}>
                <LuFileSearch />
                {msg('checkRecord')}
              </button>
            )}
            <a className="lab-reference" href={chosen.url} target="_blank" rel="noreferrer">
              {msg('openOriginalSource')}
            </a>
            {mode === 'cross' && !data.checked && <small>{msg('evidenceHelp')}</small>}
            {(data.checked || mode === 'solo' || data[mode] === 'pending') && (
              <label className="review-reason">
                {msg('reasoning')}
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={data.evidence || ''}
                  placeholder={msg('evidenceHint')}
                  onChange={(e) => update(chosen.id, { evidence: e.target.value })}
                />
              </label>
            )}
            {data.cross && data.solo && data.cross !== data.solo && (
              <p>
                {msg('reviewDirectReview')} {decisionLabel(data.solo)}　{msg('reviewCrossCheck')} {decisionLabel(data.cross)}
              </p>
            )}
            {data[mode] && next && (
              <button className="lab-primary" onClick={() => select(next.id)}>
                {remaining.length ? msg('nextPaper') : msg('revisitPending')}
              </button>
            )}
          </>
        ) : (
          <>
            <small>{msg('reviewOrigin')}</small>
            <h2>{msg('yourReviewList')}</h2>
            <p>{msg('reviewHelp')}</p>
            {next && (
              <button className="lab-primary" onClick={() => select(next.id)}>
                {msg('viewNext')}
              </button>
            )}
          </>
        )}
        {(!chosen || final || (!next && pending.length > 0)) && (
          <button className="atlas-catalog" onClick={browse}>
            {pending.length ? msg('findMoreEvidence') : msg('chooseFromGraph')}
          </button>
        )}
        <Export items={items} notes={notes} decisions={decisions} />
        {compared.length > 0 && (
          <p>
            {msg('conflictReview', { total: compared.length, changed: changed.length })}
          </p>
        )}
        {final && (
          <h3>
            <LuCheck />
            {msg('roundComplete')}
          </h3>
        )}
        {!chosen && (
          <button className="lab-reset" onClick={discussion}>
            {msg('viewIssueDiscussion')}
          </button>
        )}
      </LabSide>
    </div>
  )
}
