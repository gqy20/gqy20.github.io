import { useEffect, useMemo, useState } from 'react'
import {
  LuArrowUpRight,
  LuZoomIn,
  LuZoomOut,
  LuRotateCcw,
  LuPlus,
  LuSearch,
  LuBookmark,
  LuPlay,
  LuPause,
  LuList,
  LuNetwork,
  LuArrowRight,
  LuNotebookPen,
} from 'react-icons/lu'
import {
  papers,
  byId,
  catalog,
  themes,
  connections,
  filterPapers,
  maxYear,
  minYear,
  updated,
} from './papers.js'
import { lastVisit, saveVisit } from '../study/visits.js'
import AtlasMap from './AtlasMap.jsx'
import OnlineSearch from './OnlineSearch.jsx'

function readNotes() {
  try {
    const raw = JSON.parse(lastVisit('atlas'))
    return Object.fromEntries(
      Object.entries(raw || {}).filter(
        ([id, v]) =>
          /^\d{4}\.\d{4,5}$/.test(id) &&
          (!v?.title || typeof v.title === 'string') &&
          typeof v?.note === 'string' &&
          typeof v.star === 'boolean',
      ),
    )
  } catch {
    return {}
  }
}

const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i)

export default function Library({ inspect, select, queue, add, review, active, town }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [year, setYear] = useState(maxYear)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState('map')
  const [zoom, setZoom] = useState(1)
  const [version, setVersion] = useState(0)
  const [limit, setLimit] = useState(30)
  const [saved, setSaved] = useState(readNotes)
  const [error, setError] = useState(false)
  const chosen = byId.get(inspect)
  const list = mode !== 'map'
  const library = useMemo(
    () =>
      filterPapers(query, maxYear, catalog).filter(
        (p) => (!group || p.group === group) && (mode !== 'saved' || saved[p.id]),
      ),
    [query, group, mode, saved],
  )
  const items = useMemo(
    () =>
      list ? [...library].sort((a, b) => b.date.localeCompare(a.date)) : library.filter((p) => p.work),
    [library, list],
  )
  const visible = items.filter((p) => p.year <= year)
  const recent = [...visible].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  const additional = library.filter((p) => !p.work && p.year <= year).length
  const running = active && playing && !chosen && year < maxYear
  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => {
      if (!document.hidden) setYear((y) => Math.min(y + 1, maxYear))
    }, 1500)
    return () => clearInterval(interval)
  }, [running])
  function stopAt(value) {
    setPlaying(false)
    setYear(value)
  }
  function open(id) {
    setPlaying(false)
    select(id)
  }
  function filter(nextGroup, nextMode = mode) {
    setPlaying(false)
    setZoom(1)
    setGroup(nextGroup)
    setMode(nextMode)
    setLimit(30)
  }
  function reset() {
    filter('', 'map')
    setYear(maxYear)
    setQuery('')
    setVersion((v) => v + 1)
  }
  function edit(change) {
    const next = { ...saved }
    const value = { star: false, note: '', ...next[chosen.id], title: chosen.title, ...change }
    if (value.note || value.star) next[chosen.id] = value
    else delete next[chosen.id]
    setSaved(next)
    setError(!saveVisit('atlas', JSON.stringify(next)))
  }
  const queuePanel = queue.length > 0 && (
    <div className="atlas-queue">
      <button className="lab-primary" onClick={review}>
        送到 IssueLab · {queue.length} <LuArrowRight />
      </button>
      <div className="lab-tags">
        {queue.map((id) => (
          <button key={id} onClick={() => add(id)} title="移出复核">
            {byId.get(id).name} −
          </button>
        ))}
      </div>
    </div>
  )
  const archived = mode === 'saved' ? Object.entries(saved).filter(([id]) => !byId.has(id)) : []
  return (
    <div className="lab-workspace research">
      <div className="lab-stage">
        <div className="atlas-bar">
          <label>
            <LuSearch />
            <input
              type="search"
              aria-label="筛选文献"
              placeholder="论文、作者、年份"
              disabled={!!chosen}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(30)
                setPlaying(false)
              }}
            />
          </label>
          {!list && (
            <>
              <button
                title="缩小图谱"
                aria-label="缩小图谱"
                disabled={zoom === 1}
                onClick={() => setZoom(zoom - 0.25)}
              >
                <LuZoomOut />
              </button>
              <button
                title="放大图谱"
                aria-label="放大图谱"
                disabled={zoom === 2}
                onClick={() => setZoom(zoom + 0.25)}
              >
                <LuZoomIn />
              </button>
            </>
          )}
          <button title="重置图谱" aria-label="重置图谱" disabled={!!chosen} onClick={reset}>
            <LuRotateCcw />
          </button>
          <button
            title={list ? '精选图谱' : '全部文献'}
            aria-label={list ? '精选图谱' : '全部文献'}
            disabled={!!chosen}
            onClick={() => filter(group, list ? 'map' : 'all')}
          >
            {list ? <LuNetwork /> : <LuList />}
          </button>
        </div>
        {list ? (
          <div className="atlas-list" key={query + group + mode}>
            {visible.slice(0, limit).map((p) => (
              <button
                key={p.id}
                aria-pressed={p === chosen}
                style={{ '--ink': themes[p.group].color }}
                onClick={() => open(p.id)}
              >
                <small>
                  {p.date}　{p.work ? '精选' : '候选'} · {p.group}
                </small>
                <strong>{p.title}</strong>
                <small>{p.author}</small>
              </button>
            ))}
            {archived.map(([id, v]) => (
              <div key={id}>
                <small>已离开候选库</small>
                <a href={'https://arxiv.org/abs/' + id} target="_blank" rel="noreferrer">
                  {typeof v.title === 'string' ? v.title : id}
                  <LuArrowUpRight />
                </a>
                <p>{v.note}</p>
              </div>
            ))}
            {!visible.length && !archived.length && (
              <button onClick={reset}>
                {mode === 'saved' ? '暂无匹配的收藏或批注' : '无匹配'} · 返回图谱
              </button>
            )}
            {limit < visible.length && (
              <button onClick={() => setLimit(limit + 30)}>
                再看 {Math.min(30, visible.length - limit)} 篇
              </button>
            )}
          </div>
        ) : (
          <AtlasMap
            key={version}
            items={items}
            chosen={chosen}
            select={open}
            group={group}
            setGroup={(g) => filter(g)}
            zoom={zoom}
            year={year}
            saved={saved}
            queue={queue}
            reset={reset}
          />
        )}
        {!list && !chosen && query && additional > 0 && (
          <button className="atlas-more" onClick={() => filter(group, 'all')}>
            另有 {additional} 篇候选 <LuArrowRight />
          </button>
        )}
        <div className="sim-time atlas-time">
          <button
            aria-label={running ? '暂停演化' : '播放演化'}
            disabled={!!chosen}
            onClick={() => {
              if (year === maxYear) setYear(minYear)
              setPlaying(!running)
            }}
          >
            {running ? <LuPause /> : <LuPlay />}
          </button>
          <div className="atlas-years">
            <input
              type="range"
              aria-label="收录截至年份"
              disabled={!!chosen}
              style={{ '--progress': ((year - minYear) / (maxYear - minYear)) * 100 + '%' }}
              min={minYear}
              max={maxYear}
              value={year}
              onChange={(e) => stopAt(Number(e.target.value))}
            />
            <div>
              {years.map((n) => (
                <button
                  key={n}
                  disabled={!!chosen}
                  aria-current={year === n ? 'date' : undefined}
                  onClick={() => stopAt(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <aside className="lab-side" key={inspect || 'library'}>
        {chosen ? (
          <PaperDetails
            {...{ chosen, edit, open, town, error, queuePanel, year }}
            data={saved[chosen.id]}
            queued={queue.includes(chosen.id)}
            add={() => add(chosen.id)}
          />
        ) : (
          <>
            <div className="atlas-kicker">
              <small>{updated} · 数据快照</small>
              <button
                aria-label="收藏与批注"
                title="收藏与批注"
                aria-pressed={mode === 'saved'}
                onClick={() => filter('', mode === 'saved' ? 'map' : 'saved')}
              >
                <LuBookmark />
              </button>
            </div>
            <h2>
              {mode === 'saved'
                ? '收藏与批注'
                : group
                  ? themes[group].label
                  : list
                    ? '全部文献'
                    : '研究图谱'}
              <em aria-live="polite">{visible.length} 篇</em>
            </h2>
            {group && (
              <button className="atlas-all" onClick={() => filter('')}>
                ← 全部主题
              </button>
            )}
            {queuePanel}
            {query.trim() && <OnlineSearch key={query} query={query.trim()} />}
            <div className="atlas-topics">
              {Object.entries(themes).map(([key, t]) => {
                const count = visible.filter((p) => p.group === key).length
                return (
                  <button
                    key={key}
                    style={{ '--ink': t.color }}
                    aria-pressed={key === group}
                    onClick={() => filter(group === key ? '' : key)}
                  >
                    <i />
                    {t.label}
                    <span>{group && key !== group ? '→' : count}</span>
                  </button>
                )
              })}
            </div>
            {!list && (
              <div className="atlas-key">
                <span>引用</span>
                <span>共同主题</span>
                <span>被引量</span>
              </div>
            )}
            <button className="atlas-catalog" onClick={() => filter(group, list ? 'map' : 'all')}>
              {list ? (
                <>
                  <LuNetwork />
                  精选图谱
                </>
              ) : (
                <>
                  <LuList />
                  扩展至文献库 · {library.filter((p) => p.year <= year).length}
                </>
              )}
              <LuArrowRight />
            </button>
            {!list && !query && recent.length > 0 && (
              <div className="atlas-latest">
                <h3>近期收录</h3>
                {recent.map((p) => (
                  <button
                    key={p.id}
                    aria-label={'阅读 ' + p.name}
                    style={{ '--ink': themes[p.group].color }}
                    onClick={() => open(p.id)}
                  >
                    {p.name} <small>{p.date.slice(0, 7)}</small>
                  </button>
                ))}
              </div>
            )}
            <details>
              <summary>数据来源</summary>
              <p>
                按 arXiv 首次提交日期排列。精选 {papers.length} 篇，候选 {catalog.length - papers.length}{' '}
                篇由 article-mcp 解析，尚未逐篇复核。
              </p>
              <p>
                实线取自 OpenAlex
                收录的引用，圆点大小按被引量对数缩放。虚线只表示共同标签。图谱只展示精选论文。
              </p>
            </details>
          </>
        )}
      </aside>
    </div>
  )
}

function PaperDetails({ chosen: p, edit, data, queued, add, town, error, open, queuePanel, year }) {
  const edges = p.work
    ? connections(
        papers.filter((q) => q.year <= year),
        p,
      )
    : []
  return (
    <>
      <div className="atlas-kicker">
        <small>
          {p.date} · {p.work ? '精选' : '候选'}
        </small>
        <button
          aria-label="收藏论文"
          aria-pressed={!!data?.star}
          onClick={() => edit({ star: !data?.star })}
        >
          <LuBookmark />
        </button>
      </div>
      <h2>{p.work ? p.name : p.title}</h2>
      <small>
        {p.author} · {themes[p.group].label}
      </small>
      {p.work && (
        <>
          <p>{p.summary}</p>
          <small lang="en">{p.title}</small>
        </>
      )}
      <a className="lab-reference" href={p.url} target="_blank" rel="noreferrer" title={p.title}>
        arXiv {p.id} <LuArrowUpRight />
      </a>
      {p.work && (
        <a
          className="lab-reference"
          href={'https://openalex.org/' + p.work}
          target="_blank"
          rel="noreferrer"
          title={updated + ' · 被引量'}
        >
          OpenAlex · 被引 {p.cited.toLocaleString('en-US')} <LuArrowUpRight />
        </a>
      )}
      {!queued && (
        <button className="lab-primary" onClick={add}>
          <LuPlus />
          加入复核
        </button>
      )}
      {queuePanel}
      {p.work && ['社会', '记忆'].includes(p.group) && (
        <button className="atlas-catalog" onClick={() => town(p.id)}>
          到小镇观察居民记忆 <LuArrowRight />
        </button>
      )}
      <details className="atlas-note" open={!!data?.note || undefined}>
        <summary>
          <LuNotebookPen /> 我的批注
        </summary>
        <textarea
          rows={3}
          maxLength={1600}
          value={data?.note || ''}
          placeholder="仅保存在这台设备"
          aria-label="论文批注"
          onChange={(e) => edit({ note: e.target.value })}
        />
      </details>
      {error && <small role="alert">本地存储不可用，改动仅在当前页面保留。</small>}
      {edges.length > 0 && (
        <>
          <h3>精选关联</h3>
          {edges.map(({ from, to, citation }) => {
            const q = from === p ? to : from
            return (
              <button key={q.id} className="atlas-relation" onClick={() => open(q.id)}>
                <span>{q.name}</span>
                <small>{!citation ? '同主题' : from === p ? '引用 ↗' : '被引 ↙'}</small>
              </button>
            )
          })}
        </>
      )}
    </>
  )
}
