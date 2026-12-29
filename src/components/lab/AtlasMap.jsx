import { msg } from '../../i18n/lab.js'
import { useState, useLayoutEffect, useRef, useMemo } from 'react'
import { LuCheck, LuBookmark } from 'react-icons/lu'
import { connections, themes, maxYear } from './papers.js'

// Reserve disjoint cells before placing each paper near its topic. Keep the
// slots fixed during playback so existing nodes don't jump between years.
function arrange(items, width, height, grouped, phone) {
  const count = items.length
  if (!count) return {}
  const cols =
    phone && count <= 9
      ? Math.min(count, 3)
      : Math.min(count, Math.max(1, Math.round(Math.sqrt((count * width) / height / 1.58))))
  const rows = Math.ceil(count / cols)
  const dx = width / cols,
    dy = height / rows
  const slots = Array.from({ length: cols * rows }, (_, i) => {
    const row = Math.floor(i / cols)
    return {
      x: ((i % cols) + 0.5) * dx + Math.sin(i * 7 + row * 5) * Math.max(0, (dx - 152) / 2),
      y: (row + 0.5) * dy + Math.cos(i * 4) * Math.max(0, (dy - 88) / 2) * (phone ? 0 : 1) - 10,
    }
  })
  const result = {}
  const placed = []
  const sorted = [...items].sort((a, b) => b.cited - a.cited)
  for (const p of sorted) {
    const [x, y] = grouped ? themes[p.group].anchor : [0.5, 0.5]
    // Weight available slots by topic and citation proximity without moving
    // the existing papers as years are revealed.
    const peers = grouped
      ? placed.filter(
          (q) =>
            q.group === p.group &&
            (q.refs.includes(p.id) ||
              p.refs.includes(q.id) ||
              q.tags.some((tag) => p.tags.includes(tag))),
        )
      : []
    const distance = (s, a, b) => (s.x / width - a) ** 2 + ((s.y + 10) / height - b) ** 2
    const cost = (s) =>
      distance(s, x, y) +
      peers.reduce(
        (sum, q) =>
          sum + (0.38 * distance(s, result[q.id].x / width, result[q.id].y / height)) / peers.length,
        0,
      )
    placed.push(p)
    slots.sort((a, b) => cost(a) - cost(b))
    result[p.id] = { ...slots.shift(), label: Math.floor(Math.min(146, dx - 6)) }
  }
  return result
}

export default function AtlasMap({
  pair,
  compare,
  route = [],
  items,
  year,
  chosen,
  select,
  group,
  setGroup,
  zoom,
  setZoom,
  viewCenter,
  restored,
  local,
  setLocal,
  queue,
  saved,
  reset,
}) {
  const viewport = useRef(null)
  const anchor = useRef(null)
  const restore = useRef(restored)
  const previous = useRef(null)
  const drag = useRef(null)
  const pinch = useRef(null)
  const hold = useRef(null)
  const [size, setSize] = useState([980, 620])
  const [hover, setHover] = useState(null)
  const [drop, setDrop] = useState(null)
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
  const narrow = size[0] < 660 || size[0] * size[1] < 333000
  const neighborhood = local && chosen?.id === local && items.includes(chosen)
  const compact =
    !group &&
    !pair &&
    items.length > 1 &&
    !neighborhood &&
    (zoom < 1 || (narrow && zoom === 1 && items.length > 9 && !chosen?.work))
  const nodes = useMemo(() => {
    if (pair) return [...new Set([...pair, ...route])]
    if (neighborhood) {
      const nearby = new Set(connections(items, chosen).flatMap((e) => [e.from, e.to]))
      return items.filter((p) => p === chosen || nearby.has(p))
    }
    if (narrow && zoom === 1 && !group && chosen?.work && items.length > 9 && items.includes(chosen))
      return items.filter((p) => p.group === chosen.group)
    return items
  }, [items, chosen, group, narrow, zoom, neighborhood, pair, route])
  const visible = nodes.filter((p) => p.year <= year)
  const width = Math.max(size[0], compact ? 270 : nodes.length > 12 ? 740 : 312) * Math.max(1, zoom)
  const height = Math.max(size[1], compact ? 212 : nodes.length > 12 ? 460 : 224) * Math.max(1, zoom)
  // Assign slots once at base scale; zoom must not reshuffle the papers.
  const layout = useMemo(() => {
    const w = Math.max(size[0],compact ? 270 : nodes.length > 12 ? 740 : 312)
    const h = Math.max(size[1],compact ? 212 : nodes.length > 12 ? 460 : 224)
    return arrange(nodes,w,h,!group && nodes === items,size[0] < 540)
  }, [nodes, group, items, size, compact])
  const base = useMemo(() => {
    const scale = Math.max(1,zoom)
    return Object.fromEntries(Object.entries(layout).map(([id,p])=>[id,{
      x:p.x*scale, y:p.y*scale, label:Math.min(146,p.label*scale),
    }]))
  }, [layout,zoom])
  const position = (p) =>
    points[p.id] ? { x: points[p.id][0] * width, y: points[p.id][1] * height } : base[p.id]
  const focus = !compact && (visible.find((p) => p.id === hover) || (visible.includes(chosen) && chosen))
  function coords(p) {
    const pos = position(p)
    if (
      !focus ||
      p === focus ||
      narrow ||
      !hover ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return pos
    const origin = position(focus)
    const dx = pos.x - origin.x,
      dy = pos.y - origin.y
    const d = Math.hypot(dx, dy) || 1
    const shift = Math.max(0, 1 - d / 240) * 10
    return { x: pos.x + (dx / d) * shift, y: pos.y + (dy / d) * shift }
  }
  const edges =
    route.length > 1
      ? route.slice(1).map((q, i) => {
          const p = route[i]
          return p.refs.includes(q.id)
            ? { from: p, to: q, citation: true }
            : { from: q, to: p, citation: true }
        })
      : connections(visible, focus)
  const lit = new Set(edges.flatMap((e) => [e.from, e.to]))
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el.clientWidth) return
    const last = previous.current
    previous.current = { chosen, width, height }
    const point = anchor.current
    anchor.current = null
    if (point && last && last.chosen === chosen) {
      const pos = point.id && base[point.id] && position({id:point.id})
      el.scrollLeft = (pos ? pos.x - point.dx : width * point.u) - point.x
      el.scrollTop = (pos ? pos.y - point.dy : height * point.v) - point.y
      return
    }
    if (restore.current && size[0] === el.clientWidth && size[1] === el.clientHeight) {
      el.scrollLeft = restore.current[0] * width - el.clientWidth/2
      el.scrollTop = restore.current[1] * height - el.clientHeight/2
      restore.current = null
      return
    }
    if (last?.chosen && !chosen && last.width === width && last.height === height) return
    const target = chosen && base[chosen.id] && position(chosen)
    const x = (target?.x ?? width / 2) - el.clientWidth / 2
    const y = (target?.y ?? height / 2) - el.clientHeight / 2
    if (el.scrollTo)
      el.scrollTo({
        left: x,
        top: y,
        behavior:
          target && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'smooth'
            : 'instant',
      })
  }, [width, height, chosen, neighborhood, size, zoom])
  useLayoutEffect(() => {
    const el = viewport.current
    function wheel(e) {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return
      e.preventDefault()
      const now = performance.now()
      if (now - wheel.last < 160) return
      wheel.last = now
      const next = Math.max(group ? 1 : .75, Math.min(2,zoom + (e.deltaY < 0 ? .25 : -.25)))
      if (next === zoom) return
      const box = el.getBoundingClientRect()
      const x = e.clientX - box.left, y = e.clientY - box.top
      const id = e.target.closest?.(".atlas-paper")?.dataset.paper
      const pos = id && base[id] && position({id})
      anchor.current = { x,y,id, u:(el.scrollLeft+x)/width, v:(el.scrollTop+y)/height,
        dx:pos ? pos.x - el.scrollLeft - x : 0, dy:pos ? pos.y - el.scrollTop - y : 0 }
      setZoom(next)
    }
    wheel.last = -Infinity
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      clearTimeout(hold.current)
      el.removeEventListener('wheel', wheel)
    }
  }, [group, setZoom, zoom, width, height, base, points])
  function pinchZoom(e) {
    const touches = e.touches
    if (touches.length !== 2) {
      pinch.current = null
      return
    }
    const [a, b] = touches
    const el = viewport.current
    const box = el.getBoundingClientRect()
    const x = (a.clientX + b.clientX) / 2 - box.left
    const y = (a.clientY + b.clientY) / 2 - box.top
    const distance = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
    if (!pinch.current) {
      // A second finger cancels both long-press and drag-to-compare.
      clearTimeout(hold.current)
      const state = drag.current
      if (state?.moved && state.p) setPoints(prev => ({ ...prev, [state.p.id]: state.original }))
      drag.current = { moved: true }
      setDrop(null)
      pinch.current = { distance, zoom, u:(el.scrollLeft + x) / width, v:(el.scrollTop + y) / height }
      return
    }
    const start = pinch.current
    const level = Math.round(4 * start.zoom * distance / start.distance) / 4
    const next = Math.max(group ? 1 : .75, Math.min(2, level))
    if (next === zoom) {
      el.scrollLeft = width * start.u - x
      el.scrollTop = height * start.v - y
      return
    }
    anchor.current = { x, y, u:start.u, v:start.v }
    setZoom(next)
  }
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
      original: p ? points[p.id] : null,
    }
    if (p)
      hold.current = setTimeout(() => {
        if (!drag.current || drag.current.moved) return
        drag.current.moved = true
        drag.current.held = true
        setLocal(p.id)
        select(p.id)
      }, 520)
  }
  function move(e) {
    const state = drag.current
    if (state?.pointer !== e.pointerId || state.held) return
    const { p, at } = state
    const x = e.clientX - state.x,
      y = e.clientY - state.y
    if (!state.moved && Math.abs(x) + Math.abs(y) < 5) return
    state.moved = true
    clearTimeout(hold.current)
    if (p) {
      const box = viewport.current.getBoundingClientRect()
      const left = e.clientX - box.left + viewport.current.scrollLeft
      const top = e.clientY - box.top + viewport.current.scrollTop
      state.target = visible.find(
        (q) => q !== p && Math.hypot(position(q).x - left, position(q).y - top) < 32,
      )
      setDrop(state.target)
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
  function finish(e) {
    const state = drag.current
    if (state?.pointer !== e.pointerId) return
    clearTimeout(hold.current)
    state.pointer = null
    setDrop(null)
    if (!state.p || !state.moved || state.held) return
    if (state.target || e.type === 'pointercancel') {
      setPoints((prev) => ({ ...prev, [state.p.id]: state.original }))
      if (e.type === 'pointerup') compare(state.p, state.target)
    }
  }
  return (
    <div className="atlas-clip" ref={viewport} onScroll={event => {
      const el = event.currentTarget
      if (viewCenter && el.clientWidth) viewCenter.current = [(el.scrollLeft+el.clientWidth/2)/width, (el.scrollTop+el.clientHeight/2)/height]
    }}>
      <div
        className="atlas"
        data-pan={width > size[0] || height > size[1]}
        style={{ width, height }}
        onTouchStart={pinchZoom}
        onTouchMove={pinchZoom}
        onTouchEnd={pinchZoom}
        onTouchCancel={pinchZoom}
        onPointerDown={(e) => begin(e, null)}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onPointerLeave={() => setHover(null)}
      >
        {!visible.length ? (
          <button className="atlas-empty" onClick={reset}>
            {msg('noMatchesClearFilters')}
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
                  <g key={from.id + to.id}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={themes[from.group].color}
                      strokeDasharray={citation ? undefined : '3 6'}
                      className={focus ? 'linked' : ''}
                    />
                    {citation && focus && (
                      <line className="atlas-flow" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                    )}
                  </g>
                )
              })}
            </svg>
            {visible.map((p) => {
              const { x, y } = coords(p)
              return (
                <button
                  key={p.id}
                  aria-label={p.name + ' · ' + p.year}
                  className="atlas-paper"
                  data-paper={p.id}
                  data-drop={p === drop}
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
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setHover(p.id)
                  }}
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
                  <span>
                    {p.name}
                    {(zoom >= 1.5 || (visible.length <= 6 && !narrow)) && (
                      <small>
                        {p.author.split(' ').at(-1)} · {p.year}
                        {zoom >= 1.75 && <b>{msg('cited')} {p.cited.toLocaleString('en-US')}</b>}
                      </small>
                    )}
                  </span>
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
