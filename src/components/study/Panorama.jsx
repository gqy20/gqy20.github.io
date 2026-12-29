import { msg } from '../../i18n/study.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { LuCat, LuLayoutGrid, LuLampDesk, LuLibrary } from 'react-icons/lu'
import { readStudy, remember } from './ambience.js'
import FoldMenu from '../ui/FoldMenu.jsx'
import './Panorama.css'

const stops = [
  { name: msg('window'), Icon: LuCat, position: .10 },
  { name: msg('desk'), Icon: LuLampDesk, position: .68 },
  { name: msg('bookshelf'), Icon: LuLibrary, position: 1 },
]

const clamp = n => Math.min(1, Math.max(0, n))

export function usePanorama(ready) {
  const pan = useRef(null)
  const range = useRef(null)
  const drag = useRef(null)
  const position = useRef(clamp(Number(readStudy('pan', stops[1].position))))
  const [selected, setSelected] = useState(1)

  useLayoutEffect(() => {
    const node = pan.current
    if (!ready) {
      // Match the first full-resolution frame even when returning to a saved pan.
      node.scrollLeft = position.current * (node.firstElementChild.offsetWidth - node.clientWidth)
      return
    }
    const slider = range.current
    let save
    function sync() {
      if (!slider.clientWidth) return
      const width = node.firstElementChild.offsetWidth
      const extent = width - node.clientWidth
      if (extent <= 1) return
      const ratio = clamp(node.scrollLeft / extent)
      position.current = ratio
      slider.value = Math.round(ratio * 1000)
      slider.parentElement.style.setProperty('--offset', (100 * ratio * extent / width) + '%')
      slider.parentElement.style.setProperty('--span', (100 * node.clientWidth / width) + '%')
      setSelected(ratio < .39 ? 0 : ratio < .84 ? 1 : 2)
      clearTimeout(save)
      save = setTimeout(() => remember('pan', ratio), 140)
    }
    function place() {
      node.scrollLeft = position.current * (node.firstElementChild.offsetWidth - node.clientWidth)
      sync()
    }
    place()
    node.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', place)
    return () => {
      node.removeEventListener('scroll', sync)
      window.removeEventListener('resize', place)
      clearTimeout(save)
      remember('pan', position.current)
    }
  }, [ready])

  function travel(ratio, smooth = true) {
    const node = pan.current
    const extent = node.scrollWidth - node.clientWidth
    if (extent <= 1) return
    node.scrollTo({
      left: extent * clamp(ratio),
      behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
    })
  }

  function reveal(selector) {
    const target = pan.current.querySelector(selector)
    if (!target) return
    const { offsetLeft, offsetWidth } = target
    const { scrollLeft, clientWidth } = pan.current
    if (offsetLeft >= scrollLeft && offsetLeft + offsetWidth <= scrollLeft + clientWidth) return
    const extent = pan.current.scrollWidth - pan.current.clientWidth
    if (extent > 1) travel((offsetLeft + offsetWidth / 2 - pan.current.clientWidth / 2) / extent)
  }

  // Touch devices use native momentum scrolling. Mouse emulation and narrow
  // desktop windows also support dragging without activating the item below.
  const gestures = {
    onPointerDown(event) {
      drag.current = null
      if (event.pointerType !== 'mouse' || event.button !== 0 || !range.current?.clientWidth) return
      drag.current = { x: event.clientX, left: pan.current.scrollLeft, id: event.pointerId }
    },
    onPointerMove(event) {
      const start = drag.current
      if (start?.id !== event.pointerId || !event.buttons) return
      const distance = start.x - event.clientX
      if (Math.abs(distance) < 6 && !start.moved) return
      if (!start.moved) pan.current.setPointerCapture(event.pointerId)
      start.moved = true
      pan.current.scrollLeft = start.left + distance
    },
    onClickCapture(event) {
      if (drag.current?.moved && event.detail) {
        event.preventDefault()
        event.stopPropagation()
      }
      drag.current = null
    },
  }
  return { pan, range, travel, reveal, selected, gestures }
}

export function PanoramaBar({ camera, plate, children }) {
  return <div className="panorama-bar">
    <div className="panorama-map">
      <label className="panorama-film" style={{ backgroundImage: 'url(/study/preview/' + plate + '.webp)' }}>
        <input ref={camera.range} type="range" aria-label={msg('panAcrossTheStudy')} min="0" max="1000"
          defaultValue="680" step="5" aria-valuetext={stops[camera.selected].name}
          onInput={event => camera.travel(Number(event.target.value) / 1000, false)} />
      </label>
      <nav aria-label={msg('pan')}>
        {stops.map(({ name, Icon, position }, i) =>
          <button key={name} aria-pressed={i === camera.selected} onClick={() => camera.travel(position)}>
            <Icon aria-hidden />{name}
          </button>)}
      </nav>
    </div>
    <FoldMenu className="panorama-menu" id="room-index" label={msg('studyMenu')}
      trigger={<><LuLayoutGrid aria-hidden /><span>{msg('menu')}</span></>}>
      {close => children(close)}
    </FoldMenu>
  </div>
}
