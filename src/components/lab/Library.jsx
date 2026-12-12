import { useRef, useState } from 'react'
import {
  LuArrowUpRight,
  LuZoomIn,
  LuZoomOut,
  LuRotateCcw,
  LuCheck,
  LuPlus,
  LuSearch,
} from 'react-icons/lu'
import { papers, related, filterPapers } from './papers.js'

const layout = [
  [49, 48],
  [22, 20],
  [81, 76],
  [24, 76],
  [13, 45],
  [82, 35],
  [53, 13],
]

export default function Library({ inspect, select, queue, add, review }) {
  const [query, setQuery] = useState('')
  const [year, setYear] = useState(2024)
  const [zoom, setZoom] = useState(1)
  const [points, setPoints] = useState({})
  const [hover, setHover] = useState(null)
  const drag = useRef(null)
  const map = useRef(null)
  const visible = filterPapers(query, year)
  const chosen = papers.find((p) => p.id === inspect)
  const focus = visible.find((p) => p.id === hover) || chosen
  const coords = (item) => points[item.id] || layout[papers.indexOf(item)]
  function move(e, id) {
    const current = drag.current
    if (current?.id !== id || e.pointerId !== current.pointer) return
    const box = map.current.getBoundingClientRect()
    const x = e.clientX - current.x
    const y = e.clientY - current.y
    if (Math.abs(x) + Math.abs(y) < 5 && !current.moved) return
    current.moved = true
    const pos = [
      Math.min(84, Math.max(16, current.at[0] + (x / box.width) * 100)),
      Math.min(87, Math.max(12, current.at[1] + (y / box.height) * 100)),
    ]
    setPoints((old) => ({ ...old, [id]: pos }))
  }
  function reset() {
    setZoom(1)
    setPoints({})
    setYear(2024)
    setQuery('')
  }
  return (
    <div className="lab-workspace">
      <div className="lab-stage">
        <div className="atlas-bar">
          <label>
            <LuSearch />
            <input
              disabled={!!chosen}
              type="search"
              placeholder="主题、作者、论文"
              aria-label="筛选文献"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <button aria-label="缩小图谱" onClick={() => setZoom(Math.max(1, zoom - 0.25))}>
            <LuZoomOut />
          </button>
          <button aria-label="放大图谱" onClick={() => setZoom(Math.min(2, zoom + 0.25))}>
            <LuZoomIn />
          </button>
          <button aria-label="重置图谱" onClick={reset}>
            <LuRotateCcw />
          </button>
        </div>
        <div className="atlas-clip">
          <div ref={map} className="atlas" style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }}>
            <svg width="100%" height="100%" aria-hidden>
              {visible.flatMap((p, i) =>
                visible
                  .slice(i + 1)
                  .filter((q) => related(p, q).length)
                  .map((q) => {
                    const [x, y] = coords(p),
                      [a, b] = coords(q)
                    return (
                      <line
                        key={p.id + q.id}
                        x1={x + '%'}
                        x2={a + '%'}
                        y1={y + '%'}
                        y2={b + '%'}
                        className={focus && (p === focus || q === focus) ? 'linked' : ''}
                      />
                    )
                  }),
              )}
            </svg>
            {visible.map((p) => (
              <button
                key={p.id}
                className="atlas-paper"
                style={{
                  left: coords(p)[0] + '%',
                  top: coords(p)[1] + '%',
                  opacity: focus && !related(focus, p).length ? 0.44 : 1,
                }}
                aria-pressed={p === chosen}
                onPointerEnter={() => setHover(p.id)}
                onPointerLeave={() => setHover(null)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  drag.current = {
                    id: p.id,
                    pointer: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    at: coords(p),
                  }
                }}
                onPointerMove={(e) => move(e, p.id)}
                onPointerUp={() => {
                  if (drag.current) drag.current.pointer = null
                }}
                onPointerCancel={() => {
                  drag.current = null
                }}
                onClick={(e) => {
                  if (!e.detail || !drag.current?.moved) select(p.id)
                  drag.current = null
                }}
              >
                <i>{queue.includes(p.id) ? <LuCheck /> : p.year}</i>
                {p.name}
              </button>
            ))}
            {!visible.length && (
              <button className="atlas-empty" onClick={reset}>
                无匹配 · 清除筛选
              </button>
            )}
          </div>
        </div>
        <div className="sim-time">
          <span>2020</span>
          <input
            aria-label="收录截至年份"
            disabled={!!chosen}
            type="range"
            min={2020}
            max={2024}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
          <b>{year}</b>
        </div>
      </div>
      <aside className="lab-side" key={inspect || 'library'}>
        {chosen ? (
          <>
            <small>
              {chosen.author} 等 · {chosen.year}
            </small>
            <h2>{chosen.name}</h2>
            <p>{chosen.summary}</p>
            <div className="lab-tags">
              {chosen.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <a className="lab-reference" href={chosen.url} target="_blank" rel="noreferrer">
              arXiv {chosen.id}
              <LuArrowUpRight />
            </a>
            <button className="lab-primary" onClick={() => add(chosen.id)}>
              {queue.includes(chosen.id) ? (
                <>
                  <LuCheck />
                  移出复核
                </>
              ) : (
                <>
                  <LuPlus />
                  加入复核
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <small>
              本地文献集 · {visible.length} / {papers.length}
            </small>
            <h2>智能体与记忆</h2>
            <p>连线表示共同主题。点选论文可查看来源，拖动节点能整理布局。</p>
          </>
        )}
        <h3>复核清单 · {queue.length}</h3>
        <div className="lab-tags">
          {queue.map((id) => (
            <button key={id} onClick={() => add(id)} title="移出复核">
              {papers.find((p) => p.id === id).name} −
            </button>
          ))}
        </div>
        <button className="lab-primary" disabled={!queue.length} onClick={review}>
          送到 IssueLab →
        </button>
      </aside>
    </div>
  )
}
