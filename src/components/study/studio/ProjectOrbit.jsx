import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LuArrowUpRight, LuChevronLeft, LuChevronRight, LuMinus, LuPlus, LuScan } from 'react-icons/lu'
import Signature from '../../ui/Signature.js'
import { msg } from '../../../i18n/terminal.js'
import { profiles } from '../../../data/projectProfiles.js'
import { categoryLabel } from '../../../data/categories.js'
import './ProjectOrbit.css'

const colors = ['#81ebd2', '#ffc080', '#9dbdff', '#d0a8ff', '#ef9fbe', '#cfdf74']
const radii = [74, 124, 176, 227]
const overview = { x: 0, y: 0, zoom: 1 }
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
function layout(projects) {
  const items = [...projects].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const categories = [...new Set(items.map((p) => p.category))]
  let start = 0
  return radii.flatMap((radius, ring) => {
    const count = ring === 3 ? items.length - start : Math.round((items.length * (ring + 2)) / 14)
    const nodes = items.slice(start, start + count).map((p, i) => {
      const a = (2 * Math.PI * i) / count + ring * 0.48 - Math.PI / 2
      return {
        ...p,
        x: radius * Math.cos(a),
        y: radius * Math.sin(a),
        r: 3.5 + Math.min(6.5, Math.log2(1 + (p.size || 0)) * 0.39),
        color: colors[categories.indexOf(p.category) % colors.length],
      }
    })
    start += count
    return nodes
  })
}
const limitView = ({ x, y, zoom }) => {
  const bound = 235 * zoom
  return { x: clamp(x, -bound, bound), y: clamp(y, -bound, bound), zoom }
}
const zoomAt = (view, scale, x = 0, y = 0) => {
  const zoom = clamp(view.zoom * scale, 0.8, 3.6)
  return limitView({
    zoom,
    x: x - ((x - view.x) * zoom) / view.zoom,
    y: y - ((y - view.y) * zoom) / view.zoom,
  })
}
function gesture(points) {
  const [a, b] = points.values()
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 }
}

export default function ProjectOrbit({ projects, keyboard, open, snapshot, initial }) {
  const nodes = useMemo(() => layout(projects), [projects])
  const [name, setName] = useState(snapshot?.name || initial || 'IssueLab')
  const [view, setView] = useState(snapshot?.view || overview)
  const [moving, setMoving] = useState(false)
  const svg = useRef(null)
  const pointers = useRef(new Map())
  const tap = useRef(null)
  const index = Math.max(
    0,
    nodes.findIndex((n) => n.name === name),
  )
  const current = nodes[index]
  function select(node, focus = true) {
    setName(node.name)
    setView((prev) => {
      if (!focus && prev.zoom === 1 && !prev.x && !prev.y) return prev
      const zoom = focus ? Math.max(1.42, prev.zoom) : prev.zoom
      return { x: -node.x * (zoom - 0.5), y: -node.y * (zoom - 0.5), zoom }
    })
  }
  function step(delta) {
    select(nodes[(index + delta + nodes.length) % nodes.length], false)
  }
  function visit() {
    open(current.name, { name: current.name, view })
  }
  function zoom(factor) {
    setView((prev) => zoomAt(prev, factor))
  }
  useLayoutEffect(() => {
    keyboard.current = (key) => {
      if (!current) return false
      if (key === 'Enter') visit()
      else if (key === 'Home') select(nodes[0], false)
      else if (key === 'End') select(nodes.at(-1), false)
      else if (key === '+' || key === '=') zoom(1.25)
      else if (key === '-') zoom(0.8)
      else if (key === '0') setView(overview)
      else if (['ArrowUp', 'ArrowLeft'].includes(key)) step(-1)
      else if (['ArrowDown', 'ArrowRight'].includes(key)) step(1)
      else return false
      return true
    }
    return () => {
      keyboard.current = null
    }
  })
  function position(e) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
  }
  useEffect(() => {
    const map = svg.current
    if (!map) return
    function wheel(e) {
      e.preventDefault()
      const { x, y } = position(e)
      setView((prev) => zoomAt(prev, Math.exp(-e.deltaY * 0.002), x, y))
    }
    map.addEventListener('wheel', wheel, { passive: false })
    return () => map.removeEventListener('wheel', wheel)
  }, [!!current])
  if (!current) return <p>{msg('noProjectDataYet')}</p>
  function down(e) {
    if (e.button !== 0) return
    const pos = position(e)
    pointers.current.set(e.pointerId, { x: pos.x, y: pos.y })
    tap.current =
      pointers.current.size === 1
        ? { x: e.clientX, y: e.clientY, node: e.target.closest('[data-node]')?.dataset.node }
        : null
    svg.current.setPointerCapture(e.pointerId)
  }
  function move(e) {
    const points = pointers.current
    if (!points.has(e.pointerId)) return
    if (tap.current && Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y) < 5) return
    tap.current = null
    setMoving(true)
    const before = gesture(points)
    const { x, y } = position(e)
    points.set(e.pointerId, { x, y })
    const after = gesture(points)
    setView((prev) => {
      const v = before.d ? zoomAt(prev, after.d / before.d, before.x, before.y) : prev
      return limitView({ ...v, x: v.x + after.x - before.x, y: v.y + after.y - before.y })
    })
  }
  function release(e) {
    if (!pointers.current.delete(e.pointerId)) return
    if (!pointers.current.size) setMoving(false)
    const node = tap.current?.node
    tap.current = null
    if (e.type === 'pointerup' && node != null) select(nodes[Number(node)])
  }
  const others = nodes
    .filter((n) => n !== current)
    .map((node) => ({
      node,
      count: node.topics?.filter((t) => current.topics?.includes(t)).length || 0,
    }))
    .filter((n) => n.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  return (
    <div className="orbit-explorer">
      <div className="orbit-pane">
        <svg
          className="orbit-map"
          viewBox="-260 -260 520 520"
          ref={svg}
          aria-label={msg('projectOrbit')}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          data-moving={moving}
        >
          <g
            className="orbit-camera"
            style={{ transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.zoom + ')' }}
          >
            {radii.map((r) => (
              <circle key={r} r={r} stroke="#385764" strokeWidth=".8" fill="none" />
            ))}
            <circle r="242" stroke="#91bfca6b" strokeDasharray="1 8.5" fill="none" />
            <circle r="40" fill="#16373f" stroke="#5beda25e" />
            <g transform="translate(-16 -16)" className="orbit-core">
              <Signature compact />
            </g>
            {others.map(({ node }) => (
              <path
                key={node.name}
                d={`M${current.x} ${current.y} Q${(current.x + node.x) * 0.28} ${(current.y + node.y) * 0.28} ${node.x} ${node.y}`}
                stroke={current.color}
                strokeDasharray="4 5"
                strokeOpacity=".7"
                fill="none"
              />
            ))}
            {nodes.map((n, i) => (
              <g
                key={n.name}
                data-node={i}
                data-selected={i === index}
                style={{ color: n.color }}
                transform={`translate(${n.x} ${n.y})`}
              >
                <title>{n.name}</title>
                <circle r="18" fill="transparent" />
                <circle className="orbit-planet" r={n.r} fill="currentColor" />
                <circle cx={-n.r * 0.25} cy={-n.r * 0.3} r={n.r * 0.36} fill="#ffffff55" />
                {i === index && (
                  <>
                    <circle r={n.r + 6} stroke="currentColor" fill="none" />
                    <circle r={n.r + 11} stroke="currentColor" opacity=".35" fill="none" />
                  </>
                )}
              </g>
            ))}
          </g>
        </svg>
        <div className="orbit-zoom">
          <button aria-label={msg('orbitOut')} onClick={() => zoom(0.8)}>
            <LuMinus />
          </button>
          <button aria-label={msg('orbitReset')} onClick={() => setView(overview)}>
            <LuScan />
          </button>
          <button aria-label={msg('orbitIn')} onClick={() => zoom(1.25)}>
            <LuPlus />
          </button>
        </div>
      </div>
      <div className="orbit-inspector" style={{ '--planet': current.color }}>
        <div className="orbit-step">
          <button onClick={() => step(-1)} aria-label={msg('previous')}>
            <LuChevronLeft />
          </button>
          <small>
            {index + 1} / {nodes.length}
          </small>
          <button onClick={() => step(1)} aria-label={msg('next')}>
            <LuChevronRight />
          </button>
        </div>
        <div aria-live="polite">
          <small>
            <i /> {categoryLabel(current.category)} · {current.createdAt.slice(0, 10)}
          </small>
          <button className="orbit-title" onClick={visit}>
            {current.name}
            <LuArrowUpRight />
          </button>
          <p>{profiles[current.name]?.summary || current.description}</p>
        </div>
        {others.length > 0 && (
          <div className="orbit-related">
            <small>{msg('orbitRelated')}</small>
            {others.map(({ node }) => (
              <button key={node.name} style={{ '--planet': node.color }} onClick={() => select(node)}>
                <i />
                {node.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
