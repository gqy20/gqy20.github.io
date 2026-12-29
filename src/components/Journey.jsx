import { msg } from '../i18n/projects.js'
import {useQuickTerminal} from './QuickTerminal.jsx'
import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { timelineStages as stages } from '../data/timeline.js'
import JourneyPreview from './JourneyPreview.jsx'
import { ProjectLink } from './ProjectLinks.jsx'
import PageHeader from './PageHeader.jsx'
import './Journey.css'

function Stage({ stage, active }) {
  const [lead, ...others] = stage.projects
  return (
    <article id={'stage-' + stage.id} className="journey-entry" aria-labelledby={'title-' + stage.id}>
      <div className="journey-copy">
        <time dateTime={stage.period.replace('.', '-')}>{stage.period}</time>
        <h2 id={'title-' + stage.id}>{stage.theme}</h2>
        <p>{stage.stageInsight}</p>
        <div className="journey-projects">
          <ProjectLink name={lead.name} className="journey-lead" />
          {others.map((p) => (
            <ProjectLink key={p.name} name={p.name} />
          ))}
        </div>
      </div>
      <JourneyPreview id={stage.id} active={active} />
    </article>
  )
}

export default function Journey() {
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const selected = new URLSearchParams(search).get('stage')
  const [active, setActive] = useState(0)
  const terminalOpen = useQuickTerminal()?.active
  const observed = useRef()
  const entries = useRef(null)
  const rail = useRef(null)
  const wheel = useRef({ delta: 0, last: 0, locked: false })
  useLayoutEffect(() => {
    if (terminalOpen) return
    const items = Array.from(entries.current.children)
    const initial = stages.findIndex((s) => s.id === selected)
    if (selected !== observed.current) {
      observed.current = selected
      if (initial > 0) items[initial].scrollIntoView({ block: 'center', behavior: 'instant' })
      else window.scrollTo(0, 0)
    }
    let frame, timer
    function nearest() {
      const line = (innerHeight + (innerWidth <= 1000 ? rail.current.parentElement.offsetHeight : 0)) / 2
      return Math.max(
        0,
        items.findLastIndex((el) => el.getBoundingClientRect().top <= line),
      )
    }
    function update() {
      const index = nearest()
      setActive(index)
      clearTimeout(timer)
      const id = stages[index].id
      if (selected !== id && (selected || index)) {
        timer = setTimeout(() => {
          observed.current = id
          navigate({ search: '?stage=' + id }, { state, replace: true, preventScrollReset: true })
        }, 200)
      }
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    function step(event) {
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        document.querySelector('dialog[open]')
      )
        return
      const index = nearest()
      const height = innerHeight - (innerWidth <= 1000 ? rail.current.parentElement.offsetHeight : 0)
      // Let long chapters scroll naturally, including stages with many project links.
      if (items[index].offsetHeight > height || height < 540) return
      const input = wheel.current
      const now = performance.now()
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1)
      if (now - input.last > 160 || input.delta * dy < 0) {
        input.delta = 0
        input.locked = false
      }
      input.last = now
      const next = index + Math.sign(dy)
      if (!items[next]) return
      event.preventDefault()
      input.delta += dy
      if (input.locked || Math.abs(input.delta) < 32) return
      input.locked = true
      jump(next)
    }
    update()
    window.addEventListener('wheel', step, { passive: false })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      window.removeEventListener('wheel', step)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [selected, state, navigate, terminalOpen])
  function jump(i) {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    if (i === 0) return window.scrollTo({ top: 0, behavior })
    entries.current.children[i].scrollIntoView({
      block: 'center',
      behavior,
    })
  }
  return (
    <div className="page-journey">
      <PageHeader />
      <div className="journey-layout">
        <aside className="journey-index">
          <h1>{msg('journey')}</h1>
          <nav
            aria-label={msg('milestones')}
            ref={rail}
            style={{ '--step': active, '--count': stages.length }}
            onKeyDown={(event) => {
              const i = Array.from(rail.current.children).indexOf(event.target)
              const next = {
                ArrowDown: i + 1,
                ArrowRight: i + 1,
                ArrowUp: i - 1,
                ArrowLeft: i - 1,
                Home: 0,
                End: stages.length - 1,
              }[event.key]
              if (!Number.isInteger(next)) return
              event.preventDefault()
              const target = Math.max(0, Math.min(stages.length - 1, next))
              rail.current.children[target].focus({ preventScroll: true })
              jump(target)
            }}
          >
            {stages.map((s, i) => (
              <button key={s.id} onClick={() => jump(i)} aria-current={active === i ? 'step' : undefined}>
                <small>{String(i + 1).padStart(2, '0')}</small>
                {s.label}
              </button>
            ))}
          </nav>
        </aside>
        <div ref={entries} className="journey-pages">
          {stages.map((s, i) => (
            <Stage key={s.id} stage={s} active={!terminalOpen && active === i} />
          ))}
        </div>
      </div>
    </div>
  )
}
