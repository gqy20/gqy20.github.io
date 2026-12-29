import LanguageLink from '../../ui/LanguageLink.jsx'
import { msg } from '../../../i18n/study.js'
import RoomMark from "../../ui/RoomMark.jsx"
import { SoundButton } from "../../Soundscape.jsx"
import { useLayoutEffect, useRef } from 'react'
import {
  LuMonitor,
  LuFolderOpen,
  LuTerminal,
  LuMoon,
  LuCircleDot,
  LuSquareTerminal,
} from 'react-icons/lu'
import Wallpaper from './Wallpaper.jsx'
import './Studio.css'
import './Desktop.css'

const apps = [
  { id: 'terminal', title: msg('terminal'), Icon: LuTerminal },
  { id: 'pool', title: msg('poolHall'), label: msg('dockPool'), Icon: LuCircleDot },
  { id: 'wolf', title: msg('werewolf'), Icon: LuMoon },
  { id: 'projects', title: msg('featuredProjects'), label: msg('dockProjects'), Icon: LuFolderOpen },
]

export default function Frame({
  view = 'loading',
  quick,
  terminal,
  terminalButton,
  overlay,
  setOverlay,
  leave,
  switchView,
  poolActive,
  wolfActive,
  shell,
  cat,
  children,
  back,
  projects,
}) {
  const desktop = view === 'desktop'
  const full = !!terminal
  const folder = view === 'projects'
  const root = useRef(null)
  const previous = useRef(view)
  const wasOverlay = useRef(overlay)
  useLayoutEffect(() => {
    if (!overlay && wasOverlay.current && previous.current === view) {
      terminalButton?.current?.focus({ preventScroll: true })
    }
    wasOverlay.current = overlay
  }, [overlay, view, terminalButton, quick])
  useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    if (previous.current !== view && !terminal) {
      const focus = desktop
        ? node.querySelector('[data-app="' + previous.current + '"]')
        : node.querySelector('h2')
      focus?.focus({ preventScroll: true })
      for (const el of node.querySelectorAll('.st-body,.st-game,.st-aside')) el.scrollTop = 0
    }
    previous.current = view
  }, [view, terminal])
  useLayoutEffect(() => {
    if (!switchView) return
    function onKey(e) {
      const dialog = root.current?.closest('dialog')
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || (dialog && !dialog.open) || folder)
        return
      if (e.key === 'Escape') {
        e.preventDefault()
        leave()
      } else if (
        e.key === '\x60' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !e.shiftKey &&
        (!e.target.closest?.('input,textarea,[contenteditable]') || ((quick || overlay) && !e.target.value))
      ) {
        if (view === 'terminal' && !quick) return
        e.preventDefault()
        if (quick || overlay) leave()
        else setOverlay(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [overlay, view, leave, setOverlay, switchView, folder, quick])
  const returnLabel = quick ? msg('backToTerminal') : desktop || !switchView ? msg('backToStudy') : msg('backToWorkstation')
  const close = leave || back
  return (
    <div
      ref={root}
      className={'studio ws-' + view + (full ? ' is-terminal' : '')}
    >
      {desktop && <Wallpaper />}
      {!folder && (
        <header className="st-head">
          {!full && (
            <button aria-label={returnLabel} data-tip={returnLabel} className="st-origin" onClick={close}>
              {quick ? <LuTerminal aria-hidden /> : desktop || !switchView ? <RoomMark /> : <LuMonitor aria-hidden />}
            </button>
          )}
          <h2 id={quick ? "quick-title" : "sheet-title"} tabIndex={-1}>
            {full ? msg('terminal') : desktop ? msg('workstation') : apps.find(app => app.id === view)?.title || msg('workstation')}
          </h2>
          {!full && <span className="st-local">{msg('simulationLabel')}</span>}
          {!terminal && <><LanguageLink /><SoundButton /></>}
          {!switchView && <button onClick={projects}>{msg('featuredProjects')}</button>}
          {!full && switchView && (
            <button
              ref={terminalButton}
              aria-label={msg('openTerminal')}
              data-tip={msg('openTerminal')} data-key="`" aria-keyshortcuts="`"
              className="st-quick"
              onClick={() => setOverlay(true)}
            >
              <LuSquareTerminal />
            </button>
          )}
        </header>
      )}
      {terminal && (
        <section className="st-shell" aria-label={msg('terminalWindow')}>
          <div className="st-shell-tools">
            {!quick && !overlay && <LanguageLink />}
            <SoundButton />
            <button
              aria-label={msg('minimize')}
              data-tip={msg('minimizeTerminal')} data-key="Esc" aria-keyshortcuts="Escape"
              data-terminal-close={overlay || undefined}
              onClick={close}
            >
              esc
            </button>
          </div>
          {shell}
        </section>
      )}
      {children}
      {!folder && !full && switchView && (
        <>
          <div className="st-companion">{cat}</div>
          <nav className="st-dock" aria-label={msg('workstationApps')}>
            {apps.map(({ id, title, label = title, Icon }) => (
              <button
                key={id}
                data-app={id}
                aria-label={title}
                data-tip={label !== title ? title : undefined}
                aria-pressed={view === id}
                onClick={() => {
                  if (id === 'terminal' && !desktop) setOverlay(true)
                  else switchView(id)
                }}
              >
                <Icon aria-hidden />
                <span>{label}</span>
                {((id === 'pool' && poolActive) || (id === 'wolf' && wolfActive)) && <i aria-hidden />}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  )
}
