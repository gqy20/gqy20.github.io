import { useState, useLayoutEffect, useRef, useMemo } from 'react'
import { LuCheck, LuBookmark } from 'react-icons/lu'
import { connections, themes, maxYear } from './papers.js'

// Reserve disjoint cells before placing each paper near its topic. Keep the
// slots fixed during playback so existing nodes don't jump between years.
function arrange(items, width, height, grouped) {
  const count = items.length
  if (!count) return {}
  const cols = Math.min(count, Math.max(1, Math.round(Math.sqrt((count * width) / height / 1.58))))
  const rows = Math.ceil(count / cols)
  const dx = width / cols,
    dy = height / rows
  const slots = Array.from({ length: cols * rows }, (_, i) => {
    const row = Math.floor(i / cols)
    return {
      x: ((i % cols) + 0.5) * dx + Math.sin(i * 7 + row * 5) * Math.max(0, (dx - 152) / 2),
      y: (row + 0.5) * dy + Math.cos(i * 4) * Math.max(0, (dy - 88) / 2) - 10,
    }
  })
  const result = {}
  const sorted = [...items].sort((a, b) => b.cited - a.cited)
  for (const p of sorted) {
    const [x, y] = grouped ? themes[p.group].anchor : [0.5, 0.5]
    const cost = (s) => (s.x / width - x) ** 2 + (s.y / height - y) ** 2
    slots.sort((a, b) => cost(a) - cost(b))
    result[p.id] = { ...slots.shift(), label: Math.floor(Math.min(146, dx - 6)) }
  }
  return result
}

export default function AtlasMap({
  items,
  year,
  chosen,
  select,
  group,
  setGroup,
  zoom,
  queue,
  saved,
  reset,
}) {
  const viewport = useRef(null)
  const drag = useRef(null)
  const [size, setSize] = useState([980, 620])
  const [hover, setHover] = useState(null)
  const [points, setPoints] = useState({})
  useLayoutEffect(() => {
    const el = viewport.current
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) setSize([el.clientWidth, el.clientHeight])
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const compact = !group && items.length > 9 && (size[0] < 660 || size[0] * size[1] < 333000)
  const visible = items.filter((p) => p.year <= year)
  const width = Math.max(size[0], compact ? 270 : items.length > 12 ? 740 : 312) * zoom
  const height = Math.max(size[1], compact ? 224 : items.length > 12 ? 440 : 270) * zoom
  const base = useMemo(() => arrange(items, width, height, !group), [items, width, height, group])
  const coords = (p) =>
    points[p.id] ? { x: points[p.id][0] * width, y: points[p.id][1] * height } : base[p.id]
  const focus = visible.find((p) => p.id === hover) || (visible.includes(chosen) && chosen)
  const edges = connections(visible, focus)
  const lit = new Set(edges.flatMap((e) => [e.from, e.to]))
  useLayoutEffect(() => {
    const el = viewport.current
    if (el.clientWidth) {
      el.scrollLeft = width / 2 - el.clientWidth / 2
      el.scrollTop = height / 2 - el.clientHeight / 2
    }
  }, [width, height])
  function begin(e, p) {
    if (!e.isPrimary || e.button !== 0) return
    const el = viewport.current
    if (!p && e.target.closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      p,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      at: p ? coords(p) : { x: el.scrollLeft, y: el.scrollTop },
    }
  }
  function move(e) {
    const state = drag.current
    if (state?.pointer !== e.pointerId) return
    const { p, at } = state
    const x = e.clientX - state.x,
      y = e.clientY - state.y
    if (!state.moved && Math.abs(x) + Math.abs(y) < 5) return
    state.moved = true
    if (p) {
      const margin = base[p.id].label / 2
      setPoints((prev) => ({
        ...prev,
        [p.id]: [
          Math.max(margin, Math.min(width - margin, at.x + x)) / width,
          Math.max(24, Math.min(height - 48, at.y + y)) / height,
        ],
      }))
    } else {
      viewport.current.scrollLeft = at.x - x
      viewport.current.scrollTop = at.y - y
    }
  }
  return (
    <div className="atlas-clip" ref={viewport}>
      <div
        className="atlas"
        data-pan={zoom > 1}
        style={{ width, height }}
        onPointerDown={(e) => begin(e, null)}
        onPointerMove={move}
        onPointerUp={() => {
          if (drag.current) drag.current.pointer = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerLeave={() => setHover(null)}
      >
        {!visible.length ? (
          <button className="atlas-empty" onClick={reset}>
            无匹配 · 清除筛选
          </button>
        ) : compact ? (
          <Clusters {...{ visible, setGroup, edges }} />
        ) : (
          <>
            <svg width={width} height={height} aria-hidden="true">
              {edges.map(({ from, to, citation }) => {
                const a = coords(from),
                  b = coords(to)
                return (
                  <line
                    key={from.id + to.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={themes[from.group].color}
                    strokeDasharray={citation ? undefined : '3 6'}
                    className={focus ? 'linked' : ''}
                  />
                )
              })}
            </svg>
            {visible.map((p) => {
              const { x, y } = coords(p)
              return (
                <button
                  key={p.id}
                  title={p.name + ' · ' + p.year}
                  aria-label={p.name + ' · ' + p.year}
                  className="atlas-paper"
                  data-new={p.year === maxYear}
                  aria-pressed={p === chosen}
                  style={{
                    left: x,
                    top: y,
                    '--ink': themes[p.group].color,
                    '--diameter': 12 + Math.log10(1 + p.cited) * 5 + 'px',
                    '--label': base[p.id].label + 'px',
                    opacity: focus && p !== focus && !lit.has(p) ? 0.25 : 1,
                  }}
                  onPointerEnter={() => setHover(p.id)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(p.id)}
                  onBlur={() => setHover(null)}
                  onPointerDown={(e) => begin(e, p)}
                  onClick={(e) => {
                    if (!e.detail || !drag.current?.moved) select(p.id)
                    drag.current = null
                  }}
                >
                  <i>{queue.includes(p.id) ? <LuCheck /> : saved[p.id]?.star && <LuBookmark />}</i>
                  <span>{p.name}</span>
                </button>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

function Clusters({ visible, setGroup, edges }) {
  const groups = Object.keys(themes)
  return (
    <>
      <svg width="100%" height="100%" aria-hidden>
        {groups.flatMap((a, i) =>
          groups.slice(i + 1).map((b) => {
            const weight = edges.filter(
              ({ from, to, citation }) =>
                citation &&
                ((from.group === a && to.group === b) || (from.group === b && to.group === a)),
            ).length
            const [x, y] = themes[a].anchor,
              [u, v] = themes[b].anchor
            return (
              weight > 0 && (
                <line
                  key={a + b}
                  x1={x * 100 + '%'}
                  y1={y * 100 + '%'}
                  x2={u * 100 + '%'}
                  y2={v * 100 + '%'}
                  stroke={themes[a].color}
                  style={{ strokeWidth: Math.log2(weight + 1) }}
                />
              )
            )
          }),
        )}
      </svg>
      {groups.map((key) => {
        const t = themes[key]
        const n = visible.filter((p) => p.group === key).length
        return (
          n > 0 && (
            <button
              key={key}
              className="atlas-cluster"
              style={{ '--ink': t.color, left: t.anchor[0] * 100 + '%', top: t.anchor[1] * 100 + '%' }}
              onClick={() => setGroup(key)}
            >
              <i>{n}</i>
              <span>{t.label}</span>
            </button>
          )
        )
      })}
    </>
  )
}
