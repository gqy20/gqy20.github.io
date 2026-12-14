import ReadingTrail from './ReadingTrail.jsx'
import Transfer from './Transfer.jsx'
import { comparePapers } from './research.js'
import { simulate } from '../study/Experiment.jsx'
import LabSide from './LabSide.jsx'
import Workbench, { Compare } from './Workbench.jsx'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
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
  LuNotebookPen,
  LuLink,
  LuCheck,
} from 'react-icons/lu'
import {
  papers,
  byId,
  catalog,
  themes,
  connections,
  filterPapers,
  queryTerms,
  maxYear,
  minYear,
  updated,
} from './papers.js'
import { lastVisit, saveVisit } from '../study/visits.js'
import AtlasMap from './AtlasMap.jsx'
import OnlineSearch from './OnlineSearch.jsx'
import { copyText } from '../../utils/clipboard.js'
import { projectLink } from '../study/links.js'

function readNotes() {
  try {
    const raw = JSON.parse(lastVisit('atlas'))
    return Object.fromEntries(
      Object.entries(raw || {}).filter(
        ([id, v]) =>
          /^(?:\d{4}\.\d{4,5}|W\d{1,16})$/.test(id) &&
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

export default function Library({
  scene,
  trail = false,
  onTrail,
  discuss,
  inspect,
  select,
  queue,
  add,
  review,
  active,
  town,
  index = byId,
  rememberSource,
  back,
  startSaved = false,
  changeView,
  reviewMode = 'cross',
  restore,
  decisions = {},
  batch = [],
  resume,
  capture,
}) {
  const [query, setQuery] = useState(scene?.query || '')
  const [chapter, setChapter] = useState(0)
  const [example, setExample] = useState(() =>
    scene?.mask ? simulate('article-mcp', scene.mask) : null,
  )
  const [group, setGroup] = useState('')
  const [year, setYear] = useState(maxYear)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState(startSaved ? 'saved' : 'map')
  const terms = mode === 'saved' ? query : queryTerms(query)
  const [scope, setScope] = useState('全部')
  useEffect(() => {
    setMode(startSaved ? 'saved' : 'map')
    setScope('全部')
  }, [startSaved])
  const [zoom, setZoom] = useState(scene?.resume?.zoom ?? 1)
  const viewCenter = useRef(scene?.resume?.center || [.5,.5])
  const [local, setLocal] = useState(null)
  const [version, setVersion] = useState(0)
  const [limit, setLimit] = useState(30)
  const [saved, setSaved] = useState(readNotes)
  const [error, setError] = useState(false)
  const [online, setOnline] = useState(null)
  const chosen = index.get(inspect)
  useLayoutEffect(() => {
    if (!active || !capture) return
    capture.current = () => chosen && byId.has(chosen.id) ? {
      paper:chosen.id, zoom, center:viewCenter.current, mask:scene?.mask, text:chosen.name || chosen.title,
    } : null
    return () => { capture.current = null }
  }, [capture,active,chosen,zoom,scene])
  const [pair, setPair] = useState([])
  const comparing = pair.length === 2 && chosen === pair[1]
  const route = comparing
    ? comparePapers(
        ...pair,
        papers.filter((p) => p.year <= year),
      ).path
    : []
  function compare(a, b) {
    setPlaying(false)
    setLocal(null)
    setPair([a, b])
    select(b.id)
  }
  useEffect(() => {
    if (chosen && active) saveVisit('paper', chosen.id)
  }, [chosen, active])
  const filters = useMemo(
    () => ({
      全部: (p) => saved[p.id] || batch.includes(p.id) || queue.includes(p.id) || decisions[p.id],
      收藏: (p) => saved[p.id]?.star,
      批注: (p) => saved[p.id]?.note,
      待审: (p) =>
        (batch.includes(p.id) || queue.includes(p.id)) &&
        !['保留', '排除'].includes(decisions[p.id]?.[reviewMode]),
      已审: (p) => ['保留', '排除'].includes(decisions[p.id]?.[reviewMode]),
    }),
    [saved, batch, queue, decisions, reviewMode],
  )
  const records = useMemo(() => [...index.values()].filter(filters.全部), [filters, index])
  const library = useMemo(
    () =>
      filterPapers(
        terms,
        mode === 'saved' ? Infinity : maxYear,
        mode === 'saved' ? records : example ? example.ids.map((id) => byId.get(id)) : catalog,
        mode === 'saved' ? (p) => [saved[p.id]?.note, decisions[p.id]?.evidence].join(' ') : undefined,
      ).filter((p) => (!group || p.group === group) && (mode !== 'saved' || filters[scope](p))),
    [terms, example, group, mode, records, scope, filters, saved, decisions],
  )
  const onlyCandidates =
    mode === 'map' &&
    !!query.trim() &&
    library.some((p) => p.year <= year) &&
    !library.some((p) => p.year <= year && p.work)
  const list = mode !== 'map' || onlyCandidates
  const items = useMemo(
    () =>
      list ? [...library].sort((a, b) => b.date.localeCompare(a.date)) : library.filter((p) => p.work),
    [library, list],
  )
  const visible = items.filter((p) => p.year <= year || (year === maxYear && p.remote))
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
    setPair([])
    if (inspect) select(null)
    setPlaying(false)
    setYear(value)
  }
  function open(id) {
    setPlaying(false)
    if (pair.length === 1 && pair[0].id !== id && index.get(id)?.work)
      return compare(pair[0], index.get(id))
    setPair([])
    select(id)
  }
  function filter(nextGroup, nextMode = mode) {
    setPair([])
    if (inspect) select(null)
    else if ((nextMode === 'saved') !== startSaved) changeView?.(nextMode === 'saved')
    setPlaying(false)
    setZoom(1)
    setLocal(null)
    setGroup(nextGroup)
    setMode(nextMode)
    setScope('全部')
    setLimit(30)
  }
  function reset() {
    setExample(null)
    filter('', 'map')
    setYear(maxYear)
    setQuery('')
    setVersion((v) => v + 1)
  }
  function workspace() {
    setExample(null)
    filter('', mode === 'saved' ? 'map' : 'saved')
    setQuery('')
    setYear(maxYear)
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
      {mode === 'saved' &&
      !chosen &&
      queue.length === batch.length &&
      queue.every((id) => batch.includes(id)) ? (
        <small>当前复核清单</small>
      ) : (
        <button className="lab-primary" onClick={review}>
          送到 IssueLab · {queue.length}
        </button>
      )}
      <div className="lab-tags">
        {queue.map((id) => (
          <button key={id} onClick={() => add(id)} data-tip="移出复核">
            {index.get(id).name} −
          </button>
        ))}
      </div>
      <Compare items={queue.map((id) => index.get(id))} open={open} />
    </div>
  )
  if (trail && !inspect)
    return (
      <ReadingTrail
        discuss={discuss}
        active={active}
        step={chapter}
        setStep={setChapter}
        open={open}
        exit={() => onTrail(false)}
      />
    )
  const archived = mode === 'saved' ? Object.entries(saved).filter(([id]) => !index.has(id)) : []
  return (
    <div className="lab-workspace research">
      <div className="lab-stage">
        <div className="atlas-bar">
          <label>
            <LuSearch />
            <input
              type="search"
              aria-label="筛选文献"
              placeholder={mode === 'saved' ? '论文、批注、判断依据' : '论文、作者、年份'}
              value={query}
              onChange={(e) => {
                if (inspect) select(null)
                setPair([])
                setExample(null)
                setOnline(null)
                setQuery(e.target.value)
                setLimit(30)
                setPlaying(false)
              }}
            />
          </label>
          {!list && (
            <>
              <button
                data-tip="缩小图谱"
                aria-label="缩小图谱"
                disabled={zoom <= (group ? 1 : 0.75)}
                onClick={() => setZoom(zoom - 0.25)}
              >
                <LuZoomOut />
              </button>
              <button
                data-tip="放大图谱"
                aria-label="放大图谱"
                disabled={zoom === 2}
                onClick={() => setZoom(zoom + 0.25)}
              >
                <LuZoomIn />
              </button>
            </>
          )}
          <button data-tip="重置图谱" aria-label="重置图谱" onClick={reset}>
            <LuRotateCcw />
          </button>
          <button
            data-tip={list ? '精选图谱' : '全部文献'}
            aria-label={list ? '精选图谱' : '全部文献'}
            onClick={() => (onlyCandidates ? reset() : filter(group, list ? 'map' : 'all'))}
          >
            {list ? <LuNetwork /> : <LuList />}
          </button>
        </div>
        {example && (
          <div className="query-chips">
            <span>
              模拟分组 · {example.options.filter((_, i) => example.enabled[i]).join(' + ')} ·{' '}
              {example.result}
            </span>
            <button onClick={reset}>全部文献</button>
          </div>
        )}
        {pair.length === 1 && (
          <div className="query-chips">
            <span>与 {pair[0].name} 对比 · 选另一篇</span>
            <button onClick={() => setPair([])}>取消</button>
          </div>
        )}
        {terms !== query.trim() && !chosen && mode !== 'saved' && (
          <div className="query-chips" aria-label="提取的关键词">
            {terms.split(' ').map((word, i, parts) => (
              <button key={i} onClick={() => setQuery(parts.filter((_, j) => i !== j).join(' '))}>
                {word} ×
              </button>
            ))}
          </div>
        )}
        {mode === 'saved' && (
          <div className="workspace-filter" role="group" aria-label="研究记录筛选">
            {Object.entries(filters).map(([label, match]) => (
              <button
                key={label}
                aria-pressed={scope === label}
                onClick={() => {
                  if (inspect) select(null)
                  setScope(label)
                  setLimit(30)
                }}
              >
                {label}
                <small>{records.filter(match).length}</small>
              </button>
            ))}
          </div>
        )}
        {list ? (
          <div className="atlas-list" key={query + group + mode + scope}>
            {visible.slice(0, limit).map((p) => (
              <button
                key={p.id}
                aria-pressed={p === chosen}
                style={{ '--ink': themes[p.group]?.color || 'var(--mint)' }}
                onClick={() => open(p.id)}
              >
                <small>
                  {p.date}　
                  {p.archived
                    ? '归档'
                    : p.remote
                      ? 'OpenAlex'
                      : (p.work ? '精选' : '候选') + ' · ' + p.group}
                </small>
                <strong>{p.title}</strong>
                <small>{p.author}</small>
                {mode === 'saved' && saved[p.id]?.note && <em>{saved[p.id].note}</em>}
                {mode === 'saved' && decisions[p.id]?.evidence && (
                  <em>依据 · {decisions[p.id].evidence}</em>
                )}
                {mode === 'saved' && (filters.待审(p) || filters.已审(p)) && (
                  <small className="desk-verdict">
                    {[
                      filters.待审(p) && '待审',
                      decisions[p.id]?.solo && '初审 · ' + decisions[p.id].solo,
                      decisions[p.id]?.cross && '复核 · ' + decisions[p.id].cross,
                    ]
                      .filter(Boolean)
                      .join('　')}
                  </small>
                )}
              </button>
            ))}
            {archived.map(([id, v]) => (
              <div key={id}>
                <small>已离开候选库</small>
                <a href={'https://arxiv.org/abs/' + id} target="_blank" rel="noreferrer">
                  {typeof v.title === 'string' ? v.title : id}
                </a>
                <p>{v.note}</p>
              </div>
            ))}
            {!visible.length &&
              !archived.length &&
              (mode === 'saved' ? (
                <div className="desk-empty">
                  <strong>{records.length ? '没有符合筛选的研究记录' : '从一篇论文开始'}</strong>
                  <small>
                    {records.length
                      ? '试试其他关键词或年份。'
                      : '收藏、批注或加入复核的论文会出现在这里。'}
                  </small>
                  <button
                    onClick={() => {
                      if (!records.length) return reset()
                      setScope('全部')
                      setYear(maxYear)
                      setQuery('')
                      setGroup('')
                    }}
                  >
                    {records.length ? '清除筛选' : '浏览研究图谱'}
                  </button>
                </div>
              ) : (
                <button onClick={reset}>无匹配 · 返回图谱</button>
              ))}
            {limit < visible.length && (
              <button onClick={() => setLimit(limit + 30)}>
                再看 {Math.min(30, visible.length - limit)} 篇
              </button>
            )}
          </div>
        ) : (
          <AtlasMap
            viewCenter={viewCenter}
            restored={scene?.resume?.center}
            compare={compare}
            pair={comparing ? pair : null}
            route={route}
            key={version}
            items={items}
            chosen={chosen}
            select={open}
            group={group}
            setGroup={(g) => filter(g)}
            zoom={zoom}
            setZoom={setZoom}
            local={local}
            setLocal={setLocal}
            year={year}
            saved={saved}
            queue={queue}
            reset={reset}
          />
        )}
        {!list && !chosen && query && additional > 0 && (
          <button className="atlas-more" onClick={() => filter(group, 'all')}>
            另有 {additional} 篇候选
          </button>
        )}
        <div className="sim-time atlas-time">
          <button
            aria-label={running ? '暂停演化' : '播放演化'}
            onClick={() => {
              if (inspect) select(null)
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
              style={{ '--progress': ((year - minYear) / (maxYear - minYear)) * 100 + '%' }}
              min={minYear}
              max={maxYear}
              value={year}
              onChange={(e) => stopAt(Number(e.target.value))}
            />
            <div>
              {years.map((n) => (
                <button key={n} aria-current={year === n ? 'date' : undefined} onClick={() => stopAt(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <LabSide back={back} detail={inspect != null} key={inspect || 'library'}>
        {inspect && !chosen ? (
          <>
            <h2>这篇论文不在当前快照中</h2>
            <a
              className="lab-reference"
              href={
                (inspect.startsWith('W') ? 'https://openalex.org/' : 'https://arxiv.org/abs/') + inspect
              }
              target="_blank"
              rel="noreferrer"
            >
              查看原始来源
            </a>
            <button onClick={() => select(null)}>返回研究图谱</button>
          </>
        ) : comparing ? (
          <div className="pair-result">
            <button className="atlas-catalog" onClick={() => setPair([])}>
              回到 {chosen.name}
            </button>
            <Compare items={pair} open={open} expanded year={year} />
          </div>
        ) : chosen ? (
          <PaperDetails
            {...{ chosen, edit, open, town, error, queuePanel, year }}
            relatedView={
              !list &&
              items.includes(chosen) &&
              chosen.work && (
                <>
                  <button
                    className="atlas-local"
                    aria-pressed={local === inspect}
                    onClick={() => {
                      setZoom(Math.max(zoom, 1))
                      setLocal(local === inspect ? null : inspect)
                    }}
                  >
                    {local === inspect ? '全部节点' : '仅看关联'}
                  </button>
                  <button
                    className="atlas-local"
                    onClick={() => {
                      setLocal(null)
                      setPair([chosen])
                      select(null)
                    }}
                  >
                    对比
                  </button>
                </>
              )
            }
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
                data-tip="研究工作台 · 收藏与批注"
                aria-pressed={mode === 'saved'}
                onClick={workspace}
              >
                <LuBookmark />
              </button>
            </div>
            <h2>
              {mode === 'saved'
                ? '研究工作台'
                : group
                  ? themes[group].label
                  : list
                    ? '全部文献'
                    : '研究图谱'}
              <em aria-live="polite">{visible.length} 篇</em>
            </h2>
            {mode === 'saved' && (
              <Workbench
                items={visible}
                saved={saved}
                decisions={decisions}
                batch={batch}
                open={open}
                resume={resume}
                recent={index.get(lastVisit('paper'))}
              >
                <Transfer
                  local={{ index, saved, queue, batch, decisions, mode: reviewMode }}
                  restore={(next) => {
                    restore(next)
                    setSaved(next.saved)
                    setScope('全部')
                    setGroup('')
                    setQuery('')
                    setYear(maxYear)
                    setLimit(30)
                    setError(false)
                  }}
                />
              </Workbench>
            )}
            {!list && !query && !group && !example && (
              <button
                className="atlas-catalog"
                onClick={() => {
                  setPlaying(false)
                  onTrail(true)
                }}
              >
                <LuPlay />
                沿引用读懂记忆研究
              </button>
            )}
            {group && (
              <button className="atlas-all" onClick={() => filter('')}>
                ← 全部主题
              </button>
            )}
            {queuePanel}
            {query.trim() && mode !== 'saved' && (
              <OnlineSearch
                key={query}
                query={query.trim()}
                cache={online}
                save={setOnline}
                onPick={(p) => {
                  if (rememberSource?.(p) === false) setError(true)
                  open(p.id)
                }}
              />
            )}
            {visible.length === 0 && mode !== 'saved' && (
              <div className="query-chips">
                {['遗忘', '社会', '记忆'].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      reset()
                      setQuery(t)
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            {visible.length > 0 && (
              <div className="atlas-topics">
                {Object.entries(themes).map(([key, t]) => {
                  const count = visible.filter((p) => p.group === key).length
                  if (query.trim() && !count && !group) return null
                  if (mode === 'saved' && !records.some((p) => p.group === key)) return null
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
            )}
            {!list && visible.length > 0 && (
              <div className="atlas-key">
                <span>引用</span>
                <span>共同主题</span>
                <span>被引量</span>
              </div>
            )}
            {(list || additional > 0 || (!query.trim() && visible.length > 0)) && (
              <button
                className="atlas-catalog"
                onClick={() => (onlyCandidates ? reset() : filter(group, list ? 'map' : 'all'))}
              >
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
              </button>
            )}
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
      </LabSide>
    </div>
  )
}

function PaperDetails({
  chosen: p,
  edit,
  data,
  queued,
  add,
  town,
  error,
  open,
  queuePanel,
  year,
  relatedView,
}) {
  const [copy, setCopy] = useState(null)
  useEffect(() => {
    if (!copy) return
    const timer = setTimeout(() => setCopy(null), 1800)
    return () => clearTimeout(timer)
  }, [copy])
  const shareUrl =
    p.remote || p.archived ? p.url : projectLink({ project: 'article-mcp', lab: true, inspect: p.id })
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
          {p.date} · {p.archived ? '归档' : p.remote ? '在线' : p.work ? '精选' : '候选'}
        </small>
        <button
          style={{ marginLeft: 'auto' }}
          aria-label="复制论文链接"
          data-tip={copy ? undefined : '复制论文链接'} data-copied={copy || undefined}
          onClick={async () => setCopy(await copyText(shareUrl))}
        >
          {copy ? <LuCheck /> : <LuLink />}
        </button>
        <button
          aria-label="收藏论文"
          data-tip={data?.star ? '取消收藏' : '收藏论文'}
          aria-pressed={!!data?.star}
          onClick={() => edit({ star: !data?.star })}
        >
          <LuBookmark />
        </button>
      </div>
      {copy === false && (
        <input aria-label="论文链接" value={shareUrl} readOnly onFocus={(e) => e.target.select()} />
      )}
      <div className="atlas-paper-title">
        <h2>{p.work ? p.name : p.title}</h2>
        {relatedView}
      </div>
      {!queued && (
        <button className="lab-primary" onClick={add}>
          <LuPlus />
          加入复核
        </button>
      )}
      {queuePanel}
      <small>
        {p.author}
        {p.authors?.length > 1 ? ' 等' : ''} ·{' '}
        {p.archived ? '已离开候选库' : p.remote ? '在线检索' : themes[p.group].label}
      </small>
      {p.work && (
        <>
          <p>{p.summary}</p>
          <small lang="en">{p.title}</small>
        </>
      )}
      <a className="lab-reference" href={p.url} target="_blank" rel="noreferrer" data-tip={p.title}>
        {p.remote ? 'OpenAlex' : 'arXiv'} {p.id}
      </a>
      {p.work && (
        <a
          className="lab-reference"
          href={'https://openalex.org/' + p.work}
          target="_blank"
          rel="noreferrer"
          data-tip={updated + ' · 被引量'}
        >
          OpenAlex · 被引 {p.cited.toLocaleString('en-US')}
        </a>
      )}
      {p.work && ['社会', '记忆'].includes(p.group) && (
        <button className="atlas-catalog" onClick={() => town(p.id)}>
          到小镇观察居民记忆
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
                <small>{!citation ? '同主题' : from === p ? '引用' : '被引'}</small>
              </button>
            )
          })}
        </>
      )}
    </>
  )
}
