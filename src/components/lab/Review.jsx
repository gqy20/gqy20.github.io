import { Export } from './Workbench.jsx'
import { useState } from 'react'
import { lastVisit } from '../study/visits.js'
import LabSide from './LabSide.jsx'
import { LuArrowUpRight, LuCheck, LuFileSearch, LuNetwork, LuUsersRound } from 'react-icons/lu'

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
  const kept = done.filter((item) => decisions[item.id][mode] === '保留').length
  const pending = done.filter((item) => decisions[item.id][mode] === '待定')
  const remaining = items.filter((p) => !decisions[p.id]?.[mode])
  const compared = items.filter((item) => decisions[item.id]?.cross && decisions[item.id]?.solo)
  const changed = compared.filter((item) => decisions[item.id].cross !== decisions[item.id].solo)
  const data = decisions[chosen?.id] || {}
  const final = !remaining.length && !pending.length
  const next = remaining[0] || pending.find((p) => p !== chosen)
  function decide(vote, item = chosen) {
    if (!item) return
    const status = decisions[item.id] || {}
    if (mode === 'cross' && !status.checked && vote !== '待定') {
      select(item.id)
      return
    }
    update(item.id, { [mode]: vote })
    if (vote !== '待定' && [...remaining, ...pending].every((p) => p === item)) {
      const count = kept - Number(status[mode] === '保留') + Number(vote === '保留')
      record('复核 ' + items.length + ' 篇 · 保留 ' + count + ' 篇')
    }
  }
  return (
    <div className="lab-workspace">
      <div className="lab-stage review-desk">
        <div className="review-flow">
          <span>
            <LuNetwork />
            研究
          </span>
          <i />
          {mode === 'cross' && (
            <>
              <span className={checked.length ? 'lit' : ''}>
                <LuFileSearch />
                复核
              </span>
              <i />
            </>
          )}
          <span className={final ? 'lit' : ''}>
            <LuUsersRound />你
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
                  {String(i + 1).padStart(2, '0')}　{status.checked ? '已核对' : '待核对'}
                </small>
                <strong>{p.name}</strong>
                <span>{status.checked ? p.tags.join(' · ') : p.author + ' 等 · ' + p.year}</span>
                <b data-decision={status[mode]}>{status[mode] || '查看证据 →'}</b>
              </button>
            )
          })}
        </div>
        <div className="decision-zones" aria-live="polite">
          {['保留', '待定', '排除'].map((label, i) => (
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
                aria-label={label}
                disabled={!chosen || (label !== '待定' && mode === 'cross' && !data.checked)}
                aria-pressed={data[mode] === label}
                onClick={() => decide(label)}
              >
                {label} <b>{[kept, pending.length, done.length - kept - pending.length][i]}</b>
              </button>
            </div>
          ))}
        </div>
      </div>
      <LabSide back={back} detail={inspect != null} key={inspect ?? mode}>
        <div className="lab-tags">
          {[
            ['cross', '独立复核'],
            ['solo', '直接审核'],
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
                <small>{chosen.work ? '精选导读' : '文献题名'}</small>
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
                    引用选段
                  </button>
                )}
              </div>
            ) : (
              <button className="lab-primary" onClick={() => update(chosen.id, { checked: true })}>
                <LuFileSearch />
                核对记录
              </button>
            )}
            <a className="lab-reference" href={chosen.url} target="_blank" rel="noreferrer">
              打开原始来源 <LuArrowUpRight />
            </a>
            {mode === 'cross' && !data.checked && <small>先核对记录，证据不足可暂存待定。</small>}
            {(data.checked || mode === 'solo' || data[mode] === '待定') && (
              <label className="review-reason">
                判断依据
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={data.evidence || ''}
                  placeholder="原文位置、支持或排除的理由"
                  onChange={(e) => update(chosen.id, { evidence: e.target.value })}
                />
              </label>
            )}
            {data.cross && data.solo && data.cross !== data.solo && (
              <p>
                直接审核 · {data.solo}　独立复核 · {data.cross}
              </p>
            )}
            {data[mode] && next && (
              <button className="lab-primary" onClick={() => select(next.id)}>
                {remaining.length ? '下一篇' : '回看待定'} →
              </button>
            )}
          </>
        ) : (
          <>
            <small>个人工作台 · 来自文献图谱</small>
            <h2>你的复核清单</h2>
            <p>根据论文简介与原文给出你的判断。</p>
            {next && (
              <button className="lab-primary" onClick={() => select(next.id)}>
                查看下一份 →
              </button>
            )}
          </>
        )}
        {(!chosen || final || (!next && pending.length > 0)) && (
          <button className="atlas-catalog" onClick={browse}>
            {pending.length ? '去图谱补充证据' : '从文献图谱选取'} →
          </button>
        )}
        <Export items={items} notes={notes} decisions={decisions} />
        {compared.length > 0 && (
          <p>
            两轮均审核 {compared.length} 篇，判断变化 {changed.length} 篇。
          </p>
        )}
        {final && (
          <h3>
            <LuCheck />
            本轮完成
          </h3>
        )}
        {!chosen && (
          <button className="lab-reset" onClick={discussion}>
            查看 Issue 讨论 →
          </button>
        )}
      </LabSide>
    </div>
  )
}
