import { msg } from '../../i18n/common.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { LuChevronDown, LuList } from 'react-icons/lu'
import './FoldMenu.css'

// A disclosure of normal buttons. Retain native Tab order and keep hidden
// actions inert throughout the closing transition.
export default function FoldMenu({ id, label, trigger, children, className = '' }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const toggle = useRef(null)
  const panel = useRef(null)

  function close() {
    setOpen(false)
    toggle.current.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (!open) return
    const node = panel.current
    const active = node.querySelector('[aria-current], [aria-pressed=true]')
    function position(event) {
      const rect = toggle.current.getBoundingClientRect()
      if (!rect.width && event?.type === 'resize') {
        setOpen(false)
        return
      }
      const above = rect.top
      const below = window.innerHeight - rect.bottom
      const up = below < 300 && above > below
      root.current.dataset.up = String(up)
      node.style.setProperty('--available', Math.max(44, (up ? above : below) - 20) + 'px')
    }
    position()
    node.scrollTop = active ? active.offsetTop - (node.clientHeight - active.offsetHeight) / 2 : 0
    function outside(event) {
      if (!root.current.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape, true)
    window.addEventListener('resize', position)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape, true)
      window.removeEventListener('resize', position)
    }
  }, [open])

  function move(event) {
    if (event.target.matches('input,textarea')) return
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (!open) setOpen(true)
    const key = event.key
    const target = event.target
    requestAnimationFrame(() => {
      if (!panel.current || panel.current.inert) return
      const buttons = [...panel.current.querySelectorAll('button, a[href]')]
      const index = buttons.indexOf(target)
      const last = buttons.length - 1
      const next = key === 'Home' ? 0 : key === 'End' ? last
        : key === 'ArrowUp' ? (index <= 0 ? last : index - 1) : (index === last ? 0 : index + 1)
      const button = buttons[next]
      if (!button) return
      button.focus({ preventScroll: true })
      const list = panel.current
      if (button.offsetTop < list.scrollTop) list.scrollTop = button.offsetTop
      else if (button.offsetTop + button.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = button.offsetTop + button.offsetHeight - list.clientHeight
      }
    })
  }

  return <div ref={root} className={'fold-menu ' + className} onKeyDown={move}>
    <button ref={toggle} type="button" className="fold-trigger" aria-label={label}
      aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}>
      {trigger}<LuChevronDown className="fold-chevron" aria-hidden />
    </button>
    <div ref={panel} className="fold-panel" id={id} inert={!open} aria-hidden={!open}>
      {children(close)}
    </div>
  </div>
}

export function ChapterIndex({ id, items, activeId, onSelect, children }) {
  const current = items.find(item => item.id === activeId) || items[0]
  if (!current) return children || null
  return <nav className="chapter-index" aria-label={msg('chapterNavigation')}>
    <FoldMenu id={id} label={msg('contents') + current.text}
      trigger={<><LuList aria-hidden /><span>{current.text}</span>
        <small>{items.indexOf(current) + 1} / {items.length}</small></>}>
      {close => items.map(item =>
        <button key={item.id} type="button" className={item.level === 'h3' ? 'subheading' : ''}
          aria-current={current.id === item.id ? 'location' : undefined}
          onClick={() => { close(); onSelect(item.id) }}>
          {item.num && <small>{item.num}</small>}{item.text}
        </button>)}
    </FoldMenu>
    {children}
  </nav>
}
