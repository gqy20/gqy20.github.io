import { msg } from '../../i18n/lab.js'
import { papers } from './papers.js'
import { LuDownload } from 'react-icons/lu'
import { bibtex, report, comparePapers, download } from './research.js'

export function Export({ items, notes, decisions }) {
  if (!items.length) return null
  return (
    <div className="research-files">
      <button
        data-tip={msg('exportAnnotatedMarkdown')}
        onClick={() => download('research-records.md', report(items, notes, decisions))}
      >
        <LuDownload />
        {msg('researchNotes')}
      </button>
      <button data-tip={msg('exportBibtex')} onClick={() => download('atlas.bib', bibtex(items))}>
        <LuDownload />
        BibTeX
      </button>
    </div>
  )
}

export function Compare({ items, open, year = Infinity }) {
  if (items.length !== 2) return null
  const [a, b] = items
  const { path, common, shared } = comparePapers(
    a,
    b,
    papers.filter((p) => p.year <= year),
  )
  return (
    <div className="compare-papers" aria-label={msg('comparePapers')} role="group">
      {items.map((p) => (
        <section key={p.id}>
          <button onClick={() => open(p.id)}>
            {p.name}
          </button>
          <small>
            {p.date}
            {p.work ? msg('citationCount') + p.cited : ''}
          </small>
          {p.work && <p>{p.summary}</p>}
        </section>
      ))}
      {shared.length > 0 && <p>{msg('sharedTopics')} {shared.join(' / ')}</p>}
      {path.length > 0 ? (
        <>
          <strong>{msg('citationPath')}</strong>
          <div className="paper-path">
            {path.map((p, i) => (
              <span key={p.id}>
                {i > 0 && (path[i - 1].refs.includes(p.id) ? ' → ' : ' ← ')}
                <button onClick={() => open(p.id)}>{p.name}</button>
              </span>
            ))}
          </div>
          <small>{msg('sharedReferences')} {msg('paperCount', { count: common.length })}</small>
          <div className="lab-tags">
            {common.map((p) => (
              <button key={p.id} onClick={() => open(p.id)}>
                {p.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <small>{msg('noPath')}</small>
      )}
    </div>
  )
}

export default function Workbench({ items, saved, decisions, batch, open, resume, recent, children }) {
  const done = batch.filter((id) =>
    ['keep', 'exclude'].includes(decisions[id]?.cross || decisions[id]?.solo),
  )
  return (
    <div className="research-desk">
      {batch.length > 0 && (
        <button className="atlas-catalog" onClick={resume}>
          {done.length === batch.length ? msg('viewReview') : msg('continueReview')} · {done.length} / {batch.length}
        </button>
      )}
      {recent && (
        <button className="atlas-catalog" onClick={() => open(recent.id)}>
          {msg('lastRead')} {recent.name}
        </button>
      )}
      <Export {...{ items, notes: saved, decisions }} />
      {children}
    </div>
  )
}
