import { Export } from './Workbench.jsx'
import { lastVisit } from '../study/visits.js'
import LabSide from './LabSide.jsx'
import { LuArrowUpRight, LuCheck, LuFileSearch, LuNetwork, LuUsersRound } from 'react-icons/lu'
import { sample } from './papers.js'

export default function Review({
  items,
  decisions,
  update,
  select,
  inspect,
  browse,
  reset,
  mode,
  setMode,
  record,
  back,
}) {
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
  const compared = items.filter((item) => decisions[item.id]?.cross && decisions[item.id]?.solo)
  const changed = compared.filter((item) => decisions[item.id].cross !== decisions[item.id].solo)
  const data = decisions[chosen?.id] || {}
  const sampleCase = items === sample
  const final = done.length === items.length
  function decide(vote) {
    update(chosen.id, { [mode]: vote })
    if (done.length + Number(!data[mode]) === items.length) {
      const count = kept - Number(data[mode] === '保留') + Number(vote === '保留')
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
                aria-pressed={p === chosen}
                onClick={() => select(p.id)}
              >
                <small>
                  {String(i + 1).padStart(2, '0')}　{status.checked ? '已查证' : '待查证'}
                </small>
                <strong>{p.name}</strong>
                <span>
                  {status.checked
                    ? sampleCase
                      ? '已找到原始摘要'
                      : p.tags.join(' · ')
                    : sampleCase
                      ? '摘要显示为空'
                      : p.author + ' 等 · ' + p.year}
                </span>
                <b data-decision={status[mode]}>{status[mode] || '查看证据 →'}</b>
              </button>
            )
          })}
        </div>
        <div className="review-tally">
          已查证 {checked.length}/{items.length}　·　保留 {kept}　·　排除 {done.length - kept}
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
            <h2>{sampleCase ? chosen.title : chosen.name}</h2>
            {data.checked ? (
              <p>{chosen.summary}</p>
            ) : (
              <button className="lab-primary" onClick={() => update(chosen.id, { checked: true })}>
                <LuFileSearch />
                核对记录
              </button>
            )}
            <a className="lab-reference" href={chosen.url} target="_blank" rel="noreferrer">
              打开原始来源 <LuArrowUpRight />
            </a>
            <div className="lab-tags">
              {['保留', '排除'].map((v) => (
                <button
                  key={v}
                  disabled={mode === 'cross' && !data.checked}
                  aria-pressed={data[mode] === v}
                  onClick={() => decide(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            {mode === 'cross' && !data.checked && <small>先查证，再表决</small>}
            {!sampleCase && (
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
            {data[mode] && chosen.verdict && (
              <p>
                原讨论建议{chosen.verdict}，与你的判断{data[mode] === chosen.verdict ? '一致' : '不同'}。
              </p>
            )}
            {data[mode] && !final && (
              <button
                className="lab-primary"
                onClick={() => select(items.find((p) => !decisions[p.id]?.[mode]).id)}
              >
                下一篇 →
              </button>
            )}
          </>
        ) : (
          <>
            <small>本地推演 · {sampleCase ? 'Issue #188' : '来自文献图谱'}</small>
            <h2>{sampleCase ? '两篇空白摘要' : '你的复核清单'}</h2>
            <p>
              {sampleCase
                ? '按公开讨论整理。可先直接判断，再对照原始记录。'
                : '根据论文简介与原文给出你的判断。'}
            </p>
            <button className="lab-primary" onClick={browse}>
              从文献图谱选取 →
            </button>
          </>
        )}
        {!sampleCase && <Export items={items} notes={notes} decisions={decisions} />}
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
        {!chosen && (done.length > 0 || checked.length > 0 || !sampleCase) && (
          <button className="lab-reset" onClick={reset}>
            {sampleCase ? '重置判断' : '回到 #188'}
          </button>
        )}
      </LabSide>
    </div>
  )
}
