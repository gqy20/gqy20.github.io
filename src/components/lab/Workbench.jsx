import { papers } from './papers.js'
import { LuDownload, LuArrowRight } from 'react-icons/lu'
import { bibtex, report, comparePapers, download } from './research.js'

export function Export({ items, notes, decisions }) {
  if (!items.length) return null
  return (
    <div className="research-files">
      <button
        title="导出含批注与复核记录的 Markdown"
        onClick={() => download('research-records.md', report(items, notes, decisions))}
      >
        <LuDownload />
        研究记录
      </button>
      <button title="导出 BibTeX 书目" onClick={() => download('atlas.bib', bibtex(items))}>
        <LuDownload />
        BibTeX
      </button>
    </div>
  )
}

export function Compare({ items, open, expanded, year = Infinity }) {
  if (items.length !== 2) return null
  const [a, b] = items
  const { path, common, shared } = comparePapers(
    a,
    b,
    papers.filter((p) => p.year <= year),
  )
  return (
    <details className="compare-papers" open={expanded}>
      <summary>对比两篇论文</summary>
      {items.map((p) => (
        <section key={p.id}>
          <button onClick={() => open(p.id)}>
            {p.name} <LuArrowRight />
          </button>
          <small>
            {p.date}
            {p.work ? ' · 被引 ' + p.cited : ''}
          </small>
          {p.work && <p>{p.summary}</p>}
        </section>
      ))}
      {shared.length > 0 && <p>共同主题 · {shared.join(' / ')}</p>}
      {path.length > 0 ? (
        <>
          <strong>引用路径</strong>
          <div className="paper-path">
            {path.map((p, i) => (
              <span key={p.id}>
                {i > 0 && (path[i - 1].refs.includes(p.id) ? ' → ' : ' ← ')}
                <button onClick={() => open(p.id)}>{p.name}</button>
              </span>
            ))}
          </div>
          <small>共同引用 · {common.length} 篇</small>
          <div className="lab-tags">
            {common.map((p) => (
              <button key={p.id} onClick={() => open(p.id)}>
                {p.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <small>当前图谱没有收录可连接的引用路径。</small>
      )}
    </details>
  )
}

export default function Workbench({ items, saved, decisions, batch, open, resume, recent, children }) {
  const done = batch.filter((id) =>
    ['保留', '排除'].includes(decisions[id]?.cross || decisions[id]?.solo),
  )
  return (
    <div className="research-desk">
      {batch.length > 0 && (
        <button className="atlas-catalog" onClick={resume}>
          {done.length === batch.length ? '查看复核' : '继续复核'} · {done.length} / {batch.length}
          <LuArrowRight />
        </button>
      )}
      {recent && (
        <button className="atlas-catalog" onClick={() => open(recent.id)}>
          上次阅读 · {recent.name}
          <LuArrowRight />
        </button>
      )}
      <Export {...{ items, notes: saved, decisions }} />
      {children}
    </div>
  )
}
